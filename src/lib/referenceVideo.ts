import { spawn } from "child_process";
import fs from "fs";
import path from "path";
import type { ReferenceVideoInfo } from "@/types/studio";
import { UPLOADS_ROOT } from "./storage";

const FFMPEG = process.env.FFMPEG_PATH || "ffmpeg";
const FFPROBE = process.env.FFPROBE_PATH || "ffprobe";

function execTool(cmd: string, args: string[]): Promise<{ stdout: string; stderr: string }> {
  return new Promise((resolve, reject) => {
    const proc = spawn(cmd, args, { stdio: ["ignore", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    proc.stdout.on("data", (d) => { stdout += d.toString(); });
    proc.stderr.on("data", (d) => { stderr += d.toString(); if (stderr.length > 4000) stderr = stderr.slice(-4000); });
    proc.on("error", (err) => reject(err));
    proc.on("close", (code) => {
      if (code === 0) resolve({ stdout, stderr });
      else reject(new Error(`${cmd} exited with code ${code}: ${stderr.slice(-300)}`));
    });
  });
}

function parseFrameRate(raw?: string): number {
  if (!raw) return 30;
  if (raw.includes("/")) {
    const [a, b] = raw.split("/").map(Number);
    return b > 0 ? Math.round((a / b) * 100) / 100 : 30;
  }
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? n : 30;
}

export async function probeAndExtractReference(params: {
  refId: string;
  videoPath: string;
}): Promise<{
  durationSec: number;
  width: number;
  height: number;
  fps: number;
  codec: string;
  hasAudio: boolean;
  keyframePaths: string[];
  keyframeUrls: string[];
}> {
  const { stdout } = await execTool(FFPROBE, [
    "-v", "error",
    "-show_entries", "format=duration:stream=codec_type,codec_name,width,height,r_frame_rate",
    "-of", "json",
    params.videoPath,
  ]);

  const parsed = JSON.parse(stdout) as {
    format?: { duration?: string };
    streams?: Array<{
      codec_type?: string;
      codec_name?: string;
      width?: number;
      height?: number;
      r_frame_rate?: string;
    }>;
  };

  const vStream = parsed.streams?.find((s) => s.codec_type === "video");
  const hasAudio = Boolean(parsed.streams?.some((s) => s.codec_type === "audio"));
  const durationSec = Math.max(0.5, Number(parsed.format?.duration || 1));
  const width = Number(vStream?.width || 0);
  const height = Number(vStream?.height || 0);
  const fps = parseFrameRate(vStream?.r_frame_rate);
  const codec = vStream?.codec_name || "unknown";

  const frameDir = path.join(UPLOADS_ROOT, "references", `${params.refId}-frames`);
  fs.mkdirSync(frameDir, { recursive: true });

  const keyframePaths: string[] = [];
  const keyframeUrls: string[] = [];
  const timestamps = [0.1, 0.35, 0.65, 0.9].map((r) => Math.max(0, Math.min(durationSec - 0.1, durationSec * r)));

  for (let i = 0; i < timestamps.length; i++) {
    const outName = `frame-${i + 1}.jpg`;
    const outFile = path.join(frameDir, outName);
    try {
      await execTool(FFMPEG, [
        "-y",
        "-ss", timestamps[i].toFixed(2),
        "-i", params.videoPath,
        "-vframes", "1",
        "-vf", "scale=480:-2",
        "-q:v", "4",
        outFile,
      ]);
      if (fs.existsSync(outFile)) {
        keyframePaths.push(outFile);
        keyframeUrls.push(`/api/files/uploads/references/${params.refId}-frames/${outName}`);
      }
    } catch {
      // continue extracting remaining frames
    }
  }

  return { durationSec, width, height, fps, codec, hasAudio, keyframePaths, keyframeUrls };
}

export async function analyzeFramesWithVision(keyframePaths: string[]): Promise<{
  analysis?: ReferenceVideoInfo["visionAnalysis"];
  note: string;
}> {
  const apiKey = process.env.LLM_API_KEY;
  const model = process.env.LLM_MODEL;
  if (!apiKey || !model) {
    return {
      note: "FFmpeg extracted video metadata & keyframes locally. Connect LLM_API_KEY and LLM_MODEL in Settings for AI visual style understanding (FFmpeg alone does not understand video content).",
    };
  }
  try {
    const parts: Array<Record<string, unknown>> = keyframePaths.slice(0, 4).map((fp) => ({
      inlineData: {
        mimeType: "image/jpeg",
        data: fs.readFileSync(fp).toString("base64"),
      },
    }));
    parts.push({
      text: `Analyze these reference video keyframes. Return ONLY JSON:
{"visualStyle":"...","cameraBehavior":"...","pacingNotes":"...","subtitleStyle":"...","summary":"..."}`,
    });
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        contents: [{ role: "user", parts }],
        generationConfig: { responseMimeType: "application/json", temperature: 0.3 },
      }),
    });
    if (!res.ok) {
      return { note: `Vision API returned HTTP ${res.status}; keeping FFmpeg metadata & keyframes only.` };
    }
    const data = await res.json();
    const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!raw) return { note: "Vision model returned empty output; keeping FFmpeg metadata only." };
    const j = JSON.parse(raw);
    return {
      analysis: {
        provider: process.env.LLM_PROVIDER || "gemini",
        model,
        visualStyle: String(j.visualStyle || ""),
        cameraBehavior: String(j.cameraBehavior || ""),
        pacingNotes: String(j.pacingNotes || ""),
        subtitleStyle: String(j.subtitleStyle || ""),
        summary: String(j.summary || ""),
      },
      note: `Analyzed with ${model}.`,
    };
  } catch (err) {
    return {
      note: `Vision analysis skipped: ${err instanceof Error ? err.message : "error"}. FFmpeg metadata & keyframes are ready.`,
    };
  }
}
