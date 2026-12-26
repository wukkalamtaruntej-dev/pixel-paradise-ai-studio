import type { AspectRatio } from "@/types/studio";
import { NeedsConfigurationError } from "./llm";

export interface VideoJobSubmission {
  provider: string;
  providerJobId: string;
  status: "queued" | "processing" | "completed" | "failed";
  estimatedCostUsd: number;
}

export interface VideoJobPollResult {
  status: "queued" | "processing" | "completed" | "failed";
  outputUrl?: string;
  errorMessage?: string;
}

function parseInputMap(): Record<string, string> {
  try {
    const raw = process.env.VIDEO_INPUT_MAP;
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore invalid custom map
  }
  return {
    prompt: "prompt",
    image: "image",
    duration: "duration",
    aspect_ratio: "aspect_ratio",
  };
}

export async function submitVideoJob(params: {
  prompt: string;
  imageDataUrl?: string;
  durationSec: number;
  aspectRatio: AspectRatio;
}): Promise<VideoJobSubmission> {
  const apiKey = process.env.VIDEO_API_KEY;
  const model = process.env.VIDEO_MODEL;
  if (!apiKey || !model) {
    throw new NeedsConfigurationError(
      "AI Video Generator",
      ["VIDEO_API_KEY", "VIDEO_MODEL"],
      "AI video generation needs configuration. Set VIDEO_API_KEY and VIDEO_MODEL (e.g. wan-video/wan-2.6-i2v) in Render → Environment, or import MP4/WebM clips manually (₹0)."
    );
  }

  const map = parseInputMap();
  const input: Record<string, unknown> = {
    [map.prompt || "prompt"]: params.prompt,
    [map.duration || "duration"]: params.durationSec,
    [map.aspect_ratio || "aspect_ratio"]: params.aspectRatio,
  };
  if (params.imageDataUrl) {
    input[map.image || "image"] = params.imageDataUrl;
  }

  const res = await fetch(`https://api.replicate.com/v1/models/${model}/predictions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ input }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Video provider returned HTTP ${res.status}: ${errText.slice(0, 240)}`);
  }
  const data = await res.json();
  const rate = Number(process.env.VIDEO_COST_PER_SEC || 0);
  return {
    provider: process.env.VIDEO_PROVIDER || "replicate",
    providerJobId: data.id,
    status: "queued",
    estimatedCostUsd: Number((rate * params.durationSec).toFixed(4)),
  };
}

export async function pollVideoJob(providerJobId: string): Promise<VideoJobPollResult> {
  const apiKey = process.env.VIDEO_API_KEY;
  if (!apiKey) {
    throw new NeedsConfigurationError("AI Video Generator", ["VIDEO_API_KEY"]);
  }
  const res = await fetch(`https://api.replicate.com/v1/predictions/${encodeURIComponent(providerJobId)}`, {
    headers: { Authorization: `Bearer ${apiKey}` },
  });
  if (!res.ok) {
    return { status: "failed", errorMessage: `Poll failed with HTTP ${res.status}` };
  }
  const data = await res.json();
  if (data.status === "succeeded") {
    const out = Array.isArray(data.output) ? data.output[0] : data.output;
    return { status: "completed", outputUrl: typeof out === "string" ? out : undefined };
  }
  if (data.status === "failed" || data.status === "canceled") {
    return { status: "failed", errorMessage: data.error || "Provider job failed." };
  }
  return { status: data.status === "processing" ? "processing" : "queued" };
}
