import { NextRequest, NextResponse } from "next/server";
import { courseBuilderGraph } from "@/lib/agents/course-builder";
import { Command } from "@langchain/langgraph";

export async function POST(req: NextRequest) {
  try {
    const { threadId, approved, feedback } = await req.json();

    if (!threadId) {
      return NextResponse.json(
        { error: "Thread ID is required" },
        { status: 400 }
      );
    }

    const config = { configurable: { thread_id: threadId } };

    // Create SSE stream for the resumed workflow
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        try {
          // Resume with human response — use type assertion since Command's
          // generic inference doesn't align with the graph's state annotation
          const resumeInput = new Command({
            resume: { approved: !!approved, feedback: feedback || null },
          });
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const eventStream = courseBuilderGraph.stream(resumeInput as any, {
            ...config,
            streamMode: "updates",
          });

          for await (const event of await eventStream) {
            const data = JSON.stringify({
              threadId,
              event,
              timestamp: new Date().toISOString(),
            });
            controller.enqueue(
              encoder.encode(`data: ${data}\n\n`)
            );
          }

          // Check final state
          const finalState = await courseBuilderGraph.getState(config);

          // Check if we hit another interrupt (rejection loop)
          const isInterrupted =
            finalState.tasks &&
            finalState.tasks.some(
              (t: { interrupts?: unknown[] }) =>
                t.interrupts && t.interrupts.length > 0
            );

          if (isInterrupted) {
            const interruptData = JSON.stringify({
              threadId,
              type: "interrupt",
              state: {
                lessonPlan: finalState.values.lessonPlan,
                quiz: finalState.values.quiz,
                validationReport: finalState.values.validationReport,
              },
              timestamp: new Date().toISOString(),
            });
            controller.enqueue(
              encoder.encode(`data: ${interruptData}\n\n`)
            );
          } else if (finalState.values.coursePackage) {
            const completeData = JSON.stringify({
              threadId,
              type: "complete",
              coursePackage: finalState.values.coursePackage,
              timestamp: new Date().toISOString(),
            });
            controller.enqueue(
              encoder.encode(`data: ${completeData}\n\n`)
            );
          }

          controller.enqueue(encoder.encode(`data: [DONE]\n\n`));
          controller.close();
        } catch (error) {
          const errorData = JSON.stringify({
            type: "error",
            error:
              error instanceof Error
                ? error.message
                : "Failed to resume workflow",
          });
          controller.enqueue(
            encoder.encode(`data: ${errorData}\n\n`)
          );
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to process approval",
      },
      { status: 500 }
    );
  }
}
