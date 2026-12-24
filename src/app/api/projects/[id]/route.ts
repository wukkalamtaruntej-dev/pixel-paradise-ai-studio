import { NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/store";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const db = readDb();
  const project = db.projects.find((p) => p.id === id);
  if (!project) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }
  const jobs = db.mediaJobs.filter((j) => j.projectId === id);
  const exports = db.exportJobs.filter((e) => e.projectId === id);
  return NextResponse.json({ project, mediaJobs: jobs, exportJobs: exports });
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const body = await req.json();
  const db = readDb();
  const project = db.projects.find((p) => p.id === id);
  if (!project) return NextResponse.json({ error: "Project not found." }, { status: 404 });

  if (typeof body.title === "string" && body.title.trim()) project.title = body.title.trim();
  if (typeof body.description === "string") project.description = body.description.trim();
  if (body.aspectRatio === "16:9" || body.aspectRatio === "9:16") project.aspectRatio = body.aspectRatio;
  if (["english", "telugu", "english_telugu"].includes(body.language)) project.language = body.language;
  if (["photorealistic", "3d_cartoon", "3d_blocky", "2d_action", "2d_storybook", "anime_cinematic"].includes(body.visualStyle)) {
    project.visualStyle = body.visualStyle;
  }
  if (Array.isArray(body.characterIds)) project.characterIds = body.characterIds;
  project.updatedAt = new Date().toISOString();
  writeDb(db);
  return NextResponse.json({ project });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const db = readDb();
  const before = db.projects.length;
  db.projects = db.projects.filter((p) => p.id !== id);
  if (db.projects.length === before) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }
  writeDb(db);
  return NextResponse.json({ ok: true });
}
