import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

// ── GET /api/courses — Fetch current user's saved courses ──
export async function GET() {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json({ courses: [] });
    }

    const courses = await prisma.course.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: "desc" },
    });

    // Parse JSON strings back to objects
    const parsed = courses.map((c) => ({
      id: c.id,
      title: c.title,
      topic: c.topic,
      difficulty: c.difficulty,
      summary: c.summary,
      tags: JSON.parse(c.tags),
      lessonPlan: JSON.parse(c.lessonPlan),
      quiz: JSON.parse(c.quiz),
      validationScore: c.validationScore,
      createdAt: c.createdAt.toISOString(),
    }));

    return NextResponse.json({ courses: parsed });
  } catch (error) {
    console.error("Fetch courses error:", error);
    return NextResponse.json(
      { error: "Failed to fetch courses" },
      { status: 500 }
    );
  }
}

// ── POST /api/courses — Save a new course ──
export async function POST(req: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "You must be logged in to save courses" },
        { status: 401 }
      );
    }

    const courseData = await req.json();

    const course = await prisma.course.create({
      data: {
        id: courseData.id,
        userId: session.user.id,
        title: courseData.title,
        topic: courseData.topic,
        difficulty: courseData.difficulty,
        summary: courseData.summary || "",
        tags: JSON.stringify(courseData.tags || []),
        lessonPlan: JSON.stringify(courseData.lessonPlan),
        quiz: JSON.stringify(courseData.quiz),
        validationScore: courseData.validationScore || 0,
      },
    });

    return NextResponse.json({ course: { id: course.id } }, { status: 201 });
  } catch (error) {
    console.error("Save course error:", error);
    return NextResponse.json(
      { error: "Failed to save course" },
      { status: 500 }
    );
  }
}
