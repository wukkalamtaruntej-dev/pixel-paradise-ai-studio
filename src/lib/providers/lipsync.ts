import { NeedsConfigurationError } from "./llm";
import type { VideoJobPollResult } from "./video";

export interface LipSyncJobSubmission {
  provider: string;
  providerJobId: string;
  estimatedCostUsd: number;
}

export async function submitLipSyncJob(params: {
  videoDataUrl: string;
  audioDataUrl: string;
  durationSec: number;
}): Promise<LipSyncJobSubmission> {
  const apiKey = process.env.LIPSYNC_API_KEY;
  const model = process.env.LIPSYNC_MODEL;
  if (!apiKey || !model) {
    throw new NeedsConfigurationError(
      "AI Lip-Sync",
      ["LIPSYNC_API_KEY", "LIPSYNC_MODEL"],
      "Lip-sync needs configuration. Set LIPSYNC_API_KEY and LIPSYNC_MODEL (e.g. sync/lipsync-2) in Render → Environment. Note: many lip-sync models target human faces; test one short cartoon clip first."
    );
  }

  let map: Record<string, string> = { video: "video", audio: "audio" };
  try {
    if (process.env.LIPSYNC_INPUT_MAP) map = JSON.parse(process.env.LIPSYNC_INPUT_MAP);
  } catch {
    // use defaults
  }

  const res = await fetch(`https://api.replicate.com/v1/models/${model}/predictions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      input: {
        [map.video || "video"]: params.videoDataUrl,
        [map.audio || "audio"]: params.audioDataUrl,
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Lip-sync provider returned HTTP ${res.status}: ${errText.slice(0, 240)}`);
  }
  const data = await res.json();
  const rate = Number(process.env.LIPSYNC_COST_PER_SEC || 0);
  return {
    provider: process.env.LIPSYNC_PROVIDER || "replicate",
    providerJobId: data.id,
    estimatedCostUsd: Number((rate * params.durationSec).toFixed(4)),
  };
}

export async function pollLipSyncJob(providerJobId: string): Promise<VideoJobPollResult> {
  const apiKey = process.env.LIPSYNC_API_KEY;
  if (!apiKey) {
    throw new NeedsConfigurationError("AI Lip-Sync", ["LIPSYNC_API_KEY"]);
  }
  const res = await fetch(
    `https://api.replicate.com/v1/predictions/${encodeURIComponent(providerJobId)}`,
    { headers: { Authorization: `Bearer ${apiKey}` } }
  );
  if (!res.ok) {
    return { status: "failed", errorMessage: `Lip-sync poll failed with HTTP ${res.status}` };
  }
  const data = await res.json();
  if (data.status === "succeeded") {
    const out = Array.isArray(data.output) ? data.output[0] : data.output;
    return { status: "completed", outputUrl: typeof out === "string" ? out : undefined };
  }
  if (data.status === "failed" || data.status === "canceled") {
    return { status: "failed", errorMessage: data.error || "Lip-sync job failed." };
  }
  return { status: data.status === "processing" ? "processing" : "queued" };
}
