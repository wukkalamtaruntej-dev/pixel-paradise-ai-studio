import { getEffectiveComfyConfig } from "@/lib/providers/comfyui";

export interface ProviderStatus {
  capability: "llm" | "image" | "video" | "comfyui" | "tts" | "lipsync" | "supabase" | "ffmpeg";
  label: string;
  provider: string;
  configured: boolean;
  requiresGpu?: boolean;
  model?: string;
  envVars: string[];
  costNote: string;
  freeOption: string;
}

export function getProviderStatuses(): ProviderStatus[] {
  const supabaseOk = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
  const comfy = getEffectiveComfyConfig();
  return [
    {
      capability: "ffmpeg",
      label: "FFmpeg / FFprobe Video & Reference Engine",
      provider: "local-ffmpeg",
      configured: true,
      model: process.env.FFMPEG_PATH || "ffmpeg",
      envVars: ["FFMPEG_PATH", "FFPROBE_PATH"],
      costNote: "₹0 — CPU-compatible local MP4 encoding (16:9, 9:16, 1:1), subtitles & reference frame extraction.",
      freeOption: "Active now! Powers real MP4 exports and reference video metadata/keyframe extraction.",
    },
    {
      capability: "llm",
      label: "Story AI & Reference Vision (Gemini)",
      provider: process.env.LLM_PROVIDER || "gemini",
      configured: Boolean(process.env.LLM_API_KEY && process.env.LLM_MODEL),
      model: process.env.LLM_MODEL || undefined,
      envVars: ["LLM_API_KEY", "LLM_MODEL"],
      costNote: "Gemini offers a limited free tier (check AI Studio limits; prompts may improve Google products on free tier).",
      freeOption: "Built-in Local Direct Script Parser (₹0, no key needed) extracts characters, dialogues & diagrams locally.",
    },
    {
      capability: "comfyui",
      label: "Free Colab GPU Worker (ComfyUI + Wan 2.2 5B)",
      provider: comfy.source === "app_settings" ? "colab-trycloudflare" : "comfyui",
      configured: Boolean(comfy.baseUrl),
      requiresGpu: true,
      model: comfy.baseUrl ? "wan2.2_ti2v_5B_fp16" : undefined,
      envVars: ["COMFYUI_BASE_URL"],
      costNote: comfy.baseUrl
        ? `₹0 — Connected (${comfy.source === "app_settings" ? "saved in app" : "env var"}). Renders 3D videos straight into your scenes!`
        : "Paste your Colab trycloudflare.com link in the Free Colab GPU box above — no Render redeploy needed.",
      freeOption: "100% free on Google Colab T4 GPU (₹0, no card). Remember to reconnect when a Colab session restarts.",
    },
    {
      capability: "image",
      label: "AI Image Generator",
      provider:
        process.env.IMAGE_API_KEY && process.env.IMAGE_MODEL
          ? process.env.IMAGE_PROVIDER || "gemini"
          : process.env.CLOUDFLARE_ACCOUNT_ID && process.env.CLOUDFLARE_API_TOKEN
            ? "cloudflare-workers-ai"
            : "pollinations-free",
      configured:
        Boolean(process.env.IMAGE_API_KEY && process.env.IMAGE_MODEL) ||
        Boolean(process.env.CLOUDFLARE_ACCOUNT_ID && process.env.CLOUDFLARE_API_TOKEN) ||
        process.env.DISABLE_FREE_POLLINATIONS !== "true",
      requiresGpu: false,
      model:
        process.env.IMAGE_API_KEY && process.env.IMAGE_MODEL
          ? process.env.IMAGE_MODEL
          : process.env.CLOUDFLARE_ACCOUNT_ID && process.env.CLOUDFLARE_API_TOKEN
            ? process.env.CLOUDFLARE_IMAGE_MODEL || "@cf/black-forest-labs/flux-1-schnell"
            : "sana-free",
      envVars: ["CLOUDFLARE_ACCOUNT_ID", "CLOUDFLARE_API_TOKEN", "IMAGE_API_KEY", "IMAGE_MODEL"],
      costNote:
        process.env.IMAGE_API_KEY && process.env.IMAGE_MODEL
          ? process.env.IMAGE_COST_USD
            ? `Configured estimate: $${process.env.IMAGE_COST_USD} / image`
            : "Using paid/quota Gemini image model with reference-image support."
          : process.env.CLOUDFLARE_ACCOUNT_ID && process.env.CLOUDFLARE_API_TOKEN
            ? "₹0 — Cloudflare Workers AI free tier (10,000 neurons/day, no card, no watermark)."
            : "₹0 — Free Pollinations.ai active now (no card; small watermark, no reference-image lock).",
      freeOption: "Active now! Add CLOUDFLARE_ACCOUNT_ID + CLOUDFLARE_API_TOKEN for free watermark-free FLUX images.",
    },
    {
      capability: "video",
      label: "AI Video Generator (External API)",
      provider: process.env.VIDEO_PROVIDER || "replicate",
      configured: Boolean(process.env.VIDEO_API_KEY && process.env.VIDEO_MODEL),
      requiresGpu: true,
      model: process.env.VIDEO_MODEL || undefined,
      envVars: ["VIDEO_API_KEY", "VIDEO_MODEL"],
      costNote: process.env.VIDEO_COST_PER_SEC
        ? `Configured estimate: $${process.env.VIDEO_COST_PER_SEC} / sec (1 min ≈ $${(Number(process.env.VIDEO_COST_PER_SEC) * 60).toFixed(2)})`
        : "True skeletal AI video needs a paid API (Replicate) or your own GPU PC.",
      freeOption: "₹0 alternative active now: generate free scene images + free Edge TTS voices, then Export MP4 with smooth camera motion & subtitles!",
    },
    {
      capability: "tts",
      label: "AI Voice Studio (TTS)",
      provider: process.env.TTS_API_KEY ? process.env.TTS_PROVIDER || "google" : "edge-tts-free",
      configured: true,
      model: process.env.TTS_API_KEY ? process.env.TTS_MODEL || "Chirp3-HD" : "Edge Neural (EN + TE)",
      envVars: ["TTS_API_KEY"],
      costNote: process.env.TTS_API_KEY
        ? "Using Google Cloud TTS (supports English + Telugu te-IN)."
        : "₹0 — Free Edge TTS active now (downloadable English + Telugu MP3s, no card required).",
      freeOption: "Active now! Powers real MP3 voiceovers mixed directly into exported MP4 videos.",
    },
    {
      capability: "lipsync",
      label: "AI Lip-Sync (External Video API)",
      provider: process.env.LIPSYNC_PROVIDER || "replicate",
      configured: Boolean(process.env.LIPSYNC_API_KEY && process.env.LIPSYNC_MODEL),
      requiresGpu: true,
      model: process.env.LIPSYNC_MODEL || undefined,
      envVars: ["LIPSYNC_API_KEY", "LIPSYNC_MODEL"],
      costNote: process.env.LIPSYNC_COST_PER_SEC
        ? `Configured estimate: $${process.env.LIPSYNC_COST_PER_SEC} / sec`
        : "Most external lip-sync models target human faces; test one short clip before scaling.",
      freeOption: "2D Scripted characters animate talking mouths automatically synced to speech timing (₹0).",
    },
    {
      capability: "supabase",
      label: "Supabase Auth & Restart-Safe Cloud Storage",
      provider: "supabase",
      configured: supabaseOk,
      model: process.env.SUPABASE_SERVICE_ROLE_KEY ? "Auth + Cloud Backup Active" : supabaseOk ? "Auth Only (Local Disk)" : undefined,
      envVars: ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY", "SUPABASE_SERVICE_ROLE_KEY"],
      costNote: process.env.SUPABASE_SERVICE_ROLE_KEY
        ? "₹0 — Projects, Colab link, images, voices & MP4s are backed up to Supabase and survive Render restarts!"
        : supabaseOk
          ? "Auth is active, but projects still save to temporary Render disk. Run migration 004 + add SUPABASE_SERVICE_ROLE_KEY in Render to keep everything permanently."
          : "Supabase free tier covers auth, Postgres RLS, and private storage.",
      freeOption: "Active now: zero-setup local JSON store (data/store.json) + local disk storage (ephemeral on Render free).",
    },
  ];
}
