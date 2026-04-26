import { NextRequest } from "next/server";
import { streamObject } from "ai";
import { groq } from "@ai-sdk/groq";
import { z } from "zod";

const SummarySchema = z.object({
  tagline: z
    .string()
    .describe("A catchy, concise tagline for the course (max 15 words)"),
  tags: z
    .array(z.string())
    .describe("3-6 relevant topic tags for categorization"),
  emoji: z
    .string()
    .describe("A single emoji that represents the course topic"),
});

export async function POST(req: NextRequest) {
  try {
    const { title, topic, difficulty, objectives } = await req.json();

    const result = streamObject({
      model: groq("meta-llama/llama-4-scout-17b-16e-instruct"),
      schema: SummarySchema,
      providerOptions: { groq: { structuredOutputs: true, strictJsonSchema: false } },
      prompt: `Generate a smart summary for this educational course:

Title: ${title}
Topic: ${topic}
Difficulty: ${difficulty}
Objectives: ${objectives?.join(", ")}

Create:
1. A catchy tagline (max 15 words) that would make someone want to take this course
2. 3-6 relevant tags for categorization  
3. A single emoji that best represents the topic`,
    });

    return result.toTextStreamResponse();
  } catch (error) {
    return new Response(
      JSON.stringify({
        error:
          error instanceof Error
            ? error.message
            : "Failed to generate summary",
      }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
}
