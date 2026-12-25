import fs from "fs";
import { NextResponse } from "next/server";
import {
  canAccessProject,
  canModifyProject,
  getSessionActor,
  projectForbiddenResponse,
} from "@/lib/auth";
import { resolveAssetUrlToLocalPath } from "@/lib/storage";
import { readDb, writeDb } from "@/lib/store";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const actor = await getSessionActor();
  const { id } = await context.params;
  const db = readDb();
  const project = db.projects.find((p) => p.id === id);
  if (!project) return NextResponse.json({ error: "Project not found." }, { status: 404 });
  if (!canAccessProject(actor, project)) return projectForbiddenResponse();
  const mediaJobs = db.mediaJobs.filter((j) => j.projectId === id);
  const exportJobs = db.exportJobs.filter((j) => j.projectId === id);
  return NextResponse.json({
    project,
    mediaJobs,
    exportJobs,
    canEdit: canModifyProject(actor, project),
    isOwner: actor.isOwner,
  });
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const actor = await getSessionActor();
  const { id } = await context.params;
  const body = await req.json();
  const db = readDb();
  const project = db.projects.find((p) => p.id === id);
  if (!project) return NextResponse.json({ error: "Project not found." }, { status: 404 });
  if (!canModifyProject(actor, project)) return projectForbiddenResponse();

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
  const actor = await getSessionActor();
  const { id } = await context.params;
  const db = readDb();
  const target = db.projects.find((p) => p.id === id);
  if (!target) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }
  if (!canModifyProject(actor, target)) return projectForbiddenResponse();

  if (target.referenceVideo?.url) {
    const refFile = resolveAssetUrlToLocalPath(target.referenceVideo.url);
    if (refFile && fs.existsSync(refFile)) fs.unlinkSync(refFile);
  }
  db.projects = db.projects.filter((p) => p.id !== id);
  db.mediaJobs = db.mediaJobs.filter((j) => j.projectId !== id);
  db.exportJobs = db.exportJobs.filter((j) => j.projectId !== id);
  writeDb(db);
  return NextResponse.json({ deleted: true });
}
