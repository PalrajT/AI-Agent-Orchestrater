import { NextRequest, NextResponse } from "next/server";
import { courseBuilderGraph } from "@/lib/agents/course-builder";

export async function POST(req: NextRequest) {
  try {
    const { topic, difficulty } = await req.json();

    if (!topic || !difficulty) {
      return NextResponse.json(
        { error: "Topic and difficulty are required" },
        { status: 400 }
      );
    }

    const threadId = `thread_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    const config = { configurable: { thread_id: threadId } };

    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        try {
          const eventStream = courseBuilderGraph.stream(
            {
              topic,
              difficulty,
              research: null,
              lessonPlan: null,
              quiz: null,
              validationReport: null,
              coursePackage: null,
              feedback: null,
              currentAgent: "researching",
              error: null,
            },
            { ...config, streamMode: "updates" }
          );

          // Accumulate state from every node so we can emit it at the interrupt
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          let accumulatedState: Record<string, any> = {};
          let interruptDetected = false;

          for await (const event of await eventStream) {
            // LangGraph surfaces the interrupt as { __interrupt__: [...] }
            if (event && typeof event === "object" && "__interrupt__" in event) {
              interruptDetected = true;

              // Use getState as the authoritative source — it has the full
              // checkpointed state with all node outputs persisted
              const snapshotState = await courseBuilderGraph.getState(config);
              const interruptData = JSON.stringify({
                threadId,
                type: "interrupt",
                state: {
                  lessonPlan:
                    snapshotState.values.lessonPlan ??
                    accumulatedState.lessonPlan ??
                    null,
                  quiz:
                    snapshotState.values.quiz ??
                    accumulatedState.quiz ??
                    null,
                  validationReport:
                    snapshotState.values.validationReport ??
                    accumulatedState.validationReport ??
                    null,
                },
                timestamp: new Date().toISOString(),
              });
              controller.enqueue(encoder.encode(`data: ${interruptData}\n\n`));
              break;
            }

            // Merge each node's partial state output into our accumulator
            if (event && typeof event === "object") {
              for (const nodeOutput of Object.values(event)) {
                if (nodeOutput && typeof nodeOutput === "object") {
                  accumulatedState = {
                    ...accumulatedState,
                    ...(nodeOutput as object),
                  };
                }
              }
            }

            // Forward the raw event to the client for agent-status updates
            const data = JSON.stringify({
              threadId,
              event,
              timestamp: new Date().toISOString(),
            });
            controller.enqueue(encoder.encode(`data: ${data}\n\n`));
          }

          // Fallback: if interrupt wasn't in the stream, check getState
          if (!interruptDetected) {
            const currentState = await courseBuilderGraph.getState(config);
            const isInterrupted =
              currentState.tasks &&
              currentState.tasks.some(
                (t: { interrupts?: unknown[] }) =>
                  t.interrupts && t.interrupts.length > 0
              );

            if (isInterrupted) {
              const interruptData = JSON.stringify({
                threadId,
                type: "interrupt",
                state: {
                  lessonPlan: currentState.values.lessonPlan,
                  quiz: currentState.values.quiz,
                  validationReport: currentState.values.validationReport,
                },
                timestamp: new Date().toISOString(),
              });
              controller.enqueue(encoder.encode(`data: ${interruptData}\n\n`));
            }
          }

          controller.enqueue(encoder.encode(`data: [DONE]\n\n`));
          controller.close();
        } catch (error) {
          const errorData = JSON.stringify({
            type: "error",
            error:
              error instanceof Error ? error.message : "Unknown error occurred",
          });
          controller.enqueue(encoder.encode(`data: ${errorData}\n\n`));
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
          error instanceof Error ? error.message : "Failed to start generation",
      },
      { status: 500 }
    );
  }
}
