import crypto from "crypto";
import fs from "fs";
import type { AspectRatio } from "@/types/studio";
import { NeedsConfigurationError } from "./llm";
import { GEMINI_SAFETY_SETTINGS } from "../safety";

export interface ImageGenerationResult {
  images: Array<{ buffer: Buffer; mimeType: string }>;
  provider: string;
  model: string;
  estimatedCostUsd: number;
  supportsReferences: boolean;
  notice?: string;
}

function getPollinationsDims(aspectRatio: AspectRatio): { width: number; height: number } {
  if (aspectRatio === "9:16") return { width: 576, height: 1024 };
  if (aspectRatio === "1:1") return { width: 768, height: 768 };
  return { width: 1024, height: 576 };
}

function deriveSeed(prompt: string, index: number): number {
  const hash = crypto.createHash("sha256").update(`${prompt}:${index}`).digest();
  return hash.readUInt32BE(0) % 2147483647;
}

async function generateWithCloudflare(params: {
  prompt: string;
  variations: number;
}): Promise<ImageGenerationResult> {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID!.trim();
  const token = process.env.CLOUDFLARE_API_TOKEN!.trim();
  const model = process.env.CLOUDFLARE_IMAGE_MODEL?.trim() || "@cf/black-forest-labs/flux-1-schnell";
  const endpoint = `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}/ai/run/${model}`;
  const images: Array<{ buffer: Buffer; mimeType: string }> = [];

  const cleanPrompt = params.prompt.split(/\bAvoid:\s*/i)[0].replace(/\s+/g, " ").trim().slice(0, 1800);

  for (let i = 0; i < params.variations; i++) {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        prompt: cleanPrompt,
        steps: 4,
      }),
      signal: AbortSignal.timeout(45000),
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      if (res.status === 401 || res.status === 403) {
        throw new Error(
          "Cloudflare Workers AI rejected the token. Double-check CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN (Workers AI Read/Write permission) in Render → Environment."
        );
      }
      throw new Error(`Cloudflare Workers AI HTTP ${res.status}: ${errText.slice(0, 220)}`);
    }
    const contentType = res.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      const data = await res.json();
      const b64 = data?.result?.image;
      if (!b64) throw new Error("Cloudflare Workers AI response did not include image data.");
      const buf = Buffer.from(b64, "base64");
      const mimeType =
        buf[0] === 0xff && buf[1] === 0xd8
          ? "image/jpeg"
          : buf[0] === 0x89 && buf[1] === 0x50
            ? "image/png"
            : "image/jpeg";
      images.push({ buffer: buf, mimeType });
    } else {
      const ab = await res.arrayBuffer();
      images.push({ buffer: Buffer.from(ab), mimeType: contentType || "image/jpeg" });
    }
  }

  return {
    images,
    provider: "cloudflare-workers-ai",
    model,
    estimatedCostUsd: 0,
    supportsReferences: false,
    notice: "Generated via free-tier Cloudflare Workers AI (no watermark, no card; text-to-image only).",
  };
}

async function generateWithPollinations(params: {
  prompt: string;
  aspectRatio: AspectRatio;
  variations: number;
}): Promise<ImageGenerationResult> {
  const { width, height } = getPollinationsDims(params.aspectRatio);
  // Keep prompt crisp & focused: strip long "Avoid: ..." walls that confuse free text-to-image URL models
  const basePrompt = params.prompt.split(/\bAvoid:\s*/i)[0].replace(/\s+/g, " ").trim();
  const compactPrompt = (
    basePrompt.length > 720
      ? `${basePrompt.slice(0, 660).trim()}, family-friendly, clean wholesome 3D animation`
      : basePrompt
  );
  const images: Array<{ buffer: Buffer; mimeType: string }> = [];

  for (let i = 0; i < params.variations; i++) {
    const seed = deriveSeed(compactPrompt, i);
    const url =
      `https://image.pollinations.ai/prompt/${encodeURIComponent(compactPrompt)}` +
      `?width=${width}&height=${height}&seed=${seed}&nologo=true`;

    let lastErr = "Free Pollinations image server is busy. Please try again in a few seconds.";
    let fetched: { buffer: Buffer; mimeType: string } | null = null;

    for (let attempt = 0; attempt < 2; attempt++) {
      const res = await fetch(url, {
        signal: AbortSignal.timeout(60000),
        headers: { "User-Agent": "PixelParadiseAIStudio/1.0" },
      });

      if (res.status === 402 || res.status === 429 || res.status === 503 || res.status === 504) {
        const retryHdr = Number(res.headers.get("retry-after") || "0");
        const bodyTxt = await res.text().catch(() => "");
        if (attempt === 0) {
          const waitSec =
            res.status === 402 || res.status === 429
              ? retryHdr || 45
              : 4;
          if (waitSec <= 25) {
            await new Promise((r) => setTimeout(r, Math.max(3, waitSec) * 1000));
            continue;
          }
        }
        if (res.status === 402 || bodyTxt.includes("FREE_LIMIT")) {
          lastErr =
            `Free Pollinations limit reached (1 image every 45 seconds per network). Wait ~${retryHdr || 45}s and retry, or add free CLOUDFLARE_ACCOUNT_ID + CLOUDFLARE_API_TOKEN in Render for fast watermark-free FLUX images.`;
        } else {
          lastErr = `Free Pollinations image server returned HTTP ${res.status}. Try again in a few seconds.`;
        }
        break;
      }

      if (!res.ok) {
        lastErr = `Free Pollinations image server returned HTTP ${res.status}. Try again in a few seconds.`;
        break;
      }

      const mimeType = res.headers.get("content-type") || "image/jpeg";
      if (!mimeType.startsWith("image/")) {
        lastErr = "Free Pollinations returned a non-image response (rate limit). Try again shortly.";
        if (attempt === 0) {
          await new Promise((r) => setTimeout(r, 4000));
          continue;
        }
        break;
      }
      const buffer = Buffer.from(await res.arrayBuffer());
      if (buffer.length < 1024) {
        lastErr = "Free Pollinations returned an empty image.";
        break;
      }
      fetched = { buffer, mimeType };
      break;
    }

    if (!fetched) {
      throw new Error(lastErr);
    }
    images.push(fetched);
  }

  return {
    images,
    provider: "pollinations-free",
    model: "sana-free",
    estimatedCostUsd: 0,
    supportsReferences: false,
    notice:
      "Generated via free Pollinations.ai (₹0, no card; 1 image / 45s limit & small corner watermark). Add free Cloudflare Workers AI (CLOUDFLARE_ACCOUNT_ID + CLOUDFLARE_API_TOKEN) for fast, watermark-free FLUX 3D images.",
  };
}

export async function generateSceneImages(params: {
  prompt: string;
  negativePrompt: string;
  aspectRatio: AspectRatio;
  variations: number;
  referenceImagePaths: string[];
}): Promise<ImageGenerationResult> {
  // 1. Gemini API (best quality + reference-image conditioning)
  const apiKey = process.env.IMAGE_API_KEY;
  const model = process.env.IMAGE_MODEL;
  if (apiKey && model) {
    const parts: Array<Record<string, unknown>> = [];
    for (const p of params.referenceImagePaths.slice(0, 4)) {
      if (fs.existsSync(p)) {
        const b64 = fs.readFileSync(p).toString("base64");
        const mimeType = p.endsWith(".png") ? "image/png" : "image/jpeg";
        parts.push({ inlineData: { mimeType, data: b64 } });
      }
    }
    parts.push({
      text: `${params.prompt}\nAspect ratio: ${params.aspectRatio}.\nAvoid: ${params.negativePrompt}.`,
    });

    const images: Array<{ buffer: Buffer; mimeType: string }> = [];
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

    for (let i = 0; i < params.variations; i++) {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          contents: [{ role: "user", parts }],
          safetySettings: GEMINI_SAFETY_SETTINGS,
          generationConfig: { responseModalities: ["IMAGE"] },
        }),
      });
      if (!res.ok) {
        const errText = await res.text().catch(() => "");
        throw new Error(`Image provider returned HTTP ${res.status}: ${errText.slice(0, 240)}`);
      }
      const data = await res.json();
      const imgPart = data?.candidates?.[0]?.content?.parts?.find(
        (pt: { inlineData?: { data?: string; mimeType?: string } }) => pt?.inlineData?.data
      );
      if (!imgPart?.inlineData?.data) {
        throw new Error("Image provider response did not include inline image data.");
      }
      images.push({
        buffer: Buffer.from(imgPart.inlineData.data, "base64"),
        mimeType: imgPart.inlineData.mimeType || "image/png",
      });
    }

    const perImg = Number(process.env.IMAGE_COST_USD || 0);
    return {
      images,
      provider: process.env.IMAGE_PROVIDER || "gemini",
      model,
      estimatedCostUsd: perImg * images.length,
      supportsReferences: true,
    };
  }

  // 2. Cloudflare Workers AI free tier (10,000 free Neurons/day, NO credit card, NO watermark)
  if (process.env.CLOUDFLARE_ACCOUNT_ID && process.env.CLOUDFLARE_API_TOKEN) {
    return generateWithCloudflare({
      prompt: `${params.prompt}. Avoid: ${params.negativePrompt}.`,
      variations: params.variations,
    });
  }

  // 3. Zero-key free fallback: Pollinations.ai (unless explicitly disabled)
  if (process.env.DISABLE_FREE_POLLINATIONS !== "true") {
    return generateWithPollinations({
      prompt: `${params.prompt}. Avoid: ${params.negativePrompt}.`,
      aspectRatio: params.aspectRatio,
      variations: params.variations,
    });
  }

  throw new NeedsConfigurationError(
    "AI Image Generator",
    ["IMAGE_API_KEY", "IMAGE_MODEL"],
    "Image generation needs configuration. Set IMAGE_API_KEY + IMAGE_MODEL (Gemini), or CLOUDFLARE_ACCOUNT_ID + CLOUDFLARE_API_TOKEN (free, no card)."
  );
}
