import { StateGraph, Annotation, MemorySaver } from "@langchain/langgraph";
import { interrupt } from "@langchain/langgraph";
import { generateObject } from "ai";
import { groq } from "@ai-sdk/groq";
import {
  ResearchSchema,
  LessonPlanSchema,
  QuizSchema,
  ValidationReportSchema,
  type GraphState,
} from "@/lib/schema";

// ── Shared model config ─────────────────────────────────────────────────────
// Llama 4 Scout supports json_schema in best-effort mode (strict: false)
// but NOT strict mode. Set strictJsonSchema: false to use best-effort.
const model = groq("meta-llama/llama-4-scout-17b-16e-instruct");
const providerOptions = { groq: { structuredOutputs: true, strictJsonSchema: false } };

// ── State Annotation ────────────────────────────────────────────────────────
const CourseStateAnnotation = Annotation.Root({
  topic: Annotation<string>,
  difficulty: Annotation<"beginner" | "intermediate" | "advanced">,
  research: Annotation<GraphState["research"]>,
  lessonPlan: Annotation<GraphState["lessonPlan"]>,
  quiz: Annotation<GraphState["quiz"]>,
  validationReport: Annotation<GraphState["validationReport"]>,
  coursePackage: Annotation<GraphState["coursePackage"]>,
  feedback: Annotation<string | null>,
  currentAgent: Annotation<GraphState["currentAgent"]>,
  error: Annotation<string | null>,
});

type CourseState = typeof CourseStateAnnotation.State;

// ── Agent Node: Researcher ──────────────────────────────────────────────────
async function researcherNode(state: CourseState): Promise<Partial<CourseState>> {
  try {
    const { object: research } = await generateObject({
      model,
      schema: ResearchSchema,
      providerOptions,
      prompt: `You are an expert educational researcher. Analyze the following topic for a ${state.difficulty} level course.

Topic: ${state.topic}

Research this topic thoroughly and provide:
1. A comprehensive summary of the topic landscape
2. The core concepts that must be covered
3. Recommended subtopics to structure the lesson around
4. Notes on calibrating difficulty for ${state.difficulty} level students
5. Any prerequisite knowledge needed

${state.feedback ? `Previous feedback from instructor: ${state.feedback}` : ""}`,
    });

    return {
      research,
      currentAgent: "structuring",
      feedback: null,
    };
  } catch (error) {
    return {
      error: `Researcher agent failed: ${error instanceof Error ? error.message : "Unknown error"}`,
      currentAgent: "error",
    };
  }
}

// ── Agent Node: Architect ───────────────────────────────────────────────────
async function architectNode(state: CourseState): Promise<Partial<CourseState>> {
  try {
    const { object: lessonPlan } = await generateObject({
      model,
      schema: LessonPlanSchema,
      providerOptions,
      prompt: `You are an expert instructional designer. Create a structured lesson plan based on the following research.

Topic: ${state.topic}
Difficulty: ${state.difficulty}
Research Summary: ${state.research?.summary}
Key Concepts: ${state.research?.keyConcepts?.join(", ")}
Subtopics: ${state.research?.subtopics?.join(", ")}
Difficulty Notes: ${state.research?.difficultyNotes}

${state.feedback ? `IMPORTANT - Instructor feedback to incorporate: ${state.feedback}` : ""}

Create a well-structured lesson plan with:
1. A compelling title
2. Clear overview
3. 3-5 measurable learning objectives
4. 3-5 detailed sections with content, key takeaways, and examples
5. Estimated duration`,
    });

    return {
      lessonPlan,
      currentAgent: "generating_quiz",
    };
  } catch (error) {
    return {
      error: `Architect agent failed: ${error instanceof Error ? error.message : "Unknown error"}`,
      currentAgent: "error",
    };
  }
}

// ── Agent Node: Quiz Builder ────────────────────────────────────────────────
async function quizBuilderNode(state: CourseState): Promise<Partial<CourseState>> {
  try {
    const sections = state.lessonPlan?.sections
      ?.map((s) => `${s.title}: ${s.keyTakeaways?.join(", ")}`)
      .join("\n");

    const { object: quiz } = await generateObject({
      model,
      schema: QuizSchema,
      providerOptions,
      prompt: `You are an expert assessment designer. Create a quiz that validates understanding of the following lesson.

Course: ${state.lessonPlan?.title}
Objectives: ${state.lessonPlan?.objectives?.join(", ")}
Sections & Key Takeaways:
${sections}

Difficulty: ${state.difficulty}

Create 5 multiple-choice questions that:
1. Test understanding, not memorization
2. Cover the most important concepts from each section
3. Have plausible distractors (wrong answers)
4. Include clear explanations for the correct answer
5. Are calibrated to ${state.difficulty} level`,
    });

    return {
      quiz,
      currentAgent: "validating",
    };
  } catch (error) {
    return {
      error: `Quiz Builder agent failed: ${error instanceof Error ? error.message : "Unknown error"}`,
      currentAgent: "error",
    };
  }
}

// ── Agent Node: Validator ───────────────────────────────────────────────────
async function validatorNode(state: CourseState): Promise<Partial<CourseState>> {
  try {
    const { object: validationReport } = await generateObject({
      model,
      schema: ValidationReportSchema,
      providerOptions,
      prompt: `You are a senior educational quality assurance specialist. Evaluate the alignment between the lesson plan and quiz.

LESSON PLAN:
Title: ${state.lessonPlan?.title}
Objectives: ${state.lessonPlan?.objectives?.join(", ")}
Sections: ${state.lessonPlan?.sections?.map((s) => s.title).join(", ")}

QUIZ:
${state.quiz?.questions?.map((q, i) => `Q${i + 1}: ${q.question}`).join("\n")}

Evaluate:
1. Overall quality score (0-100)
2. How well the quiz covers the lesson's learning objectives (0-100)
3. Whether quiz questions are properly aligned with lesson content
4. Specific improvement suggestions
5. Whether this package is ready for human review`,
    });

    return {
      validationReport,
      currentAgent: "awaiting_approval",
    };
  } catch (error) {
    return {
      error: `Validator agent failed: ${error instanceof Error ? error.message : "Unknown error"}`,
      currentAgent: "error",
    };
  }
}

// ── Agent Node: Approval Gate (Human-in-the-Loop) ───────────────────────────
async function approvalGateNode(state: CourseState): Promise<Partial<CourseState>> {
  const humanResponse = interrupt({
    type: "approval_required",
    lessonPlan: state.lessonPlan,
    quiz: state.quiz,
    validationReport: state.validationReport,
  });

  // humanResponse will contain { approved: boolean, feedback?: string }
  if (humanResponse.approved) {
    return {
      currentAgent: "finalizing",
      feedback: null,
    };
  } else {
    return {
      currentAgent: "structuring",
      feedback: humanResponse.feedback || "Please improve the content quality.",
    };
  }
}

// ── Agent Node: Finalizer ───────────────────────────────────────────────────
async function finalizerNode(state: CourseState): Promise<Partial<CourseState>> {
  try {
    const coursePackage = {
      id: `course_${Date.now()}`,
      title: state.lessonPlan?.title || state.topic,
      topic: state.topic,
      difficulty: state.difficulty,
      summary: `A comprehensive ${state.difficulty} course on ${state.topic} covering ${state.lessonPlan?.sections?.length || 0} sections with ${state.quiz?.questions?.length || 0} assessment questions.`,
      tags: state.research?.keyConcepts?.slice(0, 5) || [state.topic],
      lessonPlan: state.lessonPlan!,
      quiz: state.quiz!,
      validationScore: state.validationReport?.overallScore || 0,
      createdAt: new Date().toISOString(),
    };

    return {
      coursePackage,
      currentAgent: "complete",
    };
  } catch (error) {
    return {
      error: `Finalizer agent failed: ${error instanceof Error ? error.message : "Unknown error"}`,
      currentAgent: "error",
    };
  }
}

// ── Conditional Edge: After Approval ────────────────────────────────────────
function routeAfterApproval(state: CourseState): string {
  if (state.currentAgent === "finalizing") {
    return "finalizer";
  }
  return "architect";
}

// ── Build the Graph ─────────────────────────────────────────────────────────
const builder = new StateGraph(CourseStateAnnotation)
  .addNode("researcher", researcherNode)
  .addNode("architect", architectNode)
  .addNode("quizBuilder", quizBuilderNode)
  .addNode("validator", validatorNode)
  .addNode("approvalGate", approvalGateNode)
  .addNode("finalizer", finalizerNode)
  .addEdge("__start__", "researcher")
  .addEdge("researcher", "architect")
  .addEdge("architect", "quizBuilder")
  .addEdge("quizBuilder", "validator")
  .addEdge("validator", "approvalGate")
  .addConditionalEdges("approvalGate", routeAfterApproval, [
    "finalizer",
    "architect",
  ])
  .addEdge("finalizer", "__end__");

// ── Compile with Checkpoint ─────────────────────────────────────────────────
const checkpointer = new MemorySaver();

export const courseBuilderGraph = builder.compile({
  checkpointer,
});

export { CourseStateAnnotation };
export type { CourseState };
