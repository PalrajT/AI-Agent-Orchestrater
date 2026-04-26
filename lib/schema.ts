import { z } from "zod";

// ── Lesson Plan Schema ──────────────────────────────────────────────────────
// NOTE: OpenAI structured outputs require ALL properties to be in `required`.
// Use .default([]) instead of .optional() — this keeps the field required
// but gives it a sensible fallback. Also avoid .min()/.max()/.length() on
// arrays as OpenAI's strict schema mode doesn't support those constraints.

export const LessonSectionSchema = z.object({
  title: z.string().describe("Section heading"),
  content: z.string().describe("Main instructional content for this section"),
  keyTakeaways: z
    .array(z.string())
    .describe("2-4 key takeaways from this section"),
  examples: z
    .array(z.string())
    .describe("Real-world examples or analogies (can be empty array)"),
});

export const LessonPlanSchema = z.object({
  title: z.string().describe("Course title"),
  overview: z.string().describe("1-2 sentence course overview"),
  objectives: z
    .array(z.string())
    .describe("3-5 learning objectives the student will achieve"),
  sections: z
    .array(LessonSectionSchema)
    .describe("Ordered list of 3-5 lesson sections"),
  estimatedDuration: z
    .string()
    .describe("Estimated time to complete, e.g. '45 minutes'"),
});

// ── Quiz Schema ─────────────────────────────────────────────────────────────
export const QuizQuestionSchema = z.object({
  question: z.string().describe("The quiz question"),
  options: z
    .array(z.string())
    .describe("Exactly 4 answer options (A, B, C, D)"),
  correctAnswer: z
    .number()
    .describe("Index of the correct answer: 0 for A, 1 for B, 2 for C, 3 for D"),
  explanation: z
    .string()
    .describe("Brief explanation of why the answer is correct"),
});

export const QuizSchema = z.object({
  title: z.string().describe("Quiz title"),
  questions: z
    .array(QuizQuestionSchema)
    .describe("5 multiple choice questions testing the lesson objectives"),
});

// ── Research Output Schema ──────────────────────────────────────────────────
export const ResearchSchema = z.object({
  summary: z.string().describe("Brief summary of the topic landscape"),
  keyConcepts: z
    .array(z.string())
    .describe("Core concepts that must be covered"),
  subtopics: z
    .array(z.string())
    .describe("Recommended subtopics to structure the lesson around"),
  difficultyNotes: z
    .string()
    .describe("Notes on how to calibrate difficulty for the target audience"),
  prerequisites: z
    .array(z.string())
    .describe("Prerequisite knowledge (use empty array if none)"),
});

// ── Validation Report Schema ────────────────────────────────────────────────
export const ValidationReportSchema = z.object({
  overallScore: z
    .number()
    .describe("Overall quality score out of 100"),
  coverageScore: z
    .number()
    .describe("How well the quiz covers lesson objectives, out of 100"),
  alignmentNotes: z
    .string()
    .describe("Analysis of how well quiz aligns with lesson content"),
  suggestions: z
    .array(z.string())
    .describe("Improvement suggestions (use empty array if none)"),
  readyForApproval: z
    .boolean()
    .describe("Whether content meets quality threshold for human review"),
});

// ── Final Course Package Schema ─────────────────────────────────────────────
export const CoursePackageSchema = z.object({
  id: z.string().describe("Unique course identifier"),
  title: z.string().describe("Course title"),
  topic: z.string().describe("Original topic"),
  difficulty: z
    .enum(["beginner", "intermediate", "advanced"])
    .describe("Difficulty level"),
  summary: z.string().describe("One-line smart summary"),
  tags: z.array(z.string()).describe("Auto-generated tags"),
  lessonPlan: LessonPlanSchema,
  quiz: QuizSchema,
  validationScore: z.number().describe("Quality score from validator"),
  createdAt: z.string().describe("ISO timestamp"),
});

// ── Agent State (used by LangGraph) ─────────────────────────────────────────
export type AgentStatus =
  | "idle"
  | "researching"
  | "structuring"
  | "generating_quiz"
  | "validating"
  | "awaiting_approval"
  | "finalizing"
  | "complete"
  | "error";

export interface GraphState {
  topic: string;
  difficulty: "beginner" | "intermediate" | "advanced";
  research: z.infer<typeof ResearchSchema> | null;
  lessonPlan: z.infer<typeof LessonPlanSchema> | null;
  quiz: z.infer<typeof QuizSchema> | null;
  validationReport: z.infer<typeof ValidationReportSchema> | null;
  coursePackage: z.infer<typeof CoursePackageSchema> | null;
  feedback: string | null;
  currentAgent: AgentStatus;
  error: string | null;
}

// ── Inferred Types ──────────────────────────────────────────────────────────
export type LessonPlan = z.infer<typeof LessonPlanSchema>;
export type LessonSection = z.infer<typeof LessonSectionSchema>;
export type QuizQuestion = z.infer<typeof QuizQuestionSchema>;
export type Quiz = z.infer<typeof QuizSchema>;
export type Research = z.infer<typeof ResearchSchema>;
export type ValidationReport = z.infer<typeof ValidationReportSchema>;
export type CoursePackage = z.infer<typeof CoursePackageSchema>;
