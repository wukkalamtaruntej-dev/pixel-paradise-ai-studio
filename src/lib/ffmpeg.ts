import { spawn } from "child_process";
import fs from "fs";
import path from "path";
import type { AspectRatio, AudioTrack, ExportShortsOptions, Scene } from "@/types/studio";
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
  if (aspect === "1:1") {
    return resolution === "1080p" ? { w: 1080, h: 1080 } : { w: 720, h: 720 };
  }
  return resolution === "1080p" ? { w: 1920, h: 1080 } : { w: 1280, h: 720 };
}

function fmtAssTime(sec: number): string {
  const s = Math.max(0, sec);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  const whole = Math.floor(rem);
  const cs = Math.min(99, Math.floor((rem - whole) * 100));
  return `${h}:${String(m).padStart(2, "0")}:${String(whole).padStart(2, "0")}.${String(cs).padStart(2, "0")}`;
}

function escAss(text: string): string {
  return text.replace(/\\/g, "\\\\").replace(/\{/g, "(").replace(/\}/g, ")").replace(/\r?\n/g, " ").trim();
}

function pickWordAccent(word: string, idx: number, speaker: string): string {
  const clean = word.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
  const power = new Set(["WHY", "NONE", "WAIT", "STOP", "NEVER", "SECRET", "FINALLY", "STORM", "SUN", "FOREST", "BROKEN", "CRACKED", "TOUCH", "SIGHT", "TOUCHED", "SHOULDERS", "BORN", "TEN", "YEARS", "YES", "QUIT", "TWO", "PART", "POWER", "LIGHTNING", "DARK", "SILENT", "ROOTS", "WATER", "TREE", "XYLEM", "NUTRIENTS"]);
  if (speaker && speaker !== "NARRATOR" && idx % 3 === 0) return "&H00FFE66D&"; // bright cyan (BGR)
  if (power.has(clean)) return "&H0000D8FF&"; // vivid yellow-gold (BGR)
  if (idx % 4 === 2) return "&H0080FFAA&"; // bright mint-green (BGR)
  if (idx % 5 === 3) return "&H00FFAAEE&"; // soft violet-pink (BGR)
  return "&H00FFFFFF&";
}

function buildShortsAss(params: {
  scene: Scene;
  sceneIndex: number;
  totalScenes: number;
  duration: number;
  w: number;
  h: number;
  shorts?: ExportShortsOptions;
}): string | null {
  const { scene, sceneIndex, totalScenes, duration, w, h, shorts } = params;
  const captionStyle = shorts?.captionStyle || "bold_outline";
  const isVertical = h > w;
  const fullText = (scene.subtitleText || scene.dialogues.map((d) => d.text).join(" ") || scene.description || "").trim();
  const speaker = scene.dialogues[0]?.speaker || "NARRATOR";
  const hookTitle = shorts?.hookTitle?.trim() || "";
  const showHook = Boolean(hookTitle) && (sceneIndex === 0 || (shorts?.blurFrame && isVertical));
  const isFinal = scene.isEndCard || sceneIndex === totalScenes - 1;
  const endTop = isFinal ? shorts?.endCardTop?.trim() || "" : "";
  const endBottom = isFinal ? shorts?.endCardBottom?.trim() || "" : "";

  if (captionStyle === "none" && !showHook && !endTop && !endBottom && !scene.showCounter) {
    return null;
  }

  const popSize = Math.round(isVertical ? w * 0.092 : h * 0.095);
  const hookSize = Math.round(isVertical ? w * 0.072 : h * 0.068);
  const actionSize = Math.round(isVertical ? w * 0.068 : h * 0.07);
  const endBigSize = Math.round(isVertical ? w * 0.125 : h * 0.13);
  const endSubSize = Math.round(isVertical ? w * 0.06 : h * 0.065);
  const counterSize = Math.round(isVertical ? w * 0.072 : h * 0.07);

  const popMarginV = Math.round(isVertical ? h * 0.22 : h * 0.12);
  const actionMarginV = Math.round(isVertical ? h * 0.14 : h * 0.09);
  const hookMarginV = Math.round(isVertical ? h * 0.075 : h * 0.06);

  const lines: string[] = [
    "[Script Info]",
    "ScriptType: v4.00+",
    `PlayResX: ${w}`,
    `PlayResY: ${h}`,
    "WrapStyle: 0",
    "ScaledBorderAndShadow: yes",
    "",
    "[V4+ Styles]",
    "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
    `Style: WordPop,DejaVu Sans,${popSize},&H00FFFFFF,&H00FFFFFF,&H00000000,&H80000000,-1,0,0,0,100,100,1,0,1,6,3,2,40,40,${popMarginV},1`,
    `Style: ActionHook,DejaVu Sans,${actionSize},&H00FFFFFF,&H00FFFFFF,&H00000000,&H90000000,-1,0,0,0,100,100,1,0,1,5,3,2,40,40,${actionMarginV},1`,
    `Style: Cinema,DejaVu Sans,${Math.round(isVertical ? w * 0.052 : h * 0.054)},&H00FFFFFF,&H00FFFFFF,&H00000000,&H80000000,-1,0,0,0,100,100,0,0,1,3,2,2,40,40,${Math.round(h * 0.08)},1`,
    `Style: HookHeader,DejaVu Sans,${hookSize},&H00FFFFFF,&H00FFFFFF,&H00000000,&H90000000,-1,0,0,0,100,100,1,0,1,6,3,8,36,36,${hookMarginV},1`,
    `Style: EndTop,DejaVu Sans,${endBigSize},&H0000CCFF,&H0000CCFF,&H00000000,&H90000000,-1,0,0,0,100,100,2,0,1,7,4,2,36,36,${Math.round(isVertical ? h * 0.28 : h * 0.26)},1`,
    `Style: EndSub,DejaVu Sans,${endSubSize},&H00FFFFFF,&H00FFFFFF,&H00000000,&H90000000,-1,0,0,0,100,100,2,0,1,5,3,2,36,36,${Math.round(isVertical ? h * 0.20 : h * 0.16)},1`,
    `Style: Counter,DejaVu Sans,${counterSize},&H00FFFFFF,&H00FFFFFF,&H00000000,&H80000000,-1,0,0,0,100,100,2,0,1,5,2,8,36,36,${Math.round(isVertical ? h * 0.16 : h * 0.07)},1`,
    "",
    "[Events]",
    "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
  ];

  // Top Hook Banner (white first half, yellow second half like Video 1)
  if (showHook) {
    const hw = escAss(hookTitle.toUpperCase()).split(/\s+/);
    const split = Math.max(1, Math.floor(hw.length / 2));
    const part1 = hw.slice(0, split).join(" ");
    const part2 = hw.slice(split).join(" ");
    const hookFormatted = part2 ? `${part1}\\N{\\c&H0000D8FF&}${part2}` : `{\\c&H0000D8FF&}${part1}`;
    const hookEnd = shorts?.blurFrame && isVertical ? duration : Math.min(duration, 4.5);
    lines.push(`Dialogue: 2,${fmtAssTime(0)},${fmtAssTime(hookEnd)},HookHeader,,0,0,0,,{\\fad(120,180)}${hookFormatted}`);
  }

  // Animated floating counter (like Video 1 hit counter)
  if (scene.showCounter) {
    const startVal = (shorts?.counterStart ?? 1000101) + sceneIndex * 40;
    const steps = Math.max(4, Math.min(18, Math.round(duration * 3)));
    const dt = duration / steps;
    for (let s = 0; s < steps; s++) {
      const val = startVal + s * 17;
      lines.push(
        `Dialogue: 2,${fmtAssTime(s * dt)},${fmtAssTime((s + 1) * dt)},Counter,,0,0,0,,${val.toLocaleString("en-US")}`
      );
    }
  }

  // Main Captions
  const words = fullText.split(/\s+/).filter(Boolean);
  if (captionStyle === "word_pop" && words.length > 0 && !(endTop && isFinal)) {
    const usable = Math.max(0.8, duration - 0.15);
    const perWord = usable / words.length;
    words.forEach((raw, idx) => {
      const st = idx * perWord;
      const en = idx === words.length - 1 ? duration : (idx + 1) * perWord;
      const color = pickWordAccent(raw, idx, speaker);
      const label = escAss(raw);
      lines.push(
        `Dialogue: 1,${fmtAssTime(st)},${fmtAssTime(en)},WordPop,,0,0,0,,{\\fscx122\\fscy122\\t(0,95,\\fscx100\\fscy100)\\c${color}}${label}`
      );
    });
  } else if (
    (captionStyle === "action_hook" ||
      captionStyle === "bold" ||
      captionStyle === "bold_outline" ||
      captionStyle === "word_highlight") &&
    words.length > 0 &&
    !(endTop && isFinal)
  ) {
    const chunks: string[][] = [];
    for (let i = 0; i < words.length; i += 4) chunks.push(words.slice(i, i + 4));
    const perChunk = Math.max(0.8, (duration - 0.1) / chunks.length);
    chunks.forEach((chunk, ci) => {
      const st = ci * perChunk;
      const en = ci === chunks.length - 1 ? duration : (ci + 1) * perChunk;
      const formatted = chunk
        .map((w, wi) => {
          const textOut = captionStyle === "action_hook" ? escAss(w.toUpperCase()) : escAss(w);
          const highlight =
            captionStyle === "bold_outline"
              ? false
              : wi === chunk.length - 1 || (w.replace(/[^A-Za-z]/g, "").length >= 6 && wi === 1);
          return highlight ? `{\\c&H0000D8FF&}${textOut}{\\c&H00FFFFFF&}` : textOut;
        })
        .join(" ");
      lines.push(
        `Dialogue: 1,${fmtAssTime(st)},${fmtAssTime(en)},ActionHook,,0,0,0,,{\\fscx108\\fscy108\\t(0,80,\\fscx100\\fscy100)}${formatted}`
      );
    });
  } else if ((captionStyle === "cinema" || captionStyle === "minimal") && words.length > 0) {
    const display = escAss(speaker && speaker !== "NARRATOR" ? `${speaker}: ${fullText}` : fullText);
    lines.push(`Dialogue: 1,${fmtAssTime(0.1)},${fmtAssTime(duration - 0.05)},Cinema,,0,0,0,,${display}`);
  }

  // Cliffhanger End Card (like Video 2 "PART 2 / COMING SOON")
  if (endTop || endBottom) {
    const st = scene.isEndCard ? 0 : Math.max(0, duration - Math.min(2.6, duration * 0.65));
    if (endTop) {
      lines.push(
        `Dialogue: 3,${fmtAssTime(st)},${fmtAssTime(duration)},EndTop,,0,0,0,,{\\fscx130\\fscy130\\t(0,160,\\fscx100\\fscy100)}${escAss(endTop.toUpperCase())}`
      );
    }
    if (endBottom) {
      lines.push(
        `Dialogue: 3,${fmtAssTime(st + 0.12)},${fmtAssTime(duration)},EndSub,,0,0,0,,{\\fad(150,0)}${escAss(endBottom.toUpperCase())}`
      );
    }
  }

  return lines.join("\n");
}

export async function renderSceneSegment(params: {
  scene: Scene;
  sceneIndex?: number;
  totalScenes?: number;
  outPath: string;
  w: number;
  h: number;
  includeFades: boolean;
  allowStillFallback: boolean;
  audioTracks: AudioTrack[];
  shorts?: ExportShortsOptions;
}): Promise<void> {
  const {
    scene,
    sceneIndex = 0,
    totalScenes = 1,
    outPath,
    w,
    h,
    includeFades,
    allowStillFallback,
    audioTracks,
    shorts,
  } = params;
  const duration = Math.max(2, Number(scene.durationSec || 5));
  const fps = 30;
  const frames = Math.round(duration * fps);
  const isVertical = h > w;

  const clipPath = resolveAssetUrlToLocalPath(scene.lipsyncVideoUrl || scene.videoUrl);
  const imagePath = resolveAssetUrlToLocalPath(scene.imageUrl);

  if (!clipPath && (!allowStillFallback || !imagePath)) {
    throw new Error(`Scene "${scene.title}" is missing a video clip${allowStillFallback ? " and image" : ""}.`);
  }

  const assContent = buildShortsAss({ scene, sceneIndex, totalScenes, duration, w, h, shorts });
  const assPath = assContent ? path.join(path.dirname(outPath), `cap-${sceneIndex}.ass`) : null;
  if (assPath && assContent) {
    fs.writeFileSync(assPath, assContent, "utf8");
  }

  const inputs: string[] = [];
  const filterParts: string[] = [];

  if (clipPath) {
    inputs.push("-stream_loop", "-1", "-i", clipPath);
    if (isVertical && shorts?.blurFrame) {
      const fgH = Math.round(h * 0.52);
      filterParts.push(
        `[0:v]fps=${fps},setsar=1,trim=duration=${duration},setpts=PTS-STARTPTS,split=2[bgsrc][fgsrc];` +
          `[bgsrc]scale=${w}:${h}:force_original_aspect_ratio=increase,crop=${w}:${h},boxblur=24:4,eq=brightness=-0.08[bg];` +
          `[fgsrc]scale=${w}:${fgH}:force_original_aspect_ratio=increase,crop=${w}:${fgH}[fg];` +
          `[bg][fg]overlay=(W-w)/2:(H-h)/2[vraw]`
      );
    } else {
      filterParts.push(
        `[0:v]scale=${w}:${h}:force_original_aspect_ratio=increase,crop=${w}:${h},fps=${fps},setsar=1,trim=duration=${duration},setpts=PTS-STARTPTS[vraw]`
      );
    }
  } else {
    inputs.push("-loop", "1", "-t", String(duration), "-i", imagePath!);
    if (isVertical && shorts?.blurFrame) {
      const fgH = Math.round(h * 0.52);
      filterParts.push(
        `[0:v]split=2[bgsrc][fgsrc];` +
          `[bgsrc]scale=${w}:${h}:force_original_aspect_ratio=increase,crop=${w}:${h},boxblur=24:4,eq=brightness=-0.08,fps=${fps}[bg];` +
          `[fgsrc]scale=${Math.round(w * 1.15)}:${Math.round(fgH * 1.15)}:force_original_aspect_ratio=increase,crop=${Math.round(w * 1.15)}:${Math.round(fgH * 1.15)},zoompan=z='min(zoom+0.0014,1.12)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${frames}:s=${w}x${fgH}:fps=${fps},setsar=1[fg];` +
          `[bg][fg]overlay=(W-w)/2:(H-h)/2[vraw]`
      );
    } else {
      filterParts.push(
        `[0:v]scale=${Math.round(w * 1.15)}:${Math.round(h * 1.15)}:force_original_aspect_ratio=increase,crop=${Math.round(w * 1.15)}:${Math.round(h * 1.15)},zoompan=z='min(zoom+0.0014,1.12)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${frames}:s=${w}x${h}:fps=${fps},setsar=1[vraw]`
      );
    }
  }

  // Dramatic mood grading (matches grayscale silence freeze in Videos 1 & 2)
  const postChain: string[] = [];
  if (scene.fx === "freeze" || scene.grade === "freeze") {
    postChain.push("eq=saturation=0.08:brightness=-0.12:contrast=1.24");
  } else if (scene.grade === "golden") {
    postChain.push("eq=saturation=1.18:contrast=1.06");
  } else if (scene.grade === "moody" || scene.grade === "noir") {
    postChain.push("eq=saturation=0.72:brightness=-0.08:contrast=1.22");
  }

  // Burn in ASS Shorts captions, hook header, counter, and cliffhanger end card
  if (assPath) {
    const escapedAss = assPath.replace(/\\/g, "/").replace(/:/g, "\\:").replace(/'/g, "\\'");
    postChain.push(`ass='${escapedAss}'`);
  }

  if (includeFades && duration >= 1.5) {
    const fadeOutStart = Math.max(0.2, duration - 0.35).toFixed(2);
    postChain.push(`fade=t=in:st=0:d=0.35,fade=t=out:st=${fadeOutStart}:d=0.35`);
  }

  filterParts.push(`[vraw]${postChain.length ? postChain.join(",") : "null"}[vout]`);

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

  try {
    await runFfmpeg(args);
  } finally {
    if (assPath && fs.existsSync(assPath)) fs.unlinkSync(assPath);
  }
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
