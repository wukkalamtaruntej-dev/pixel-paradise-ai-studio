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

  for (let i = 0; i < params.variations; i++) {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        prompt: params.prompt.slice(0, 1800),
        num_steps: 4,
      }),
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      throw new Error(`Cloudflare Workers AI HTTP ${res.status}: ${errText.slice(0, 220)}`);
    }
    const contentType = res.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      const data = await res.json();
      const b64 = data?.result?.image;
      if (!b64) throw new Error("Cloudflare Workers AI response did not include image data.");
      images.push({ buffer: Buffer.from(b64, "base64"), mimeType: "image/png" });
    } else {
      const ab = await res.arrayBuffer();
      images.push({ buffer: Buffer.from(ab), mimeType: contentType || "image/png" });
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
  const compactPrompt = params.prompt.replace(/\s+/g, " ").trim().slice(0, 900);
  const images: Array<{ buffer: Buffer; mimeType: string }> = [];

  for (let i = 0; i < params.variations; i++) {
    const seed = deriveSeed(compactPrompt, i);
    const url =
      `https://image.pollinations.ai/prompt/${encodeURIComponent(compactPrompt)}` +
      `?width=${width}&height=${height}&seed=${seed}&nologo=true`;
    const res = await fetch(url, {
      signal: AbortSignal.timeout(45000),
      headers: { "User-Agent": "PixelParadiseAIStudio/1.0" },
    });
    if (!res.ok) {
      throw new Error(`Free Pollinations image server returned HTTP ${res.status}. Try again in a few seconds.`);
    }
    const mimeType = res.headers.get("content-type") || "image/jpeg";
    if (!mimeType.startsWith("image/")) {
      throw new Error("Free Pollinations returned a non-image response (rate limit). Try again shortly.");
    }
    const buffer = Buffer.from(await res.arrayBuffer());
    if (buffer.length < 1024) {
      throw new Error("Free Pollinations returned an empty image.");
    }
    images.push({ buffer, mimeType });
  }

  return {
    images,
    provider: "pollinations-free",
    model: "sana-free",
    estimatedCostUsd: 0,
    supportsReferences: false,
    notice:
      "Generated via free Pollinations.ai (₹0, no card; small corner watermark & no reference-image lock). Add Cloudflare Workers AI (free, no watermark) or Gemini IMAGE_API_KEY for higher consistency.",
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
