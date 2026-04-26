"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, BookOpen, HelpCircle, CheckCircle2 } from "lucide-react";
import type { CoursePackage } from "@/lib/schema";

interface CourseViewerProps {
  course: CoursePackage;
  onClose: () => void;
}

type ViewerTab = "lesson" | "quiz";

export default function CourseViewer({ course, onClose }: CourseViewerProps) {
  const [activeTab, setActiveTab] = useState<ViewerTab>("lesson");
  const [selectedAnswers, setSelectedAnswers] = useState<
    Record<number, number>
  >({});
  const [showResults, setShowResults] = useState(false);

  const handleSelectAnswer = (questionIndex: number, optionIndex: number) => {
    if (showResults) return;
    setSelectedAnswers((prev) => ({ ...prev, [questionIndex]: optionIndex }));
  };

  const handleSubmitQuiz = () => {
    setShowResults(true);
  };

  const correctCount = course.quiz.questions.filter(
    (q, i) => selectedAnswers[i] === q.correctAnswer
  ).length;

  return (
    <motion.div
      className="course-viewer-overlay"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        className="course-viewer"
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        transition={{ duration: 0.3, ease: [0.25, 0.46, 0.45, 0.94] }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="course-viewer-header">
          <div>
            <div className="course-viewer-title">{course.title}</div>
            <div
              style={{
                display: "flex",
                gap: "var(--space-3)",
                marginTop: "var(--space-2)",
                alignItems: "center",
              }}
            >
              <span className={`difficulty-badge ${course.difficulty}`}>
                {course.difficulty}
              </span>
              <span
                style={{
                  fontSize: "var(--font-sm)",
                  color: "var(--text-tertiary)",
                }}
              >
                {course.lessonPlan.estimatedDuration}
              </span>
            </div>
          </div>
          <button className="btn-close" onClick={onClose} aria-label="Close viewer">
            <X size={18} />
          </button>
        </div>

        {/* Tabs */}
        <div className="course-viewer-body">
          <div className="course-viewer-tabs">
            <button
              className={`viewer-tab ${activeTab === "lesson" ? "active" : ""}`}
              onClick={() => setActiveTab("lesson")}
            >
              <BookOpen
                size={14}
                style={{ marginRight: 6, verticalAlign: -2 }}
              />
              Lesson Plan
            </button>
            <button
              className={`viewer-tab ${activeTab === "quiz" ? "active" : ""}`}
              onClick={() => setActiveTab("quiz")}
            >
              <HelpCircle
                size={14}
                style={{ marginRight: 6, verticalAlign: -2 }}
              />
              Take Quiz
            </button>
          </div>

          <AnimatePresence mode="wait">
            {activeTab === "lesson" && (
              <motion.div
                key="lesson"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <p
                  style={{
                    color: "var(--text-secondary)",
                    marginBottom: "var(--space-6)",
                    lineHeight: 1.7,
                  }}
                >
                  {course.lessonPlan.overview}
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
                    🎯 Learning Objectives
                  </div>
                  <ul className="takeaway-list">
                    {course.lessonPlan.objectives.map((obj, i) => (
                      <li key={i} className="takeaway-item">
                        <span className="takeaway-dot" />
                        {obj}
                      </li>
                    ))}
                  </ul>
                </div>

                {course.lessonPlan.sections.map((section, i) => (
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
                    {section.examples && section.examples.length > 0 && (
                      <div
                        style={{
                          marginTop: "var(--space-3)",
                          padding: "var(--space-3)",
                          background: "var(--bg-tertiary)",
                          borderRadius: "var(--radius-sm)",
                          fontSize: "var(--font-sm)",
                          color: "var(--text-secondary)",
                        }}
                      >
                        <strong style={{ color: "var(--accent-purple)" }}>
                          💡 Examples:
                        </strong>
                        <ul
                          style={{
                            marginTop: "var(--space-1)",
                            paddingLeft: "var(--space-4)",
                          }}
                        >
                          {section.examples.map((ex, k) => (
                            <li key={k} style={{ marginBottom: "var(--space-1)" }}>
                              {ex}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                ))}
              </motion.div>
            )}

            {activeTab === "quiz" && (
              <motion.div
                key="quiz"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                {showResults && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    style={{
                      padding: "var(--space-5)",
                      background:
                        correctCount === course.quiz.questions.length
                          ? "rgba(16, 185, 129, 0.08)"
                          : "rgba(99, 102, 241, 0.08)",
                      border: `1px solid ${correctCount === course.quiz.questions.length ? "var(--border-success)" : "var(--border-primary)"}`,
                      borderRadius: "var(--radius-lg)",
                      marginBottom: "var(--space-6)",
                      textAlign: "center",
                    }}
                  >
                    <div
                      style={{
                        fontSize: "var(--font-3xl)",
                        fontWeight: 800,
                        color:
                          correctCount === course.quiz.questions.length
                            ? "var(--accent-emerald)"
                            : "var(--accent-indigo-light)",
                      }}
                    >
                      {correctCount}/{course.quiz.questions.length}
                    </div>
                    <div
                      style={{
                        fontSize: "var(--font-sm)",
                        color: "var(--text-secondary)",
                        marginTop: "var(--space-1)",
                      }}
                    >
                      {correctCount === course.quiz.questions.length
                        ? "🎉 Perfect Score!"
                        : `You got ${correctCount} correct. Review the explanations below.`}
                    </div>
                  </motion.div>
                )}

                {course.quiz.questions.map((q, i) => (
                  <div key={i} className="quiz-question">
                    <div className="quiz-question-number">
                      Question {i + 1} of {course.quiz.questions.length}
                    </div>
                    <div className="quiz-question-text">{q.question}</div>
                    <div className="quiz-options">
                      {q.options.map((option, j) => {
                        let optionClass = "quiz-option";
                        if (showResults && j === q.correctAnswer) {
                          optionClass += " correct";
                        }
                        if (
                          selectedAnswers[i] === j &&
                          !showResults
                        ) {
                          optionClass += " correct";
                        }

                        return (
                          <div
                            key={j}
                            className={optionClass}
                            onClick={() => handleSelectAnswer(i, j)}
                            style={{
                              cursor: showResults ? "default" : "pointer",
                              ...(showResults &&
                              selectedAnswers[i] === j &&
                              j !== q.correctAnswer
                                ? {
                                    borderColor: "rgba(244, 63, 94, 0.3)",
                                    background: "rgba(244, 63, 94, 0.06)",
                                    color: "var(--accent-rose)",
                                  }
                                : {}),
                            }}
                          >
                            <span className="quiz-option-letter">
                              {String.fromCharCode(65 + j)}
                            </span>
                            {option}
                            {showResults && j === q.correctAnswer && (
                              <CheckCircle2
                                size={16}
                                style={{
                                  marginLeft: "auto",
                                  color: "var(--accent-emerald)",
                                }}
                              />
                            )}
                          </div>
                        );
                      })}
                    </div>
                    {showResults && (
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

                {!showResults && (
                  <button
                    className="generate-btn"
                    onClick={handleSubmitQuiz}
                    disabled={
                      Object.keys(selectedAnswers).length !==
                      course.quiz.questions.length
                    }
                    style={{ width: "100%", marginTop: "var(--space-4)" }}
                  >
                    Submit Quiz (
                    {Object.keys(selectedAnswers).length}/
                    {course.quiz.questions.length} answered)
                  </button>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </motion.div>
  );
}
