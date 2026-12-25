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
      label: "Self-Hosted ComfyUI Endpoint (GPU)",
      provider: "comfyui",
      configured: Boolean(process.env.COMFYUI_BASE_URL),
      requiresGpu: true,
      model: process.env.COMFYUI_IMAGE_WORKFLOW_ID || process.env.COMFYUI_VIDEO_WORKFLOW_ID || undefined,
      envVars: ["COMFYUI_BASE_URL", "COMFYUI_IMAGE_WORKFLOW_ID", "COMFYUI_VIDEO_WORKFLOW_ID"],
      costNote: "Requires your own local/cloud GPU. Render free hosting does NOT provide a GPU.",
      freeOption: "Use the CPU-friendly 2D Scripted Animation Engine for talking characters & educational diagrams (₹0).",
    },
    {
      capability: "image",
      label: "AI Image Generator (External API)",
      provider: process.env.IMAGE_PROVIDER || "gemini",
      configured: Boolean(process.env.IMAGE_API_KEY && process.env.IMAGE_MODEL),
      requiresGpu: true,
      model: process.env.IMAGE_MODEL || undefined,
      envVars: ["IMAGE_API_KEY", "IMAGE_MODEL"],
      costNote: process.env.IMAGE_COST_USD
        ? `Configured estimate: $${process.env.IMAGE_COST_USD} / image`
        : "Usually paid/credit-based. Set IMAGE_COST_USD in .env.local to track estimates.",
      freeOption: "Built-in 2D Illustrated Canvas Engine, 6 demo backdrops, or manual image uploads (₹0).",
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
        : "Typically $0.03–$0.40/sec on external APIs. Verify provider pricing before running.",
      freeOption: "Use the 2D Scripted Animation Engine or upload your own MP4/MOV/WebM clips (₹0).",
    },
    {
      capability: "tts",
      label: "AI Voice Studio (TTS)",
      provider: process.env.TTS_PROVIDER || "google",
      configured: Boolean(process.env.TTS_API_KEY),
      model: process.env.TTS_MODEL || "Chirp3-HD",
      envVars: ["TTS_API_KEY"],
      costNote: "Google Cloud TTS supports English + Telugu (te-IN); billing card required even for free quotas.",
      freeOption: "Live browser SpeechSynthesis preview (English/Telugu voices available on your device, ₹0).",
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
      label: "Supabase Cloud DB & Auth",
      provider: "supabase",
      configured: supabaseOk,
      envVars: ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY"],
      costNote: "Supabase free tier covers auth, Postgres RLS, and private storage.",
      freeOption: "Active now: zero-setup local JSON store (data/store.json) + local disk storage (ephemeral on Render free).",
    },
  ];
}
