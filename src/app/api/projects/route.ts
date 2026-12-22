import { NextResponse } from "next/server";
import { createProjectSchema } from "@/lib/schemas";
import { newId, readDb, writeDb } from "@/lib/store";

export async function GET() {
  const db = readDb();
  return NextResponse.json({ projects: db.projects });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = createProjectSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid project details.", issues: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const db = readDb();
    const now = new Date().toISOString();
    const project = {
      id: newId("proj"),
      title: parsed.data.title,
      description: parsed.data.description,
      language: parsed.data.language,
      aspectRatio: parsed.data.aspectRatio,
      visualStyle: parsed.data.visualStyle,
      status: "draft" as const,
      characterIds: parsed.data.characterIds,
      scenes: [],
      voiceSettings: [
        { speaker: "NARRATOR", voiceType: "friendly_narrator" as const, speed: 0.98, pitch: 0 },
      ],
      createdAt: now,
      updatedAt: now,
    };
    db.projects.unshift(project);
    writeDb(db);
    return NextResponse.json({ project }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create project." },
      { status: 500 }
    );
  }
}
