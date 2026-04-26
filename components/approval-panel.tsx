"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Check,
  RotateCcw,
  AlertTriangle,
  BookOpen,
  HelpCircle,
  BarChart3,
} from "lucide-react";
import type { LessonPlan, Quiz, ValidationReport } from "@/lib/schema";

interface ApprovalPanelProps {
  lessonPlan: LessonPlan | null;
  quiz: Quiz | null;
  validationReport: ValidationReport | null;
  onApprove: () => void;
  onReject: (feedback: string) => void;
  isSubmitting: boolean;
}

type TabType = "lesson" | "quiz" | "validation";

export default function ApprovalPanel({
  lessonPlan,
  quiz,
  validationReport,
  onApprove,
  onReject,
  isSubmitting,
}: ApprovalPanelProps) {
  const [activeTab, setActiveTab] = useState<TabType>("lesson");
  const [showFeedback, setShowFeedback] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [revealedAnswers, setRevealedAnswers] = useState<Set<number>>(
    new Set()
  );

  const overallScore = validationReport?.overallScore ?? 0;
  const scoreClass =
    overallScore >= 80 ? "high" : overallScore >= 60 ? "medium" : "low";

  const handleReject = () => {
    if (showFeedback && feedback.trim()) {
      onReject(feedback);
    } else {
      setShowFeedback(true);
    }
  };

  const toggleAnswer = (index: number) => {
    setRevealedAnswers((prev) => {
      const next = new Set(prev);
      if (next.has(index)) {
        next.delete(index);
      } else {
        next.add(index);
      }
      return next;
    });
  };

  const tabs: { key: TabType; label: string; icon: React.ReactNode }[] = [
    { key: "lesson", label: "Lesson Plan", icon: <BookOpen size={14} /> },
    { key: "quiz", label: "Quiz Preview", icon: <HelpCircle size={14} /> },
    {
      key: "validation",
      label: "Validation",
      icon: <BarChart3 size={14} />,
    },
  ];

  return (
    <motion.div
      className="approval-panel"
      initial={{ opacity: 0, y: 40 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] }}
    >
      {/* Header */}
      <div className="approval-header">
        <div className="approval-header-left">
          <div className="approval-icon">
            <AlertTriangle size={18} />
          </div>
          <div>
            <div className="approval-title">Human Review Required</div>
            <div className="approval-subtitle">
              Review the generated content before finalizing
            </div>
          </div>
        </div>
        {validationReport && (
          <div className={`validation-badge ${scoreClass}`}>
            <BarChart3 size={14} />
            {overallScore}/100
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="approval-tabs">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            className={`approval-tab ${activeTab === tab.key ? "active" : ""}`}
            onClick={() => setActiveTab(tab.key)}
          >
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          className="approval-content"
          initial={{ opacity: 0, x: 10 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -10 }}
          transition={{ duration: 0.2 }}
        >
          {/* Lesson Plan Tab */}
          {activeTab === "lesson" && !lessonPlan && (
            <div style={{ color: "var(--text-tertiary)", textAlign: "center", padding: "var(--space-8)" }}>
              Loading lesson plan...
            </div>
          )}
          {activeTab === "lesson" && lessonPlan && (
            <div>
              <h3
                style={{
                  fontSize: "var(--font-xl)",
                  fontWeight: 700,
                  marginBottom: "var(--space-2)",
                  letterSpacing: "-0.02em",
                }}
              >
                {lessonPlan.title}
              </h3>
              <p
                style={{
                  color: "var(--text-secondary)",
                  fontSize: "var(--font-base)",
                  marginBottom: "var(--space-4)",
                }}
              >
                {lessonPlan.overview}
              </p>

              <div
                style={{
                  marginBottom: "var(--space-6)",
                  padding: "var(--space-4)",
                  background: "rgba(99, 102, 241, 0.05)",
                  borderRadius: "var(--radius-md)",
                  border: "1px solid var(--border-primary)",
                }}
              >
                <div
                  style={{
                    fontSize: "var(--font-sm)",
                    fontWeight: 600,
                    color: "var(--accent-indigo-light)",
                    marginBottom: "var(--space-2)",
                    textTransform: "uppercase",
                    letterSpacing: "0.08em",
                  }}
                >
                  Learning Objectives
                </div>
                <ul className="takeaway-list">
                  {lessonPlan.objectives.map((obj, i) => (
                    <li key={i} className="takeaway-item">
                      <span className="takeaway-dot" />
                      {obj}
                    </li>
                  ))}
                </ul>
              </div>

              {lessonPlan.sections.map((section, i) => (
                <div key={i} className="lesson-section">
                  <div className="lesson-section-title">
                    <span
                      style={{
                        color: "var(--accent-indigo-light)",
                        fontWeight: 700,
                      }}
                    >
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    {section.title}
                  </div>
                  <div className="lesson-section-content">
                    {section.content}
                  </div>
                  <ul className="takeaway-list">
                    {section.keyTakeaways.map((tk, j) => (
                      <li key={j} className="takeaway-item">
                        <span className="takeaway-dot" />
                        {tk}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}

              <div
                style={{
                  fontSize: "var(--font-sm)",
                  color: "var(--text-tertiary)",
                  marginTop: "var(--space-4)",
                }}
              >
                ⏱ Estimated Duration: {lessonPlan.estimatedDuration}
              </div>
            </div>
          )}

          {/* Quiz Tab */}
          {activeTab === "quiz" && !quiz && (
            <div style={{ color: "var(--text-tertiary)", textAlign: "center", padding: "var(--space-8)" }}>
              Loading quiz...
            </div>
          )}
          {activeTab === "quiz" && quiz && (
            <div>
              <h3
                style={{
                  fontSize: "var(--font-xl)",
                  fontWeight: 700,
                  marginBottom: "var(--space-6)",
                  letterSpacing: "-0.02em",
                }}
              >
                {quiz.title}
              </h3>
              {quiz.questions.map((q, i) => (
                <div key={i} className="quiz-question">
                  <div className="quiz-question-number">
                    Question {i + 1} of {quiz.questions.length}
                  </div>
                  <div className="quiz-question-text">{q.question}</div>
                  <div className="quiz-options">
                    {q.options.map((option, j) => (
                      <div
                        key={j}
                        className={`quiz-option ${revealedAnswers.has(i) && j === q.correctAnswer ? "correct" : ""}`}
                        onClick={() => toggleAnswer(i)}
                      >
                        <span className="quiz-option-letter">
                          {String.fromCharCode(65 + j)}
                        </span>
                        {option}
                      </div>
                    ))}
                  </div>
                  {revealedAnswers.has(i) && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      style={{
                        marginTop: "var(--space-3)",
                        padding: "var(--space-3)",
                        background: "rgba(16, 185, 129, 0.06)",
                        borderRadius: "var(--radius-sm)",
                        fontSize: "var(--font-sm)",
                        color: "var(--accent-emerald)",
                        border: "1px solid var(--border-success)",
                      }}
                    >
                      💡 {q.explanation}
                    </motion.div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Validation Tab */}
          {activeTab === "validation" && !validationReport && (
            <div style={{ color: "var(--text-tertiary)", textAlign: "center", padding: "var(--space-8)" }}>
              Loading validation report...
            </div>
          )}
          {activeTab === "validation" && validationReport && (
            <div>
              <div className="validation-scores">
                <div className="score-card">
                  <div className={`score-value ${scoreClass}`}>
                    {validationReport.overallScore}
                  </div>
                  <div className="score-label">Overall Score</div>
                </div>
                <div className="score-card">
                  <div
                    className={`score-value ${validationReport.coverageScore >= 80 ? "high" : validationReport.coverageScore >= 60 ? "medium" : "low"}`}
                  >
                    {validationReport.coverageScore}
                  </div>
                  <div className="score-label">Coverage</div>
                </div>
              </div>

              <div className="validation-section">
                <div className="lesson-section-title">Alignment Analysis</div>
                <p className="validation-notes">
                  {validationReport.alignmentNotes}
                </p>
              </div>

              {validationReport.suggestions.length > 0 && (
                <div className="validation-section">
                  <div className="lesson-section-title">
                    💡 Improvement Suggestions
                  </div>
                  <ul className="suggestion-list">
                    {validationReport.suggestions.map((s, i) => (
                      <li key={i} className="suggestion-item">
                        <span
                          style={{
                            color: "var(--accent-amber)",
                            flexShrink: 0,
                          }}
                        >
                          →
                        </span>
                        {s}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div
                style={{
                  padding: "var(--space-4)",
                  background: validationReport.readyForApproval
                    ? "rgba(16, 185, 129, 0.06)"
                    : "rgba(245, 158, 11, 0.06)",
                  border: `1px solid ${validationReport.readyForApproval ? "var(--border-success)" : "var(--border-warning)"}`,
                  borderRadius: "var(--radius-md)",
                  fontSize: "var(--font-sm)",
                  color: validationReport.readyForApproval
                    ? "var(--accent-emerald)"
                    : "var(--accent-amber)",
                  fontWeight: 500,
                }}
              >
                {validationReport.readyForApproval
                  ? "✅ Content meets quality threshold — recommended for approval"
                  : "⚠️ Content may benefit from revisions before approval"}
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      {/* Actions */}
      <div
        className={`approval-actions ${showFeedback ? "with-feedback" : ""}`}
      >
        {showFeedback && (
          <motion.textarea
            className="feedback-input"
            placeholder="Describe what changes you'd like to see..."
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            autoFocus
          />
        )}
        <div className="btn-row">
          <button
            className="btn-approve"
            onClick={onApprove}
            disabled={isSubmitting}
          >
            <Check size={16} style={{ marginRight: 6, verticalAlign: -2 }} />
            {isSubmitting ? "Processing..." : "Approve & Finalize"}
          </button>
          <button
            className={`btn-reject ${showFeedback ? "active" : ""}`}
            onClick={handleReject}
            disabled={isSubmitting}
          >
            <RotateCcw
              size={16}
              style={{ marginRight: 6, verticalAlign: -2 }}
            />
            {showFeedback ? "Submit Feedback" : "Request Changes"}
          </button>
        </div>
      </div>
    </motion.div>
  );
}
