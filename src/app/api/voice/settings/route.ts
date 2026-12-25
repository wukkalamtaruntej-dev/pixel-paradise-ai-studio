import { NextResponse } from "next/server";
import { canModifyProject, getSessionActor, projectForbiddenResponse } from "@/lib/auth";
import { voiceSettingSchema } from "@/lib/schemas";
import { readDb, writeDb } from "@/lib/store";

export async function POST(req: Request) {
  const actor = await getSessionActor();
  const body = await req.json();
  const parsed = voiceSettingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid voice setting." }, { status: 400 });
  }
  const db = readDb();
  const project = db.projects.find((p) => p.id === parsed.data.projectId);
  if (!project) return NextResponse.json({ error: "Project not found." }, { status: 404 });
  if (!canModifyProject(actor, project)) return projectForbiddenResponse();

  const existing = project.voiceSettings.find((v) => v.speaker === parsed.data.speaker);
  if (existing) {
    existing.voiceType = parsed.data.voiceType;
    existing.speed = parsed.data.speed;
    existing.pitch = parsed.data.pitch;
  } else {
    project.voiceSettings.push({
      speaker: parsed.data.speaker,
      voiceType: parsed.data.voiceType,
      speed: parsed.data.speed,
      pitch: parsed.data.pitch,
    });
  }
  project.updatedAt = new Date().toISOString();
  writeDb(db);
  return NextResponse.json({ project });
}
