"use client";

import React from "react";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import type { CoursePackage } from "@/lib/schema";

interface CourseCardProps {
  course: CoursePackage;
  smartSummary?: {
    tagline?: string;
    tags?: string[];
    emoji?: string;
  };
  onClick: () => void;
  index: number;
}

export default function CourseCard({
  course,
  smartSummary,
  onClick,
  index,
}: CourseCardProps) {
  const scoreClass =
    course.validationScore >= 80
      ? "high"
      : course.validationScore >= 60
        ? "medium"
        : "low";

  const displayTags = smartSummary?.tags || course.tags;
  const displaySummary = smartSummary?.tagline || course.summary;
  const displayEmoji = smartSummary?.emoji || "📚";

  return (
    <motion.div
      className="course-card"
      onClick={onClick}
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.45,
        delay: index * 0.1,
        ease: [0.25, 0.46, 0.45, 0.94],
      }}
      whileHover={{ y: -4 }}
    >
      <div className="course-card-accent" />
      <div className="course-card-body">
        <div className="course-card-top">
          <div className="course-card-emoji">{displayEmoji}</div>
          <span className={`difficulty-badge ${course.difficulty}`}>
            {course.difficulty}
          </span>
        </div>

        <h3 className="course-card-title">{course.title}</h3>
        <p className="course-card-summary">{displaySummary}</p>

        <div className="course-card-tags">
          {displayTags.slice(0, 4).map((tag, i) => (
            <span key={i} className="tag-chip">
              {tag}
            </span>
          ))}
        </div>

        <div className="course-card-meta">
          <div className="course-card-score">
            <div className="score-bar">
              <div
                className={`score-fill ${scoreClass}`}
                style={{ width: `${course.validationScore}%` }}
              />
            </div>
            <span>{course.validationScore}%</span>
          </div>
          <div className="course-card-view">
            View Details <ArrowRight size={14} />
          </div>
        </div>
      </div>
    </motion.div>
  );
}
