import { NextResponse } from "next/server";
import { generateProductionPlan, runProductionQC } from "@/lib/productionPlanner";
import { checkComfyUI } from "@/lib/providers/comfyui";
import { createAnimationProjectSchema } from "@/lib/schemas";
import { newId, readDb, writeDb } from "@/lib/store";
import type { PipelineStage, Project, ProjectCharacter, ReferenceVideoInfo } from "@/types/studio";

export async function POST(req: Request) {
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
  const now = new Date().toISOString();
  const projectId = newId("proj"); // Guaranteed unique ID per independent generation
  const db = readDb();

  // Only reuse characters when user EXPLICITLY opts in AND selects a source project
  let reusedCharacters: ProjectCharacter[] | undefined;
  if (data.useExistingCharacters && data.sourceCharacterProjectId) {
    const srcProj = db.projects.find((p) => p.id === data.sourceCharacterProjectId);
    if (srcProj?.projectCharacters?.length) {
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

  const hasImage = Boolean(process.env.IMAGE_API_KEY && process.env.IMAGE_MODEL);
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
        : hasImage || comfy.reachable
          ? "Provider configured — click Generate Image on any scene in Studio to render real 3D frames using these prompts."
          : "Needs IMAGE_API_KEY + IMAGE_MODEL or reachable COMFYUI_BASE_URL (GPU) to render real 3D frames.",
      is2D ? "2d-scripted-canvas" : comfy.reachable ? "comfyui" : process.env.IMAGE_PROVIDER || "gemini"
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
          ? "Video provider configured — submit shots from Animation Studio. Note: cross-shot identity requires provider image conditioning."
          : "True 3D animation requires VIDEO_API_KEY + VIDEO_MODEL or your own ComfyUI GPU endpoint (Render free tier has no GPU).",
      is2D ? "2d-rigged-canvas" : comfy.reachable ? "comfyui" : process.env.VIDEO_PROVIDER || "replicate"
    ),
    stage(
      "speech",
      "Narration & character voices",
      hasTts ? "pending" : "needs_configuration",
      hasTts
        ? "TTS configured — generate server MP3 voices inside Voice & Audio."
        : "Live browser SpeechSynthesis preview works free (₹0). Add TTS_API_KEY for downloadable MP3 voices.",
      hasTts ? process.env.TTS_PROVIDER || "google" : "browser-speech"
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
