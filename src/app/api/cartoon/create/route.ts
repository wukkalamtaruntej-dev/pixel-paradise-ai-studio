import { NextResponse } from "next/server";
import { checkComfyUI } from "@/lib/providers/comfyui";
import { createAnimationProjectSchema } from "@/lib/schemas";
import { parseScriptLocally } from "@/lib/scriptParser";
import { newId, readDb, writeDb } from "@/lib/store";
import type { PipelineStage, Project, ReferenceVideoInfo } from "@/types/studio";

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
  const stage = (
    key: PipelineStage["key"],
    label: string,
    status: PipelineStage["status"],
    detail: string,
    provider?: string
  ): PipelineStage => ({ key, label, status, detail, provider, updatedAt: now });

  // Always parse cleanly with our deterministic Direct Script Parser first (preserves original dialogue!)
  const scriptResult = parseScriptLocally({
    mode: data.mode,
    input: data.input,
    requestedStyle: data.visualStyle,
    customStyleNote: data.customStyleNote,
    language: data.language,
    targetDurationSec: data.targetDurationSec,
    quality: data.quality,
    requestedEngine: data.engine,
  });

  // Check real configured external providers honestly (NO simulated progress or fake AI outputs)
  const hasLlm = Boolean(process.env.LLM_API_KEY && process.env.LLM_MODEL);
  const hasImage = Boolean(process.env.IMAGE_API_KEY && process.env.IMAGE_MODEL);
  const hasVideo = Boolean(process.env.VIDEO_API_KEY && process.env.VIDEO_MODEL);
  const hasTts = Boolean(process.env.TTS_API_KEY);
  const hasLipsync = Boolean(process.env.LIPSYNC_API_KEY && process.env.LIPSYNC_MODEL);
  const comfy = await checkComfyUI();

  const diagramCount = scriptResult.scenes.reduce((acc, s) => acc + (s.diagramInstructions?.length || 0), 0);
  const dialogueCount = scriptResult.scenes.reduce((acc, s) => acc + s.dialogues.length, 0);
  const uses2D = scriptResult.resolvedEngine === "2d_scripted" || scriptResult.resolvedEngine === "hybrid";

  const pipelineStages: PipelineStage[] = [
    stage(
      "reading_script",
      "Reading script",
      "completed",
      data.mode === "script"
        ? "Parsed directly with original dialogue preserved (local parser, ₹0)."
        : hasLlm
          ? "Ready for story expansion via configured LLM."
          : "Structured locally into scenes (add LLM_API_KEY for full AI story rewriting).",
      hasLlm ? process.env.LLM_PROVIDER || "gemini" : "local-parser"
    ),
    stage(
      "detecting_characters",
      "Detecting characters",
      "completed",
      `Auto-detected ${scriptResult.characters.length} character(s) inside this project — no separate character creator needed.`,
      "local-parser"
    ),
    stage(
      "detecting_dialogues",
      "Detecting dialogues",
      "completed",
      `Mapped ${dialogueCount} dialogue/narration line(s) and auto-assigned matching voices.`,
      "local-parser"
    ),
    stage(
      "preparing_scenes",
      "Preparing scenes",
      "completed",
      `Built ${scriptResult.scenes.length} scene storyboard cards with auto-estimated durations and internal prompts.`,
      "prompt-engine"
    ),
    stage(
      "visual_assets",
      "Creating visual assets",
      uses2D ? "completed" : hasImage || comfy.reachable ? "pending" : "needs_configuration",
      uses2D
        ? "2D layered SVG/Canvas character & scene assets ready locally on CPU (₹0)."
        : hasImage || comfy.reachable
          ? "External image provider configured — trigger per-scene generation inside Studio."
          : "Needs IMAGE_API_KEY/IMAGE_MODEL or reachable COMFYUI_BASE_URL (GPU) for custom AI imagery.",
      uses2D ? "2d-scripted-canvas" : comfy.reachable ? "comfyui" : process.env.IMAGE_PROVIDER || "gemini"
    ),
    stage(
      "diagrams",
      "Creating diagrams",
      diagramCount > 0 ? "completed" : "skipped",
      diagramCount > 0
        ? `Generated ${diagramCount} illustrative 2D educational diagram instruction(s) (arrows, cutaways, labels).`
        : "No educational diagram cues detected in this script.",
      "diagram-engine"
    ),
    stage(
      "animating",
      "Animating characters",
      uses2D ? "completed" : hasVideo || comfy.reachable ? "pending" : "needs_configuration",
      uses2D
        ? "Live 2D rigged animation active (blinking eyes, talking mouths, waving/pointing hands, breathing, ₹0)."
        : "Needs VIDEO_API_KEY/VIDEO_MODEL or ComfyUI GPU endpoint for generative video clips (Render free tier has no GPU).",
      uses2D ? "2d-rigged-canvas" : comfy.reachable ? "comfyui" : process.env.VIDEO_PROVIDER || "replicate"
    ),
    stage(
      "speech",
      "Generating speech",
      hasTts ? "pending" : "needs_configuration",
      hasTts
        ? "Server TTS configured — generate MP3 tracks in Voice & Audio."
        : "Browser voice preview active (₹0). Add TTS_API_KEY for downloadable server MP3 voices (English & Telugu).",
      hasTts ? process.env.TTS_PROVIDER || "google" : "browser-speech"
    ),
    stage(
      "subtitles",
      "Synchronizing subtitles",
      "completed",
      `Auto-timed "${data.subtitleStyle}" subtitles inside safe margins for ${data.aspectRatio}.`,
      "ffmpeg-libass"
    ),
    stage(
      "rendering",
      "Rendering scenes",
      "pending",
      "Click Export MP4 inside Animation Studio to render real H.264 + AAC scenes via FFmpeg (₹0 CPU).",
      "local-ffmpeg"
    ),
    stage(
      "combining",
      "Combining video",
      "pending",
      "Will join rendered scenes, transitions, audio & subtitles into one MP4.",
      "local-ffmpeg"
    ),
    stage(
      "export",
      "Preparing export",
      "pending",
      `Ready for ${data.aspectRatio} (${data.quality === "cinema" || data.quality === "hd" ? "720p/1080p" : "720p"}) MP4 download.`,
      "local-ffmpeg"
    ),
  ];

  // Attach reference video metadata if provided from client
  const referenceVideo: ReferenceVideoInfo | null =
    body.referenceVideo && typeof body.referenceVideo === "object"
      ? {
          ...(body.referenceVideo as ReferenceVideoInfo),
          strength: data.referenceStrength,
          follow: data.referenceFollow || (body.referenceVideo as ReferenceVideoInfo).follow,
        }
      : null;

  const project: Project = {
    id: newId("proj"),
    title: scriptResult.title,
    description: data.input.slice(0, 600),
    language: data.language,
    aspectRatio: data.aspectRatio,
    visualStyle: scriptResult.resolvedStyle,
    creationMode: data.mode,
    engine: scriptResult.resolvedEngine,
    quality: data.quality,
    captionStyle: data.subtitleStyle,
    status: "scripted",
    characterIds: [],
    projectCharacters: scriptResult.characters,
    referenceVideo,
    pipelineStages,
    script: {
      title: scriptResult.title,
      audience: data.mode === "script" ? "Educational / Shorts" : "General / YouTube",
      durationSec: Math.round(scriptResult.scenes.reduce((a, s) => a + s.durationSec, 0)),
      genre: scriptResult.resolvedStyle.replace(/_/g, " "),
      moral: scriptResult.moral,
      summary: scriptResult.summary,
      rawText: scriptResult.rawScript,
      updatedAt: now,
    },
    scenes: scriptResult.scenes,
    voiceSettings: scriptResult.voiceSettings,
    createdAt: now,
    updatedAt: now,
  };

  const db = readDb();
  db.projects.unshift(project);
  writeDb(db);

  return NextResponse.json({
    project,
    pipelineStages,
    engineUsed: scriptResult.resolvedEngine,
    styleResolved: scriptResult.resolvedStyle,
    comfyui: comfy,
  }, { status: 201 });
}
