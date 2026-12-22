import { spawn } from "child_process";
import fs from "fs";
import path from "path";
import type { AspectRatio, AudioTrack, Scene } from "@/types/studio";
import { resolveAssetUrlToLocalPath } from "./storage";

const FFMPEG = process.env.FFMPEG_PATH || "ffmpeg";

function runFfmpeg(args: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const proc = spawn(FFMPEG, args, { stdio: ["ignore", "pipe", "pipe"] });
    let stderr = "";
    proc.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
      if (stderr.length > 4000) stderr = stderr.slice(-4000);
    });
    proc.on("error", (err) => reject(new Error(`FFmpeg spawn error: ${err.message}`)));
    proc.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`FFmpeg exited with code ${code}: ${stderr.slice(-500)}`));
    });
  });
}

export function getDimensions(resolution: "720p" | "1080p", aspect: AspectRatio): { w: number; h: number } {
  if (aspect === "9:16") {
    return resolution === "1080p" ? { w: 1080, h: 1920 } : { w: 720, h: 1280 };
  }
  return resolution === "1080p" ? { w: 1920, h: 1080 } : { w: 1280, h: 720 };
}

export async function renderSceneSegment(params: {
  scene: Scene;
  outPath: string;
  w: number;
  h: number;
  includeFades: boolean;
  allowStillFallback: boolean;
  audioTracks: AudioTrack[];
}): Promise<void> {
  const { scene, outPath, w, h, includeFades, allowStillFallback, audioTracks } = params;
  const duration = Math.max(2, Number(scene.durationSec || 5));
  const fps = 30;
  const frames = Math.round(duration * fps);

  const clipPath = resolveAssetUrlToLocalPath(scene.lipsyncVideoUrl || scene.videoUrl);
  const imagePath = resolveAssetUrlToLocalPath(scene.imageUrl);

  if (!clipPath && (!allowStillFallback || !imagePath)) {
    throw new Error(`Scene "${scene.title}" is missing a video clip${allowStillFallback ? " and image" : ""}.`);
  }

  const inputs: string[] = [];
  const filterParts: string[] = [];

  if (clipPath) {
    inputs.push("-stream_loop", "-1", "-i", clipPath);
    filterParts.push(
      `[0:v]scale=${w}:${h}:force_original_aspect_ratio=increase,crop=${w}:${h},fps=${fps},setsar=1,trim=duration=${duration},setpts=PTS-STARTPTS[vbase]`
    );
  } else {
    // Still image with subtle cinematic Ken Burns push-in
    inputs.push("-loop", "1", "-t", String(duration), "-i", imagePath!);
    filterParts.push(
      `[0:v]scale=${Math.round(w * 1.15)}:${Math.round(h * 1.15)}:force_original_aspect_ratio=increase,crop=${Math.round(w * 1.15)}:${Math.round(h * 1.15)},zoompan=z='min(zoom+0.0012,1.12)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${frames}:s=${w}x${h}:fps=${fps},setsar=1[vbase]`
    );
  }

  if (includeFades && duration >= 1.5) {
    const fadeOutStart = Math.max(0.2, duration - 0.45).toFixed(2);
    filterParts.push(
      `[vbase]fade=t=in:st=0:d=0.45,fade=t=out:st=${fadeOutStart}:d=0.45[vout]`
    );
  } else {
    filterParts.push(`[vbase]null[vout]`);
  }

  // Build mixed audio track: silent base + optional dialogue lines + music + sfx
  inputs.push("-f", "lavfi", "-t", String(duration), "-i", "anullsrc=channel_layout=stereo:sample_rate=44100");
  const baseAudioIdx = 1;
  let nextIdx = 2;
  const mixLabels: string[] = [`[${baseAudioIdx}:a]`];

  // Dialogue audio lines laid sequentially
  let cursorMs = 200;
  for (const d of scene.dialogues) {
    const aPath = resolveAssetUrlToLocalPath(d.audioUrl);
    if (!aPath) continue;
    inputs.push("-i", aPath);
    const label = `adlg${nextIdx}`;
    filterParts.push(`[${nextIdx}:a]aresample=44100,adelay=${cursorMs}|${cursorMs},volume=1.0[${label}]`);
    mixLabels.push(`[${label}]`);
    cursorMs += Math.round(((d.durationSec || 2.5) + 0.25) * 1000);
    nextIdx++;
  }

  // Background music looped + faded
  if (scene.musicTrackId) {
    const track = audioTracks.find((t) => t.id === scene.musicTrackId);
    const mPath = resolveAssetUrlToLocalPath(track?.url);
    if (mPath) {
      inputs.push("-stream_loop", "-1", "-t", String(duration), "-i", mPath);
      const label = `amus${nextIdx}`;
      const vol = Math.max(0, Math.min(1, scene.musicVolume ?? 0.25)).toFixed(2);
      const fo = Math.max(0.2, duration - 0.6).toFixed(2);
      filterParts.push(
        `[${nextIdx}:a]aresample=44100,volume=${vol},afade=t=in:st=0:d=0.5,afade=t=out:st=${fo}:d=0.6[${label}]`
      );
      mixLabels.push(`[${label}]`);
      nextIdx++;
    }
  }

  // Sound effect delayed
  if (scene.sfxTrackId) {
    const track = audioTracks.find((t) => t.id === scene.sfxTrackId);
    const sPath = resolveAssetUrlToLocalPath(track?.url);
    if (sPath) {
      inputs.push("-i", sPath);
      const label = `asfx${nextIdx}`;
      const vol = Math.max(0, Math.min(1, scene.sfxVolume ?? 0.6)).toFixed(2);
      const delay = Math.max(0, Math.round((scene.sfxStartSec || 0) * 1000));
      filterParts.push(`[${nextIdx}:a]aresample=44100,adelay=${delay}|${delay},volume=${vol}[${label}]`);
      mixLabels.push(`[${label}]`);
      nextIdx++;
    }
  }

  if (mixLabels.length === 1) {
    filterParts.push(`${mixLabels[0]}anull[aout]`);
  } else {
    filterParts.push(
      `${mixLabels.join("")}amix=inputs=${mixLabels.length}:duration=first:dropout_transition=0,volume=1.0[aout]`
    );
  }

  const args = [
    "-y",
    ...inputs,
    "-filter_complex",
    filterParts.join(";"),
    "-map",
    "[vout]",
    "-map",
    "[aout]",
    "-t",
    String(duration),
    "-c:v",
    "libx264",
    "-preset",
    "veryfast",
    "-crf",
    "23",
    "-pix_fmt",
    "yuv420p",
    "-c:a",
    "aac",
    "-b:a",
    "128k",
    "-ar",
    "44100",
    "-ac",
    "2",
    outPath,
  ];

  await runFfmpeg(args);
}

export async function concatSegments(segmentPaths: string[], outputPath: string): Promise<void> {
  const listPath = path.join(path.dirname(outputPath), `concat-${Date.now()}.txt`);
  const listContent = segmentPaths.map((p) => `file '${p.replace(/'/g, "'\\''")}'`).join("\n");
  fs.writeFileSync(listPath, listContent, "utf8");
  try {
    await runFfmpeg([
      "-y",
      "-f",
      "concat",
      "-safe",
      "0",
      "-i",
      listPath,
      "-c",
      "copy",
      "-movflags",
      "+faststart",
      outputPath,
    ]);
  } finally {
    if (fs.existsSync(listPath)) fs.unlinkSync(listPath);
  }
}
