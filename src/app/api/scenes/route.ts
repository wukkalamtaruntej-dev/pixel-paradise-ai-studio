import { NextResponse } from "next/server";
import { canModifyProject, getSessionActor, projectForbiddenResponse } from "@/lib/auth";
import { pickDemoBackdrop } from "@/lib/prompts";
import { sceneUpdateSchema } from "@/lib/schemas";
import { newId, readDb, writeDb } from "@/lib/store";

export async function POST(req: Request) {
  const actor = await getSessionActor();
  const body = await req.json();
  const parsed = sceneUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid scene update." }, { status: 400 });
  }
  const db = readDb();
  const project = db.projects.find((p) => p.id === parsed.data.projectId);
  if (!project) return NextResponse.json({ error: "Project not found." }, { status: 404 });
  if (!canModifyProject(actor, project)) return projectForbiddenResponse();

  if (parsed.data.action === "add") {
    const pos = project.scenes.length;
    project.scenes.push({
      id: newId("scn"),
      position: pos,
      title: `Scene ${pos + 1}`,
      description: "A character explains the next idea clearly.",
      action: "Character points and explains cheerfully.",
      background: "Sunny colorful illustrated forest",
      cameraDirection: "static",
      sfxSuggestion: "Gentle ambient bed",
      durationSec: 5,
      expression: "friendly",
      expressions: ["friendly"],
      gestures: ["explaining"],
      narration: "Here comes the next step.",
      subtitleText: "Here comes the next step.",
      characterIds: [],
      diagramInstructions: [],
      approved: false,
      imageUrl: pickDemoBackdrop("forest", pos),
      musicVolume: 0.25,
      sfxVolume: 0.6,
      sfxStartSec: 0,
      dialogues: [
        { id: newId("dlg"), speaker: "NARRATOR", text: "Here comes the next step.", emotion: "warm" },
      ],
    });
  } else if (parsed.data.action === "duplicate" && parsed.data.sceneId) {
    const idx = project.scenes.findIndex((s) => s.id === parsed.data.sceneId);
    if (idx >= 0) {
      const orig = project.scenes[idx];
      project.scenes.splice(idx + 1, 0, {
        ...JSON.parse(JSON.stringify(orig)),
        id: newId("scn"),
        title: `${orig.title} (Copy)`,
        approved: false,
      });
    }
  } else if (parsed.data.action === "approve" && parsed.data.sceneId) {
    const target = project.scenes.find((s) => s.id === parsed.data.sceneId);
    if (target) target.approved = !target.approved;
  } else if (parsed.data.action === "delete" && parsed.data.sceneId) {
    project.scenes = project.scenes.filter((s) => s.id !== parsed.data.sceneId);
  } else if (parsed.data.action === "reorder" && parsed.data.sceneId && parsed.data.direction) {
    const idx = project.scenes.findIndex((s) => s.id === parsed.data.sceneId);
    const swap = parsed.data.direction === "left" ? idx - 1 : idx + 1;
    if (idx >= 0 && swap >= 0 && swap < project.scenes.length) {
      [project.scenes[idx], project.scenes[swap]] = [project.scenes[swap], project.scenes[idx]];
    }
  } else if (parsed.data.action === "update_one" && parsed.data.sceneId && parsed.data.scene) {
    const idx = project.scenes.findIndex((s) => s.id === parsed.data.sceneId);
    if (idx >= 0) {
      project.scenes[idx] = { ...project.scenes[idx], ...parsed.data.scene, id: project.scenes[idx].id };
    }
  } else if (parsed.data.action === "replace_all" && parsed.data.scenes) {
    project.scenes = parsed.data.scenes;
  }

  if (parsed.data.projectCharacters) {
    project.projectCharacters = parsed.data.projectCharacters;
  }
  project.scenes.forEach((s, i) => { s.position = i; });
  if (parsed.data.script) project.script = parsed.data.script;
  const { runProductionQC } = await import("@/lib/productionPlanner");
  project.qcReport = runProductionQC(project);
  project.updatedAt = new Date().toISOString();
  writeDb(db);
  return NextResponse.json({ project });
}
