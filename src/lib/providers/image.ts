import fs from "fs";
import type { AspectRatio } from "@/types/studio";
import { NeedsConfigurationError } from "./llm";

export interface ImageGenerationResult {
  images: Array<{ buffer: Buffer; mimeType: string }>;
  provider: string;
  model: string;
  estimatedCostUsd: number;
}

export async function generateSceneImages(params: {
  prompt: string;
  negativePrompt: string;
  aspectRatio: AspectRatio;
  variations: number;
  referenceImagePaths: string[];
}): Promise<ImageGenerationResult> {
  const apiKey = process.env.IMAGE_API_KEY;
  const model = process.env.IMAGE_MODEL;
  if (!apiKey || !model) {
    throw new NeedsConfigurationError(
      "AI Image Generator",
      ["IMAGE_API_KEY", "IMAGE_MODEL"],
      "Image generation needs configuration. Set IMAGE_API_KEY and IMAGE_MODEL in .env.local, or upload scene/reference images manually (₹0)."
    );
  }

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
  };
}
