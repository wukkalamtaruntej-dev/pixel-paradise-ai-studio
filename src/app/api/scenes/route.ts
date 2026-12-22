import { NextResponse } from "next/server";
import { pickDemoBackdrop } from "@/lib/prompts";
import { sceneUpdateSchema } from "@/lib/schemas";
import { newId, readDb, writeDb } from "@/lib/store";

export async function POST(req: Request) {
  const body = await req.json();
  const parsed = sceneUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid scene update." }, { status: 400 });
  }
  const db = readDb();
  const project = db.projects.find((p) => p.id === parsed.data.projectId);
  if (!project) return NextResponse.json({ error: "Project not found." }, { status: 404 });

  if (parsed.data.action === "add") {
    const pos = project.scenes.length;
    project.scenes.push({
      id: newId("scn"),
      position: pos,
      title: `Scene ${pos + 1}`,
      description: "New animated scene description.",
      background: "Golden-hour turquoise lagoon",
      cameraDirection: "Slow cinematic push-in",
      sfxSuggestion: "Gentle ocean breeze",
      durationSec: 5,
      expression: "friendly",
      characterIds: [],
      imageUrl: pickDemoBackdrop("lagoon", pos),
      musicVolume: 0.25,
      sfxVolume: 0.6,
      sfxStartSec: 0,
      dialogues: [
        { id: newId("dlg"), speaker: "NARRATOR", text: "A new moment begins.", emotion: "warm" },
      ],
    });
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

  project.scenes.forEach((s, i) => { s.position = i; });
  if (parsed.data.script) project.script = parsed.data.script;
  project.updatedAt = new Date().toISOString();
  writeDb(db);
  return NextResponse.json({ project });
}
