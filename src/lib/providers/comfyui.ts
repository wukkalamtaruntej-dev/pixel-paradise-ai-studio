import type { AspectRatio } from "@/types/studio";
import { readDb } from "@/lib/store";
import { NeedsConfigurationError } from "./llm";
import type { VideoJobPollResult, VideoJobSubmission } from "./video";

export interface ComfyHealthStatus {
  configured: boolean;
  reachable: boolean;
  baseUrl?: string;
  source?: "app_settings" | "env";
  gpuName?: string;
  vramGb?: number;
  note: string;
}

/**
 * Validates and normalizes a ComfyUI base URL (http/https only, no trailing slash).
 */
export function normalizeComfyUrl(raw: string | undefined | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim().replace(/\/+$/, "");
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
    if (!parsed.hostname) return null;
    // Strip any path suffix if user accidentally pasted a sub-page URL? Keep pathname only if non-root.
    return `${parsed.origin}${parsed.pathname === "/" ? "" : parsed.pathname.replace(/\/+$/, "")}`;
  } catch {
    return null;
  }
}

/**
 * Resolves the active ComfyUI GPU endpoint:
 * 1. Owner-saved URL in app store (so Colab trycloudflare.com URLs can be updated without redeploys).
 * 2. Fallback to COMFYUI_BASE_URL environment variable.
 */
export function getEffectiveComfyConfig(): { baseUrl: string | null; source?: "app_settings" | "env" } {
  try {
    const db = readDb();
    const saved = normalizeComfyUrl(db.workerConfig?.comfyuiUrl);
    if (saved) return { baseUrl: saved, source: "app_settings" };
  } catch {
    // ignore store read issues
  }
  const envUrl = normalizeComfyUrl(process.env.COMFYUI_BASE_URL);
  if (envUrl) return { baseUrl: envUrl, source: "env" };
  return { baseUrl: null };
}

/**
 * Self-hosted / Google Colab ComfyUI endpoint adapter (optional free GPU backend).
 * NOTE: Render free hosting does NOT provide a GPU. Connect your Google Colab
 * trycloudflare.com link (or local GPU PC) to run Wan 2.2 TI2V-5B directly inside Studio.
 */
export async function checkComfyUI(overrideUrl?: string): Promise<ComfyHealthStatus> {
  const cfg = overrideUrl
    ? { baseUrl: normalizeComfyUrl(overrideUrl), source: "app_settings" as const }
    : getEffectiveComfyConfig();
  const baseUrl = cfg.baseUrl;

  if (!baseUrl) {
    return {
      configured: false,
      reachable: false,
      note: "No free GPU worker connected yet. Paste your Colab trycloudflare.com link in Settings → Free Colab GPU (or set COMFYUI_BASE_URL).",
    };
  }
  try {
    const res = await fetch(`${baseUrl}/system_stats`, {
      signal: AbortSignal.timeout(6000),
      cache: "no-store",
    });
    if (!res.ok) {
      return {
        configured: true,
        reachable: false,
        baseUrl,
        source: cfg.source,
        note: `Colab GPU responded with HTTP ${res.status}. Make sure Step 5 is still running in Colab.`,
      };
    }
    const stats = await res.json().catch(() => ({}));
    const dev = Array.isArray(stats?.devices) ? stats.devices[0] : undefined;
    const gpuName = typeof dev?.name === "string" ? dev.name : undefined;
    const vramGb =
      typeof dev?.vram_total === "number"
        ? Number((dev.vram_total / (1024 ** 3)).toFixed(1))
        : undefined;
    return {
      configured: true,
      reachable: true,
      baseUrl,
      source: cfg.source,
      gpuName,
      vramGb,
      note: gpuName
        ? `Connected to ${gpuName}${vramGb ? ` (${vramGb} GB VRAM)` : ""}.`
        : "ComfyUI GPU server reachable.",
    };
  } catch (err) {
    const rawMsg = err instanceof Error ? err.message : "";
    const isOffline = /fetch failed|ENOTFOUND|ECONNREFUSED|timeout|abort/i.test(rawMsg);
    return {
      configured: true,
      reachable: false,
      baseUrl,
      source: cfg.source,
      note: isOffline
        ? "That Colab link is turned off or old. Go to Colab, click Runtime → Run all, and paste the brand-new blue link."
        : `Could not reach ${baseUrl}: ${rawMsg || "network error"}.`,
    };
  }
}

export async function queueComfyWorkflow(
  workflow: Record<string, unknown>,
  overrideUrl?: string
): Promise<{ promptId: string }> {
  const baseUrl = overrideUrl ? normalizeComfyUrl(overrideUrl) : getEffectiveComfyConfig().baseUrl;
  if (!baseUrl) {
    throw new NeedsConfigurationError(
      "Free Colab GPU (ComfyUI)",
      ["COMFYUI_BASE_URL"],
      "Connect your free Colab GPU link first."
    );
  }
  let res: Response;
  try {
    res = await fetch(`${baseUrl}/prompt`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt: workflow }),
      signal: AbortSignal.timeout(20000),
    });
  } catch {
    throw new NeedsConfigurationError(
      "Free Colab GPU (ComfyUI)",
      ["COMFYUI_BASE_URL"],
      "Your Colab GPU link went offline. Click Runtime → Run all in Colab and paste the fresh blue link."
    );
  }
  if (!res.ok) {
    const txt = await res.text().catch(() => "");
    if (res.status === 502 || res.status === 503 || res.status === 530 || res.status === 404) {
      throw new NeedsConfigurationError(
        "Free Colab GPU (ComfyUI)",
        ["COMFYUI_BASE_URL"],
        "Your Colab GPU link expired or stopped. Click Runtime → Run all in Colab and paste the fresh blue link."
      );
    }
    throw new Error(`ComfyUI returned HTTP ${res.status}: ${txt.slice(0, 240)}`);
  }
  const data = await res.json();
  if (!data?.prompt_id) throw new Error("ComfyUI did not return a prompt_id.");
  return { promptId: String(data.prompt_id) };
}

/**
 * Computes T4-safe Wan 2.2 TI2V-5B dimensions (must be multiples of 32)
 * and frame count (must match 4n + 1).
 */
export function resolveWan22Params(aspectRatio: AspectRatio, durationSec: number): {
  width: number;
  height: number;
  length: number;
} {
  const dims =
    aspectRatio === "9:16"
      ? { width: 480, height: 832 }
      : aspectRatio === "1:1"
        ? { width: 640, height: 640 }
        : { width: 832, height: 480 };

  // Keep free T4 (16 GB) safe & fast: 49 frames (~2s), 73 frames (~3s), 97 frames (~4s)
  const length = durationSec <= 3 ? 49 : durationSec <= 6 ? 73 : 97;
  return { ...dims, length };
}

/**
 * Builds the exact ComfyUI API prompt graph matching Comfy-Org's official
 * `video_wan2_2_5B_ti2v.json` workflow template (core nodes only).
 */
export function buildWan22Ti2vWorkflow(params: {
  positivePrompt: string;
  negativePrompt: string;
  width: number;
  height: number;
  length: number;
  seed: number;
  steps?: number;
  startImageName?: string;
}): Record<string, unknown> {
  const latentInputs: Record<string, unknown> = {
    vae: ["39", 0],
    width: params.width,
    height: params.height,
    length: params.length,
    batch_size: 1,
  };
  if (params.startImageName) {
    latentInputs.start_image = ["56", 0];
  }

  const graph: Record<string, unknown> = {
    "37": {
      class_type: "UNETLoader",
      inputs: {
        unet_name: "wan2.2_ti2v_5B_fp16.safetensors",
        weight_dtype: "default",
      },
    },
    "38": {
      class_type: "CLIPLoader",
      inputs: {
        clip_name: "umt5_xxl_fp8_e4m3fn_scaled.safetensors",
        type: "wan",
        device: "default",
      },
    },
    "39": {
      class_type: "VAELoader",
      inputs: {
        vae_name: "wan2.2_vae.safetensors",
      },
    },
    "48": {
      class_type: "ModelSamplingSD3",
      inputs: {
        model: ["37", 0],
        shift: 8,
      },
    },
    "6": {
      class_type: "CLIPTextEncode",
      inputs: {
        text: params.positivePrompt,
        clip: ["38", 0],
      },
    },
    "7": {
      class_type: "CLIPTextEncode",
      inputs: {
        text: params.negativePrompt,
        clip: ["38", 0],
      },
    },
    "55": {
      class_type: "Wan22ImageToVideoLatent",
      inputs: latentInputs,
    },
    "3": {
      class_type: "KSampler",
      inputs: {
        model: ["48", 0],
        positive: ["6", 0],
        negative: ["7", 0],
        latent_image: ["55", 0],
        seed: params.seed,
        steps: params.steps ?? 20,
        cfg: 5,
        sampler_name: "uni_pc",
        scheduler: "simple",
        denoise: 1,
      },
    },
    "8": {
      class_type: "VAEDecode",
      inputs: {
        samples: ["3", 0],
        vae: ["39", 0],
      },
    },
    "57": {
      class_type: "CreateVideo",
      inputs: {
        images: ["8", 0],
        fps: 24,
      },
    },
    "58": {
      class_type: "SaveVideo",
      inputs: {
        video: ["57", 0],
        filename_prefix: "video/pixel_paradise",
        format: "mp4",
        "format.codec": "auto",
      },
    },
  };

  if (params.startImageName) {
    graph["56"] = {
      class_type: "LoadImage",
      inputs: {
        image: params.startImageName,
      },
    };
  }

  return graph;
}

export async function uploadComfyImage(params: {
  baseUrl: string;
  buffer: Buffer;
  filename: string;
  mimeType: string;
}): Promise<string> {
  const form = new FormData();
  const blob = new Blob([new Uint8Array(params.buffer)], { type: params.mimeType });
  form.append("image", blob, params.filename);
  form.append("overwrite", "true");
  const res = await fetch(`${params.baseUrl}/upload/image`, {
    method: "POST",
    body: form,
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) {
    const txt = await res.text().catch(() => "");
    throw new Error(`Could not upload starting frame to Colab ComfyUI (HTTP ${res.status}): ${txt.slice(0, 160)}`);
  }
  const data = await res.json();
  return typeof data?.name === "string" && data.name ? data.name : params.filename;
}

export async function submitComfyWanVideoJob(params: {
  prompt: string;
  negativePrompt: string;
  aspectRatio: AspectRatio;
  durationSec: number;
  startImageBuffer?: Buffer;
  startImageMime?: string;
}): Promise<VideoJobSubmission> {
  const { baseUrl } = getEffectiveComfyConfig();
  if (!baseUrl) {
    throw new NeedsConfigurationError(
      "Free Colab GPU (ComfyUI)",
      ["COMFYUI_BASE_URL"],
      "Paste your Colab trycloudflare.com link in Connect Free GPU first."
    );
  }

  let startImageName: string | undefined;
  if (params.startImageBuffer) {
    const ext = params.startImageMime?.includes("png") ? "png" : "jpg";
    startImageName = await uploadComfyImage({
      baseUrl,
      buffer: params.startImageBuffer,
      filename: `pp_start_${Date.now()}.${ext}`,
      mimeType: params.startImageMime || "image/jpeg",
    });
  }

  const { width, height, length } = resolveWan22Params(params.aspectRatio, params.durationSec);
  const seed = Math.floor(Math.random() * 2_000_000_000);
  const workflow = buildWan22Ti2vWorkflow({
    positivePrompt: params.prompt,
    negativePrompt: params.negativePrompt,
    width,
    height,
    length,
    seed,
    steps: 20,
    startImageName,
  });

  const { promptId } = await queueComfyWorkflow(workflow, baseUrl);
  return {
    provider: "comfyui-colab-wan22",
    providerJobId: promptId,
    status: "queued",
    estimatedCostUsd: 0,
  };
}

function findComfyVideoOutput(
  outputs: Record<string, unknown> | undefined
): { filename: string; subfolder: string; type: string } | null {
  if (!outputs) return null;
  for (const nodeOutput of Object.values(outputs)) {
    if (!nodeOutput || typeof nodeOutput !== "object") continue;
    const obj = nodeOutput as Record<string, unknown>;
    // ComfyUI stores SaveVideo outputs under `images`, `videos`, or `gifs` depending on version.
    for (const key of ["videos", "images", "gifs"]) {
      const list = obj[key];
      if (!Array.isArray(list)) continue;
      for (const item of list) {
        if (!item || typeof item !== "object") continue;
        const entry = item as Record<string, unknown>;
        const filename = typeof entry.filename === "string" ? entry.filename : "";
        if (/\.(mp4|webm|mov)$/i.test(filename)) {
          return {
            filename,
            subfolder: typeof entry.subfolder === "string" ? entry.subfolder : "",
            type: typeof entry.type === "string" ? entry.type : "output",
          };
        }
      }
    }
  }
  return null;
}

export async function pollComfyVideoJob(promptId: string): Promise<VideoJobPollResult> {
  const { baseUrl } = getEffectiveComfyConfig();
  if (!baseUrl) {
    return {
      status: "failed",
      errorMessage: "Free Colab GPU link is disconnected. Reconnect it in Studio or Settings.",
    };
  }

  try {
    const histRes = await fetch(`${baseUrl}/history/${encodeURIComponent(promptId)}`, {
      signal: AbortSignal.timeout(10000),
      cache: "no-store",
    });
    if (histRes.ok) {
      const histData = (await histRes.json()) as Record<string, {
        status?: { status_str?: string; messages?: unknown[] };
        outputs?: Record<string, unknown>;
      }>;
      const entry = histData?.[promptId];
      if (entry) {
        if (entry.status?.status_str === "error") {
          const msg = Array.isArray(entry.status.messages)
            ? JSON.stringify(entry.status.messages).slice(0, 260)
            : "ComfyUI reported an execution error.";
          return { status: "failed", errorMessage: msg };
        }
        const videoOut = findComfyVideoOutput(entry.outputs);
        if (videoOut) {
          const qs = new URLSearchParams({
            filename: videoOut.filename,
            subfolder: videoOut.subfolder,
            type: videoOut.type,
          });
          return {
            status: "completed",
            outputUrl: `${baseUrl}/view?${qs.toString()}`,
          };
        }
        // Entry exists but no video file found
        return {
          status: "failed",
          errorMessage: "ComfyUI finished, but no MP4 output was returned by SaveVideo.",
        };
      }
    }

    // Not in history yet — inspect live queue
    const qRes = await fetch(`${baseUrl}/queue`, {
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });
    if (qRes.ok) {
      const q = (await qRes.json()) as {
        queue_running?: unknown[][];
        queue_pending?: unknown[][];
      };
      const isRunning = Array.isArray(q?.queue_running) && q.queue_running.some((item) => item?.[1] === promptId);
      if (isRunning) return { status: "processing" };
      const isPending = Array.isArray(q?.queue_pending) && q.queue_pending.some((item) => item?.[1] === promptId);
      if (isPending) return { status: "queued" };
    }

    return { status: "processing" };
  } catch (err) {
    return {
      status: "processing",
      errorMessage: err instanceof Error ? err.message : "Waiting for Colab GPU...",
    };
  }
}
