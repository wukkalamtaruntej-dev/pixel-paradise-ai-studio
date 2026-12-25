import fs from "fs";
import { NextResponse } from "next/server";
import { resolveAssetUrlToLocalPath } from "@/lib/storage";
import { readDb, writeDb } from "@/lib/store";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const db = readDb();
  const project = db.projects.find((p) => p.id === id);
  if (!project) return NextResponse.json({ error: "Project not found." }, { status: 404 });
  const mediaJobs = db.mediaJobs.filter((j) => j.projectId === id);
  const exportJobs = db.exportJobs.filter((j) => j.projectId === id);
  return NextResponse.json({ project, mediaJobs, exportJobs });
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
  if (["16:9", "9:16", "1:1"].includes(body.aspectRatio)) project.aspectRatio = body.aspectRatio;
  if (["english", "telugu", "english_telugu", "other"].includes(body.language)) project.language = body.language;
  if (typeof body.visualStyle === "string") project.visualStyle = body.visualStyle;
  if (["auto", "2d_scripted", "generative_ai", "hybrid"].includes(body.engine)) project.engine = body.engine;
  if (["standard", "hd", "cinema"].includes(body.quality)) project.quality = body.quality;
  if (typeof body.captionStyle === "string") project.captionStyle = body.captionStyle;
  if (Array.isArray(body.projectCharacters)) project.projectCharacters = body.projectCharacters;
  if (Array.isArray(body.characterIds)) project.characterIds = body.characterIds;
  if (body.referenceVideo === null && project.referenceVideo?.url) {
    const refFile = resolveAssetUrlToLocalPath(project.referenceVideo.url);
    if (refFile && fs.existsSync(refFile)) fs.unlinkSync(refFile);
    project.referenceVideo = null;
  } else if (body.referenceVideo && typeof body.referenceVideo === "object") {
    project.referenceVideo = body.referenceVideo;
  }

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
  const target = db.projects.find((p) => p.id === id);
  if (target?.referenceVideo?.url) {
    const refFile = resolveAssetUrlToLocalPath(target.referenceVideo.url);
    if (refFile && fs.existsSync(refFile)) fs.unlinkSync(refFile);
  }
  const before = db.projects.length;
  db.projects = db.projects.filter((p) => p.id !== id);
  if (db.projects.length === before) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }
  db.mediaJobs = db.mediaJobs.filter((j) => j.projectId !== id);
  db.exportJobs = db.exportJobs.filter((j) => j.projectId !== id);
  writeDb(db);
  return NextResponse.json({ deleted: true });
}
