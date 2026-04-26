"use client";

import React, { useState, useCallback, useRef, useEffect } from "react";
import { useSession } from "next-auth/react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, Zap, Cpu, GitBranch } from "lucide-react";
import AgentFlow from "@/components/agent-flow";
import ApprovalPanel from "@/components/approval-panel";
import CourseCard from "@/components/course-card";
import CourseViewer from "@/components/course-viewer";
import type {
  AgentStatus,
  CoursePackage,
  LessonPlan,
  Quiz,
  ValidationReport,
} from "@/lib/schema";

interface SmartSummary {
  tagline?: string;
  tags?: string[];
  emoji?: string;
}

interface PendingApproval {
  threadId: string;
  lessonPlan: LessonPlan | null;
  quiz: Quiz | null;
  validationReport: ValidationReport | null;
}

export default function Dashboard() {
  // ── Form State ──
  const [topic, setTopic] = useState("");
  const [difficulty, setDifficulty] = useState<
    "beginner" | "intermediate" | "advanced"
  >("beginner");

  // ── Workflow State ──
  const [isGenerating, setIsGenerating] = useState(false);
  const [currentAgent, setCurrentAgent] = useState<AgentStatus>("idle");
  const [pendingApproval, setPendingApproval] =
    useState<PendingApproval | null>(null);
  const [isApproving, setIsApproving] = useState(false);

  // ── Results State ──
  const [courses, setCourses] = useState<CoursePackage[]>([]);
  const [smartSummaries, setSmartSummaries] = useState<
    Record<string, SmartSummary>
  >({});
  const [selectedCourse, setSelectedCourse] = useState<CoursePackage | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);

  const workspaceRef = useRef<HTMLDivElement>(null);

  const { data: session } = useSession();

  // ── Load saved courses from DB when logged in ──
  useEffect(() => {
    if (session?.user) {
      fetch("/api/courses")
        .then((r) => r.json())
        .then((data) => {
          if (data.courses?.length) {
            setCourses(data.courses);
          }
        })
        .catch(console.error);
    }
  }, [session]);

  // ── Parse SSE stream ──
  const parseSSEStream = useCallback(
    async (
      response: Response,
      onEvent: (data: Record<string, unknown>) => void
    ) => {
      const reader = response.body?.getReader();
      if (!reader) return;

      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            const data = line.slice(6).trim();
            if (data === "[DONE]") return;
            try {
              onEvent(JSON.parse(data));
            } catch {
              // Skip malformed JSON
            }
          }
        }
      }
    },
    []
  );

  // ── Map node names to AgentStatus ──
  const nodeToAgentStatus = (nodeName: string): AgentStatus => {
    const map: Record<string, AgentStatus> = {
      researcher: "researching",
      architect: "structuring",
      quizBuilder: "generating_quiz",
      validator: "validating",
      approvalGate: "awaiting_approval",
      finalizer: "finalizing",
    };
    return map[nodeName] || "researching";
  };

  // ── Generate Course ──
  const handleGenerate = async () => {
    if (!topic.trim()) return;

    setIsGenerating(true);
    setError(null);
    setCurrentAgent("researching");
    setPendingApproval(null);

    // Scroll to workspace
    setTimeout(() => {
      workspaceRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 200);

    try {
      const response = await fetch("/api/course/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic, difficulty }),
      });

      if (!response.ok) {
        throw new Error(`Generation failed: ${response.statusText}`);
      }

      await parseSSEStream(response, (data) => {
        // Handle agent updates
        if (data.event) {
          const event = data.event as Record<string, Record<string, unknown>>;
          const nodeNames = Object.keys(event);
          if (nodeNames.length > 0) {
            const nodeName = nodeNames[0];
            const nodeState = event[nodeName];

            // Update current agent status
            if (nodeState?.currentAgent) {
              setCurrentAgent(nodeState.currentAgent as AgentStatus);
            } else {
              setCurrentAgent(nodeToAgentStatus(nodeName));
            }
          }
        }

        // Handle interrupt (approval gate)
        if (data.type === "interrupt" && data.state) {
          const state = data.state as {
            lessonPlan: LessonPlan;
            quiz: Quiz;
            validationReport: ValidationReport;
          };
          setCurrentAgent("awaiting_approval");
          setPendingApproval({
            threadId: data.threadId as string,
            lessonPlan: state.lessonPlan,
            quiz: state.quiz,
            validationReport: state.validationReport,
          });
          setIsGenerating(false);
        }

        // Handle errors
        if (data.type === "error") {
          setError(data.error as string);
          setCurrentAgent("error");
          setIsGenerating(false);
        }
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "An unexpected error occurred"
      );
      setCurrentAgent("error");
      setIsGenerating(false);
    }
  };

  // ── Approve Course ──
  const handleApprove = async () => {
    if (!pendingApproval) return;
    setIsApproving(true);
    setCurrentAgent("finalizing");

    try {
      const response = await fetch("/api/course/approve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          threadId: pendingApproval.threadId,
          approved: true,
        }),
      });

      if (!response.ok) {
        throw new Error(`Approval failed: ${response.statusText}`);
      }

      await parseSSEStream(response, (data) => {
        if (data.event) {
          const event = data.event as Record<string, Record<string, unknown>>;
          const nodeNames = Object.keys(event);
          if (nodeNames.length > 0) {
            const nodeState = event[nodeNames[0]];
            if (nodeState?.currentAgent) {
              setCurrentAgent(nodeState.currentAgent as AgentStatus);
            }
          }
        }

        if (data.type === "complete" && data.coursePackage) {
          const coursePackage = data.coursePackage as CoursePackage;
          setCourses((prev) => [coursePackage, ...prev]);
          setCurrentAgent("complete");
          setPendingApproval(null);
          setIsApproving(false);
          setIsGenerating(false);

          // Save to DB if logged in
          if (session?.user) {
            fetch("/api/courses", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(coursePackage),
            }).catch(console.error);
          }

          // Trigger Invisible AI summarization
          fetchSmartSummary(coursePackage);
        }

        if (data.type === "error") {
          setError(data.error as string);
          setCurrentAgent("error");
          setIsApproving(false);
        }
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Approval failed");
      setCurrentAgent("error");
      setIsApproving(false);
    }
  };

  // ── Reject Course ──
  const handleReject = async (feedback: string) => {
    if (!pendingApproval) return;
    setIsApproving(true);
    setCurrentAgent("structuring");

    try {
      const response = await fetch("/api/course/approve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          threadId: pendingApproval.threadId,
          approved: false,
          feedback,
        }),
      });

      if (!response.ok) {
        throw new Error(`Rejection failed: ${response.statusText}`);
      }

      setPendingApproval(null);

      await parseSSEStream(response, (data) => {
        if (data.event) {
          const event = data.event as Record<string, Record<string, unknown>>;
          const nodeNames = Object.keys(event);
          if (nodeNames.length > 0) {
            const nodeName = nodeNames[0];
            const nodeState = event[nodeName];
            if (nodeState?.currentAgent) {
              setCurrentAgent(nodeState.currentAgent as AgentStatus);
            } else {
              setCurrentAgent(nodeToAgentStatus(nodeName));
            }
          }
        }

        if (data.type === "interrupt" && data.state) {
          const state = data.state as {
            lessonPlan: LessonPlan;
            quiz: Quiz;
            validationReport: ValidationReport;
          };
          setCurrentAgent("awaiting_approval");
          setPendingApproval({
            threadId: data.threadId as string,
            lessonPlan: state.lessonPlan,
            quiz: state.quiz,
            validationReport: state.validationReport,
          });
          setIsApproving(false);
        }

        if (data.type === "error") {
          setError(data.error as string);
          setCurrentAgent("error");
          setIsApproving(false);
        }
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Rejection failed");
      setCurrentAgent("error");
      setIsApproving(false);
    }
  };

  // ── Invisible AI: Smart Summary ──
  const fetchSmartSummary = async (course: CoursePackage) => {
    try {
      const response = await fetch("/api/course/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: course.title,
          topic: course.topic,
          difficulty: course.difficulty,
          objectives: course.lessonPlan.objectives,
        }),
      });

      if (!response.ok) return;

      const reader = response.body?.getReader();
      if (!reader) return;

      const decoder = new TextDecoder();
      let fullText = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        fullText += decoder.decode(value, { stream: true });
      }

      // Try to parse the final accumulated JSON from streamObject
      try {
        const parsed = JSON.parse(fullText);
        setSmartSummaries((prev) => ({
          ...prev,
          [course.id]: parsed,
        }));
      } catch {
        // streamObject sends partial JSON chunks - try to extract from the last complete object
        const lastBrace = fullText.lastIndexOf("}");
        if (lastBrace > -1) {
          const firstBrace = fullText.indexOf("{");
          try {
            const parsed = JSON.parse(
              fullText.substring(firstBrace, lastBrace + 1)
            );
            setSmartSummaries((prev) => ({
              ...prev,
              [course.id]: parsed,
            }));
          } catch {
            // Silently fail — the card will show the default summary
          }
        }
      }
    } catch {
      // Invisible AI is non-critical — fail silently
    }
  };

  const isWorkflowActive =
    currentAgent !== "idle" && currentAgent !== "complete";

  return (
    <div className="container">
      {/* ── Hero ── */}
      <section className="hero">
        <motion.div
          className="hero-badge"
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <span className="hero-badge-dot" />
          Powered by LangGraph + Vercel AI SDK
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
        >
          Agentic Course
          <br />
          <span className="gradient-text">Orchestrator</span>
        </motion.h1>

        <motion.p
          className="hero-subtitle"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
        >
          Autonomous AI agents research, structure, and validate educational
          content — with you in the loop for final approval.
        </motion.p>

        {/* ── Tech Badges ── */}
        <motion.div
          style={{
            display: "flex",
            justifyContent: "center",
            gap: "var(--space-3)",
            marginBottom: "var(--space-10)",
            flexWrap: "wrap",
          }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.3 }}
        >
          {[
            { icon: <GitBranch size={13} />, label: "LangGraph" },
            { icon: <Zap size={13} />, label: "Vercel AI SDK" },
            { icon: <Cpu size={13} />, label: "GPT-4o" },
            { icon: <Sparkles size={13} />, label: "Zod Schemas" },
          ].map((tech) => (
            <span
              key={tech.label}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "var(--space-2)",
                padding: "var(--space-2) var(--space-3)",
                background: "var(--bg-glass)",
                border: "1px solid var(--border-secondary)",
                borderRadius: "var(--radius-full)",
                fontSize: "var(--font-xs)",
                color: "var(--text-tertiary)",
                fontWeight: 500,
              }}
            >
              {tech.icon} {tech.label}
            </span>
          ))}
        </motion.div>

        {/* ── Generate Form ── */}
        <motion.div
          className="generate-form"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.35 }}
        >
          <div className="input-group">
            <label htmlFor="topic-input">Topic</label>
            <input
              id="topic-input"
              type="text"
              className="text-input"
              placeholder="e.g., Quantum Computing, Machine Learning, Blockchain..."
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              disabled={isGenerating}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleGenerate();
              }}
            />
          </div>

          <div className="input-group">
            <label>Difficulty Level</label>
            <div className="difficulty-group">
              {(["beginner", "intermediate", "advanced"] as const).map(
                (level) => (
                  <button
                    key={level}
                    className={`difficulty-btn ${difficulty === level ? "active" : ""}`}
                    onClick={() => setDifficulty(level)}
                    disabled={isGenerating}
                  >
                    {level === "beginner" && "🌱 "}
                    {level === "intermediate" && "🌿 "}
                    {level === "advanced" && "🌳 "}
                    {level}
                  </button>
                )
              )}
            </div>
          </div>

          <button
            className="generate-btn"
            onClick={handleGenerate}
            disabled={!topic.trim() || isGenerating}
            id="generate-course-btn"
          >
            {isGenerating ? (
              <>
                Orchestrating Agents
                <span className="loading-dots" style={{ marginLeft: 8 }}>
                  <span></span>
                  <span></span>
                  <span></span>
                </span>
              </>
            ) : (
              <>
                <Sparkles
                  size={18}
                  style={{ marginRight: 8, verticalAlign: -3 }}
                />
                Generate Course
              </>
            )}
          </button>
        </motion.div>
      </section>

      {/* ── Agent Workspace ── */}
      <AnimatePresence>
        {isWorkflowActive && (
          <motion.section
            className="agent-workspace"
            ref={workspaceRef}
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.5 }}
          >
            <h2 className="agent-workspace-title">Agent Workspace</h2>
            <p className="agent-workspace-subtitle">
              Watch your AI agents collaborate in real-time
            </p>
            <AgentFlow currentAgent={currentAgent} />

            {/* Error Message */}
            {error && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                style={{
                  marginTop: "var(--space-6)",
                  padding: "var(--space-4)",
                  background: "rgba(244, 63, 94, 0.08)",
                  border: "1px solid rgba(244, 63, 94, 0.3)",
                  borderRadius: "var(--radius-md)",
                  color: "var(--accent-rose)",
                  fontSize: "var(--font-sm)",
                  textAlign: "center",
                }}
              >
                ⚠️ {error}
              </motion.div>
            )}

            {/* Approval Panel */}
            {pendingApproval && (
              <ApprovalPanel
                lessonPlan={pendingApproval.lessonPlan}
                quiz={pendingApproval.quiz}
                validationReport={pendingApproval.validationReport}
                onApprove={handleApprove}
                onReject={handleReject}
                isSubmitting={isApproving}
              />
            )}
          </motion.section>
        )}
      </AnimatePresence>

      {/* ── Completed Courses ── */}
      {courses.length > 0 && (
        <motion.section
          className="courses-section"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5 }}
        >
          <div className="courses-header">
            <h2 className="courses-title">Generated Courses</h2>
            <span className="courses-count">
              {courses.length} course{courses.length !== 1 ? "s" : ""}
            </span>
          </div>

          <div className="courses-grid">
            {courses.map((course, index) => (
              <CourseCard
                key={course.id}
                course={course}
                smartSummary={smartSummaries[course.id]}
                onClick={() => setSelectedCourse(course)}
                index={index}
              />
            ))}
          </div>
        </motion.section>
      )}

      {/* ── Empty State ── */}
      {courses.length === 0 && !isWorkflowActive && (
        <motion.section
          className="courses-section"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
        >
          <div className="empty-state">
            <div className="empty-state-icon">🎓</div>
            <h3 className="empty-state-title">No courses yet</h3>
            <p className="empty-state-text">
              Enter a topic above and let the AI agents build your first course
            </p>
          </div>
        </motion.section>
      )}

      {/* ── Course Viewer Modal ── */}
      <AnimatePresence>
        {selectedCourse && (
          <CourseViewer
            course={selectedCourse}
            onClose={() => setSelectedCourse(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
