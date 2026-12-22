export interface ProviderStatus {
  capability: "llm" | "image" | "video" | "tts" | "lipsync" | "supabase" | "ffmpeg";
  label: string;
  provider: string;
  configured: boolean;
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
      capability: "llm",
      label: "Story & Script AI",
      provider: process.env.LLM_PROVIDER || "gemini",
      configured: Boolean(process.env.LLM_API_KEY && process.env.LLM_MODEL),
      model: process.env.LLM_MODEL || undefined,
      envVars: ["LLM_API_KEY", "LLM_MODEL"],
      costNote: "Gemini free tier available (prompts used for improvement on free tier; check AI Studio limits).",
      freeOption: "Smart Script Splitter (₹0 local mode parses any pasted English/Telugu script into scenes).",
    },
    {
      capability: "image",
      label: "AI Image Generator",
      provider: process.env.IMAGE_PROVIDER || "gemini",
      configured: Boolean(process.env.IMAGE_API_KEY && process.env.IMAGE_MODEL),
      model: process.env.IMAGE_MODEL || undefined,
      envVars: ["IMAGE_API_KEY", "IMAGE_MODEL"],
      costNote: process.env.IMAGE_COST_USD
        ? `Configured estimate: $${process.env.IMAGE_COST_USD} / image`
        : "No ongoing free API tier; set IMAGE_COST_USD in .env.local to track estimates.",
      freeOption: "Manual reference/scene upload or 6 built-in Demo Starter 35mm backdrops.",
    },
    {
      capability: "video",
      label: "AI Video Generator",
      provider: process.env.VIDEO_PROVIDER || "replicate",
      configured: Boolean(process.env.VIDEO_API_KEY && process.env.VIDEO_MODEL),
      model: process.env.VIDEO_MODEL || undefined,
      envVars: ["VIDEO_API_KEY", "VIDEO_MODEL"],
      costNote: process.env.VIDEO_COST_PER_SEC
        ? `Configured estimate: $${process.env.VIDEO_COST_PER_SEC} / sec (3 min ≈ $${(Number(process.env.VIDEO_COST_PER_SEC) * 180).toFixed(2)})`
        : "Typically $0.03–$0.40/sec depending on model (Veo, Seedance, etc.). Verify provider pricing.",
      freeOption: "Import MP4/WebM clips manually, or export animated Ken Burns scenes via FFmpeg.",
    },
    {
      capability: "tts",
      label: "AI Voice Studio (TTS)",
      provider: process.env.TTS_PROVIDER || "google",
      configured: Boolean(process.env.TTS_API_KEY),
      model: process.env.TTS_MODEL || "Chirp3-HD",
      envVars: ["TTS_API_KEY"],
      costNote: "Google Cloud TTS supports English + Telugu (te-IN); billing card required even for free quotas.",
      freeOption: "Live browser SpeechSynthesis preview (English/Telugu voices available on your device).",
    },
    {
      capability: "lipsync",
      label: "AI Lip-Sync",
      provider: process.env.LIPSYNC_PROVIDER || "replicate",
      configured: Boolean(process.env.LIPSYNC_API_KEY && process.env.LIPSYNC_MODEL),
      model: process.env.LIPSYNC_MODEL || undefined,
      envVars: ["LIPSYNC_API_KEY", "LIPSYNC_MODEL"],
      costNote: process.env.LIPSYNC_COST_PER_SEC
        ? `Configured estimate: $${process.env.LIPSYNC_COST_PER_SEC} / sec`
        : "Most lip-sync APIs target human faces; test one short cartoon/animal clip before scaling.",
      freeOption: "Use dialogue-synced exports in FFmpeg until a lip-sync provider is configured.",
    },
    {
      capability: "supabase",
      label: "Supabase Cloud DB & Auth",
      provider: "supabase",
      configured: supabaseOk,
      envVars: ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY"],
      costNote: "Supabase free tier covers auth, Postgres RLS, and private storage.",
      freeOption: "Active now: zero-setup local JSON database (data/store.json) + local disk storage.",
    },
    {
      capability: "ffmpeg",
      label: "FFmpeg Video Export",
      provider: "local-ffmpeg",
      configured: true,
      model: process.env.FFMPEG_PATH || "ffmpeg",
      envVars: ["FFMPEG_PATH"],
      costNote: "100% free local MP4 encoding (H.264 + AAC, 720p/1080p, 16:9/9:16).",
      freeOption: "Runs directly on this server or inside the included Dockerfile.",
    },
  ];
}
