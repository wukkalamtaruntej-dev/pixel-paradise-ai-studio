import fs from "fs";
import { NextResponse } from "next/server";
import { getEffectiveComfyConfig, submitComfyWanVideoJob } from "@/lib/providers/comfyui";
import { NeedsConfigurationError } from "@/lib/providers/llm";
import { submitVideoJob } from "@/lib/providers/video";
import { videoGenerateSchema } from "@/lib/schemas";
import { resolveAssetUrlToLocalPath } from "@/lib/storage";
import { newId, readDb, writeDb } from "@/lib/store";
import { canModifyProject, getSessionActor, projectForbiddenResponse } from "@/lib/auth";
import { SAFE_NEGATIVE_PROMPT, SAFE_PROMPT_SUFFIX, checkContentSafety } from "@/lib/safety";
import { checkDailyQuota, checkRateLimit, getClientKey } from "@/lib/limits";

export async function POST(req: Request) {
  try {
    const actor = await getSessionActor();
    const rl = checkRateLimit({
      key: getClientKey(req, actor.id),
      scope: "videos",
      limit: 4,
      windowMs: 60_000,
    });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: `Too many video requests. Please wait ${rl.retryAfterSec}s.` },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
      );
    }
    const body = await req.json();
    const parsed = videoGenerateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid video generation request." }, { status: 400 });
    }
    const safety = checkContentSafety(parsed.data.prompt);
    if (!safety.safe) {
      return NextResponse.json({ error: safety.reason, status: "blocked_safety" }, { status: 400 });
    }
    const db = readDb();
    if (!actor.isOwner) {
      const quota = checkDailyQuota({ db, kind: "video", userId: actor.id });
      if (!quota.allowed) {
        return NextResponse.json({ error: quota.message, status: "limit_reached" }, { status: 429 });
      }
    }
    const project = db.projects.find((p) => p.id === parsed.data.projectId);
    const scene = project?.scenes.find((s) => s.id === parsed.data.sceneId);
    if (!project || !scene) return NextResponse.json({ error: "Scene not found." }, { status: 404 });
    if (!canModifyProject(actor, project)) return projectForbiddenResponse();

    let imageDataUrl: string | undefined;
    let imageBuffer: Buffer | undefined;
    let imageMime: string | undefined;
    if (parsed.data.useSceneImage && scene.imageUrl) {
      const p = resolveAssetUrlToLocalPath(scene.imageUrl);
      if (p && fs.existsSync(p)) {
        imageMime = p.endsWith(".png") ? "image/png" : "image/jpeg";
        imageBuffer = fs.readFileSync(p);
        imageDataUrl = `data:${imageMime};base64,${imageBuffer.toString("base64")}`;
      }
    }

    // Build provider prompt directly from the project's dynamic production plan (NOT a hardcoded generic string!)
    const vd = project.visualDirection;
    const env = project.environments?.find((e) => e.id === scene.environmentId);
    const positivePrompt = [
      parsed.data.prompt?.trim() || scene.animationPrompt || scene.description,
      vd ? `Style: ${vd.style}. Lighting: ${vd.lighting}. Materials: ${vd.materialDirection}.` : "",
      env ? `Environment: ${env.name} (${env.atmosphere}).` : "",
      scene.shotType ? `Shot: ${scene.shotType}. Camera: ${scene.cameraDirection}.` : `Camera: ${scene.cameraDirection}.`,
      scene.continuityNotes ? `Continuity: ${scene.continuityNotes}` : "",
      SAFE_PROMPT_SUFFIX,
    ]
      .filter(Boolean)
      .join(" ");

    const negativePrompt = [scene.negativePrompt, SAFE_NEGATIVE_PROMPT].filter(Boolean).join(", ");
    const fullPrompt = `${positivePrompt} Avoid: ${negativePrompt}`;

    const comfy = getEffectiveComfyConfig();
    const useComfy = Boolean(comfy.baseUrl);

    const sub = useComfy
      ? await submitComfyWanVideoJob({
          prompt: positivePrompt,
          negativePrompt,
          aspectRatio: project.aspectRatio,
          durationSec: parsed.data.durationSec,
          startImageBuffer: imageBuffer,
          startImageMime: imageMime,
        })
      : await submitVideoJob({
          prompt: fullPrompt,
          imageDataUrl,
          durationSec: parsed.data.durationSec,
          aspectRatio: project.aspectRatio,
        });

    const now = new Date().toISOString();
    const job = {
      id: newId("vid"),
      projectId: project.id,
      sceneId: scene.id,
      kind: "video" as const,
      provider: sub.provider,
      providerJobId: sub.providerJobId,
      status: sub.status,
      durationSec: parsed.data.durationSec,
      estimatedCostUsd: sub.estimatedCostUsd,
      createdAt: now,
      updatedAt: now,
    };
    db.mediaJobs.unshift(job);
    writeDb(db);
    return NextResponse.json(
      {
        job,
        promptUsed: positivePrompt,
        freeGpu: useComfy,
        consistencyNote: imageBuffer
          ? "Using your scene's 3D starting frame for stronger visual consistency."
          : "Text-to-video without a starting frame: generate a frame first if you want tighter visual consistency.",
      },
      { status: 202 }
    );
  } catch (err) {
    if (err instanceof NeedsConfigurationError) {
      return NextResponse.json(
        { status: "needs_configuration", error: err.message, envVars: err.envVars, provider: err.provider },
        { status: 503 }
      );
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Video job submission failed." },
      { status: 500 }
    );
  }
}
