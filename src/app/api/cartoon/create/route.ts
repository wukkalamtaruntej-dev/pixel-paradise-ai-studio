import { NextResponse } from "next/server";
import { generateProductionPlan, runProductionQC } from "@/lib/productionPlanner";
import { checkComfyUI } from "@/lib/providers/comfyui";
import { createAnimationProjectSchema } from "@/lib/schemas";
import { newId, readDb, writeDb } from "@/lib/store";
import { canAccessProject, getSessionActor } from "@/lib/auth";
import { checkContentSafety } from "@/lib/safety";
import { checkDailyQuota, checkRateLimit, FREE_TIER_LIMITS, getClientKey } from "@/lib/limits";
import type { PipelineStage, Project, ProjectCharacter, ReferenceVideoInfo } from "@/types/studio";

export async function POST(req: Request) {
  const actor = await getSessionActor();
  const rl = checkRateLimit({
    key: getClientKey(req, actor.id),
    scope: "cartoon_create",
    limit: 6,
    windowMs: 60_000,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many requests. Please wait ${rl.retryAfterSec}s before creating another film.` },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }
  const body = await req.json().catch(() => ({}));
  const parsed = createAnimationProjectSchema.safeParse({
    ...body,
    targetDurationSec: Number(body.targetDurationSec ?? 0),
  });
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid animation request." },
      { status: 400 }
    );
  }

  const data = parsed.data;
  if (!actor.isOwner && data.targetDurationSec > FREE_TIER_LIMITS.maxVideoDurationSec) {
    return NextResponse.json(
      {
        error: `Free ₹0 Mode supports videos up to ${FREE_TIER_LIMITS.maxVideoDurationSec} seconds. Shorten duration or pick Auto.`,
        status: "limit_reached",
      },
      { status: 400 }
    );
  }
  const safety = checkContentSafety(data.input, data.creativeDirection);
  if (!safety.safe) {
    return NextResponse.json({ error: safety.reason, status: "blocked_safety" }, { status: 400 });
  }
  const now = new Date().toISOString();
  const projectId = newId("proj"); // Guaranteed unique ID per independent generation
  const db = readDb();
  if (!actor.isOwner) {
    const quota = checkDailyQuota({ db, kind: "project", userId: actor.id });
    if (!quota.allowed) {
      return NextResponse.json({ error: quota.message, status: "limit_reached" }, { status: 429 });
    }
  }

  // Only reuse characters when user EXPLICITLY opts in AND selects a project they may access
  let reusedCharacters: ProjectCharacter[] | undefined;
  if (data.useExistingCharacters && data.sourceCharacterProjectId) {
    const srcProj = db.projects.find((p) => p.id === data.sourceCharacterProjectId);
    if (srcProj && canAccessProject(actor, srcProj) && srcProj.projectCharacters?.length) {
      reusedCharacters = srcProj.projectCharacters.map((c) => ({ ...c }));
    }
  }

  // Attach reference video metadata if uploaded
  const referenceVideo: ReferenceVideoInfo | null =
    body.referenceVideo && typeof body.referenceVideo === "object"
      ? {
          ...(body.referenceVideo as ReferenceVideoInfo),
          strength: data.referenceStrength,
          follow: data.referenceFollow || (body.referenceVideo as ReferenceVideoInfo).follow,
        }
      : null;

  // Generate a brand-new, project-specific Production Plan (LLM if configured, domain-aware dynamic local planner otherwise)
  const plan = await generateProductionPlan({
    projectId,
    mode: data.mode,
    input: data.input,
    animationMode: data.animationMode,
    threeDDirection: data.threeDDirection,
    creativeDirection: data.creativeDirection,
    visualStyle: data.visualStyle,
    language: data.language,
    aspectRatio: data.aspectRatio,
    targetDurationSec: data.targetDurationSec,
    quality: data.quality,
    requestedEngine: data.engine,
    reusedCharacters,
    referenceVideo,
  });

  const qcReport = runProductionQC({
    aspectRatio: data.aspectRatio,
    visualDirection: plan.visualDirection,
    projectCharacters: plan.characters,
    scenes: plan.scenes,
    animationMode: data.animationMode,
  });

  const hasFreeImage =
    Boolean(process.env.CLOUDFLARE_ACCOUNT_ID && process.env.CLOUDFLARE_API_TOKEN) ||
    process.env.DISABLE_FREE_POLLINATIONS !== "true";
  const hasImage = Boolean(process.env.IMAGE_API_KEY && process.env.IMAGE_MODEL) || hasFreeImage;
  const imageProvider =
    process.env.IMAGE_API_KEY && process.env.IMAGE_MODEL
      ? process.env.IMAGE_PROVIDER || "gemini"
      : process.env.CLOUDFLARE_ACCOUNT_ID && process.env.CLOUDFLARE_API_TOKEN
        ? "cloudflare-workers-ai"
        : "pollinations-free";
  const hasVideo = Boolean(process.env.VIDEO_API_KEY && process.env.VIDEO_MODEL);
  const hasTts = Boolean(process.env.TTS_API_KEY);
  const comfy = await checkComfyUI();
  const is2D = data.animationMode === "2d";

  const stage = (
    key: PipelineStage["key"],
    label: string,
    status: PipelineStage["status"],
    detail: string,
    provider?: string
  ): PipelineStage => ({ key, label, status, detail, provider, updatedAt: now });

  const pipelineStages: PipelineStage[] = [
    stage(
      "reading_script",
      "Script analysis & production plan",
      "completed",
      plan.source === "llm"
        ? "Analyzed with configured LLM into a unique structured JSON production plan."
        : plan.notice || "Built unique project-specific plan locally (domain-aware dynamic planner, ₹0).",
      plan.source === "llm" ? process.env.LLM_PROVIDER || "gemini" : "local-dynamic-planner"
    ),
    stage(
      "detecting_characters",
      "Character design plan",
      "completed",
      reusedCharacters?.length
        ? `Explicitly reused ${reusedCharacters.length} character(s) from selected project.`
        : plan.characters.filter((c) => c.archetype !== "narrator").length === 0
          ? "No on-screen characters inserted — pure visual/scientific scene plan."
          : `Designed ${plan.characters.filter((c) => c.archetype !== "narrator").length} fresh unique character(s) with per-project seeds (isolated from other projects).`,
      "production-planner"
    ),
    stage(
      "detecting_dialogues",
      "Dialogue & voice direction",
      "completed",
      `Assigned voices for ${plan.voiceSettings.length} speaker role(s).`,
      "production-planner"
    ),
    stage(
      "preparing_scenes",
      "Environments & cinematic shots",
      "completed",
      `Built ${plan.environments.length} custom environment(s) and ${plan.scenes.length} varied shots (${new Set(plan.scenes.map((s) => s.shotType)).size} distinct shot types).`,
      "production-planner"
    ),
    stage(
      "visual_assets",
      "Visual reference & image rendering",
      is2D ? "completed" : hasImage || comfy.reachable ? "pending" : "needs_configuration",
      is2D
        ? "2D Canvas assets ready locally on CPU (₹0)."
        : comfy.reachable
          ? "ComfyUI GPU reachable — ready for rendering."
          : hasImage
            ? imageProvider === "pollinations-free"
              ? "Free Pollinations.ai active (₹0, no card; small corner watermark, no ref-image lock). Click Generate Frame in Studio."
              : imageProvider === "cloudflare-workers-ai"
                ? "Free Cloudflare Workers AI (FLUX) active (₹0, no watermark). Click Generate Frame in Studio."
                : "Gemini image provider configured — click Generate Frame in Studio."
            : "Needs IMAGE_API_KEY + IMAGE_MODEL or CLOUDFLARE_ACCOUNT_ID + CLOUDFLARE_API_TOKEN.",
      is2D ? "2d-scripted-canvas" : comfy.reachable ? "comfyui" : imageProvider
    ),
    stage(
      "diagrams",
      "Educational visual cues",
      plan.scenes.some((s) => s.diagramInstructions?.length) ? "completed" : "skipped",
      plan.scenes.some((s) => s.diagramInstructions?.length)
        ? "Detected diagram/cross-section visual instructions."
        : "No explicit diagram overlays required.",
      "diagram-engine"
    ),
    stage(
      "animating",
      is2D ? "2D character animation" : "3D video generation",
      is2D ? "completed" : hasVideo || comfy.reachable ? "pending" : "needs_configuration",
      is2D
        ? "Live 2D rigged animation ready (blinking, talking mouths, gestures, ₹0 CPU)."
        : hasVideo || comfy.reachable
          ? "Video provider configured — submit shots from Animation Studio."
          : "True skeletal 3D clips need VIDEO_API_KEY or a GPU. Free ₹0 alternative: generate free frames + Edge TTS voices, then Export MP4 with smooth camera motion & subtitles.",
      is2D ? "2d-rigged-canvas" : comfy.reachable ? "comfyui" : process.env.VIDEO_PROVIDER || "replicate"
    ),
    stage(
      "speech",
      "Narration & character voices",
      "pending",
      hasTts
        ? "Google Cloud TTS configured — generate MP3 voices inside Studio."
        : "Free Edge TTS active (₹0, no card): generates downloadable English + Telugu MP3 voices mixed into exported MP4s.",
      hasTts ? process.env.TTS_PROVIDER || "google" : "edge-tts-free"
    ),
    stage(
      "subtitles",
      "Subtitle sync",
      "completed",
      `Prepared "${data.subtitleStyle}" subtitles for ${data.aspectRatio}.`,
      "ffmpeg-libass"
    ),
    stage(
      "rendering",
      "Video assembly & FFmpeg export",
      "pending",
      "Open Animation Studio to inspect shots, upload/generate clips, and export MP4.",
      "local-ffmpeg"
    ),
  ];

  const project: Project = {
    id: projectId,
    title: plan.title,
    description: data.input.slice(0, 600),
    language: data.language,
    aspectRatio: data.aspectRatio,
    visualStyle: plan.resolvedStyle,
    creationMode: data.mode,
    animationMode: data.animationMode,
    threeDDirection: data.threeDDirection,
    creativeDirection: data.creativeDirection || "",
    visualDirection: plan.visualDirection,
    environments: plan.environments,
    useExistingCharacters: Boolean(reusedCharacters?.length),
    sourceCharacterProjectId: reusedCharacters?.length ? data.sourceCharacterProjectId : undefined,
    productionPlanSource: plan.source,
    qcReport,
    engine: plan.resolvedEngine,
    quality: data.quality,
    captionStyle: data.subtitleStyle,
    status: "scripted",
    characterIds: [],
    projectCharacters: plan.characters,
    referenceVideo,
    pipelineStages,
    script: {
      title: plan.title,
      audience: data.animationMode === "realistic_explainer" ? "Educational Documentary" : "General / YouTube",
      durationSec: Math.round(plan.scenes.reduce((a, s) => a + s.durationSec, 0)),
      genre: plan.visualDirection.domain.replace(/_/g, " "),
      moral: plan.moral,
      summary: plan.summary,
      rawText: plan.rawScript,
      updatedAt: now,
    },
    scenes: plan.scenes,
    voiceSettings: plan.voiceSettings,
    ...(actor.id
      ? {
          ownerUserId: actor.id,
          ownerEmail: actor.email || undefined,
          ownerName: actor.name,
        }
      : {}),
    createdAt: now,
    updatedAt: now,
  };

  db.projects.unshift(project);
  writeDb(db);

  return NextResponse.json(
    {
      project,
      pipelineStages,
      qcReport,
      engineUsed: plan.resolvedEngine,
      styleResolved: plan.resolvedStyle,
      planSource: plan.source,
      notice: plan.notice,
      comfyui: comfy,
    },
    { status: 201 }
  );
}
