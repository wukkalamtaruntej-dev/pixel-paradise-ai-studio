import fs from "fs";
import { NextResponse } from "next/server";
import { canModifyProject, getSessionActor, projectForbiddenResponse } from "@/lib/auth";
import { submitLipSyncJob } from "@/lib/providers/lipsync";
import { NeedsConfigurationError } from "@/lib/providers/llm";
import { lipsyncSchema } from "@/lib/schemas";
import { resolveAssetUrlToLocalPath } from "@/lib/storage";
import { newId, readDb, writeDb } from "@/lib/store";

export async function POST(req: Request) {
  try {
    const actor = await getSessionActor();
    const body = await req.json();
    const parsed = lipsyncSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid lip-sync request." }, { status: 400 });
    }
    const db = readDb();
    const project = db.projects.find((p) => p.id === parsed.data.projectId);
    const scene = project?.scenes.find((s) => s.id === parsed.data.sceneId);
    const dlg = scene?.dialogues.find((d) => d.id === parsed.data.dialogueId);
    if (!project || !scene || !dlg) {
      return NextResponse.json({ error: "Scene or dialogue line not found." }, { status: 404 });
    }
    if (!canModifyProject(actor, project)) return projectForbiddenResponse();
    if (!scene.videoUrl) {
      return NextResponse.json({ error: "Attach or generate a video clip for this scene first." }, { status: 400 });
    }
    if (!dlg.audioUrl) {
      return NextResponse.json({ error: "Generate voice audio for this dialogue line first." }, { status: 400 });
    }

    if (!process.env.LIPSYNC_API_KEY || !process.env.LIPSYNC_MODEL) {
      throw new NeedsConfigurationError(
        "AI Lip-Sync",
        ["LIPSYNC_API_KEY", "LIPSYNC_MODEL"],
        "Lip-sync needs configuration. Set LIPSYNC_API_KEY and LIPSYNC_MODEL (e.g. sync/lipsync-2) in Render → Environment. Note: many lip-sync models target human faces; test one short cartoon clip first."
      );
    }

    const vPath = resolveAssetUrlToLocalPath(scene.videoUrl);
    const aPath = resolveAssetUrlToLocalPath(dlg.audioUrl);
    if (!vPath || !aPath || !fs.existsSync(vPath) || !fs.existsSync(aPath)) {
      return NextResponse.json({ error: "Video or audio asset file could not be read from disk." }, { status: 400 });
    }

    const lowerV = vPath.toLowerCase();
    const videoMime = lowerV.endsWith(".webm")
      ? "video/webm"
      : lowerV.endsWith(".mov")
        ? "video/quicktime"
        : "video/mp4";

    const sub = await submitLipSyncJob({
      videoDataUrl: `data:${videoMime};base64,${fs.readFileSync(vPath).toString("base64")}`,
      audioDataUrl: `data:audio/mpeg;base64,${fs.readFileSync(aPath).toString("base64")}`,
      durationSec: scene.durationSec,
    });

    const now = new Date().toISOString();
    const job = {
      id: newId("lip"),
      projectId: project.id,
      sceneId: scene.id,
      kind: "lipsync" as const,
      provider: sub.provider,
      providerJobId: sub.providerJobId,
      status: "queued" as const,
      durationSec: scene.durationSec,
      estimatedCostUsd: sub.estimatedCostUsd,
      createdAt: now,
      updatedAt: now,
    };
    db.mediaJobs.unshift(job);
    writeDb(db);
    return NextResponse.json({ job }, { status: 202 });
  } catch (err) {
    if (err instanceof NeedsConfigurationError) {
      return NextResponse.json(
        { status: "needs_configuration", error: err.message, envVars: err.envVars, provider: err.provider },
        { status: 503 }
      );
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Lip-sync job failed." },
      { status: 500 }
    );
  }
}
