import { NextResponse } from "next/server";
import { canModifyProject, getSessionActor, projectForbiddenResponse } from "@/lib/auth";
import { saveUploadedFile } from "@/lib/storage";
import { readDb, writeDb } from "@/lib/store";

export async function POST(req: Request) {
  const actor = await getSessionActor();
  const form = await req.formData();
  const file = form.get("file");
  const projectId = String(form.get("projectId") || "");
  const sceneId = String(form.get("sceneId") || "");
  if (!(file instanceof File) || !file.type.startsWith("video/")) {
    return NextResponse.json({ error: "Please upload an MP4 or WebM video clip." }, { status: 400 });
  }
  if (file.size > 100 * 1024 * 1024) {
    return NextResponse.json({ error: "Video clip must be under 100 MB." }, { status: 400 });
  }
  const db = readDb();
  const project = db.projects.find((p) => p.id === projectId);
  const scene = project?.scenes.find((s) => s.id === sceneId);
  if (!project || !scene) return NextResponse.json({ error: "Scene not found." }, { status: 404 });
  if (!canModifyProject(actor, project)) return projectForbiddenResponse();

  const buffer = Buffer.from(await file.arrayBuffer());
  const saved = await saveUploadedFile({ subdir: `videos/${projectId}`, originalName: file.name, buffer });
  scene.videoUrl = saved.url;
  project.updatedAt = new Date().toISOString();
  writeDb(db);
  return NextResponse.json({ url: saved.url, project });
}
