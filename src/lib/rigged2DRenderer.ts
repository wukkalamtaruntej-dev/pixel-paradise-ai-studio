import type {
  CaptionStyle,
  DiagramInstruction,
  ProjectCharacter,
  Scene,
} from "@/types/studio";

export interface RenderFrameParams {
  ctx: CanvasRenderingContext2D;
  w: number;
  h: number;
  scene: Scene;
  characters: ProjectCharacter[];
  progress: number; // 0..1 across scene
  clock: number; // seconds
  isPlaying: boolean;
  captionStyle: CaptionStyle;
  uploadedMedia?: HTMLImageElement | HTMLVideoElement | null;
  lipOpenLevel?: number; // 0..1 audio-driven lip movement amplitude
}

/**
 * Natural multi-syllable speech cadence used when no live MP3 analyser level is active.
 */
export function sampleSpeechCadence(clock: number, active: boolean): number {
  if (!active) return 0;
  // Combine two frequencies + short phrase pauses so lips feel conversational rather than robotic
  const phraseGate = Math.sin(clock * 2.1) > -0.68 ? 1 : 0.12;
  const syllable = Math.abs(Math.sin(clock * 11.5) * 0.68 + Math.sin(clock * 19.3) * 0.32);
  return Math.min(1, Math.max(0, syllable * phraseGate));
}

function drawRoundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function draw2DBackground(ctx: CanvasRenderingContext2D, w: number, h: number, bgText: string, clock: number, hasRootDiagram: boolean) {
  const l = bgText.toLowerCase();
  const isNight = /night|bedtime|moon|star/.test(l);
  const isLab = /lab|science|classroom/.test(l);
  const isCutaway = hasRootDiagram || /root|underground|cross[- ]?section|cutaway|soil/.test(l);

  const groundY = isCutaway ? h * 0.56 : h * 0.72;

  if (isNight) {
    const g = ctx.createLinearGradient(0, 0, 0, groundY);
    g.addColorStop(0, "#0f172a");
    g.addColorStop(1, "#312e81");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // Twinkling stars
    for (let i = 0; i < 24; i++) {
      const sx = ((i * 97) % w);
      const sy = ((i * 61) % (groundY * 0.7));
      const a = 0.4 + 0.6 * Math.abs(Math.sin(clock * 2 + i));
      ctx.fillStyle = `rgba(255,250,205,${a})`;
      ctx.beginPath();
      ctx.arc(sx, sy, (i % 3 === 0 ? 3 : 1.8) * (w / 720), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#fef08a";
    ctx.beginPath();
    ctx.arc(w * 0.78, h * 0.16, w * 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#14532d";
    ctx.beginPath();
    ctx.ellipse(w * 0.3, groundY + h * 0.04, w * 0.55, h * 0.12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#064e3b";
    ctx.fillRect(0, groundY, w, h - groundY);
    return;
  }

  if (isLab) {
    ctx.fillStyle = "#eff6ff";
    ctx.fillRect(0, 0, w, groundY);
    // Wall panels
    ctx.strokeStyle = "#bfdbfe";
    ctx.lineWidth = Math.max(2, w / 280);
    for (let x = 0; x < w; x += w / 6) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, groundY);
      ctx.stroke();
    }
    // Chalkboard
    ctx.fillStyle = "#1e3a5f";
    ctx.strokeStyle = "#78350f";
    ctx.lineWidth = Math.max(6, w / 90);
    drawRoundedRect(ctx, w * 0.14, h * 0.14, w * 0.72, h * 0.28, 16);
    ctx.fill();
    ctx.stroke();
    // Subtle chalk lines
    ctx.strokeStyle = "rgba(255,255,255,0.28)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(w * 0.22, h * 0.22); ctx.lineTo(w * 0.56, h * 0.22);
    ctx.moveTo(w * 0.22, h * 0.28); ctx.lineTo(w * 0.68, h * 0.28);
    ctx.stroke();
    // Lab floor
    ctx.fillStyle = "#cbd5e1";
    ctx.fillRect(0, groundY, w, h - groundY);
    return;
  }

  // Sunny illustrated 2D sky & meadow
  const sky = ctx.createLinearGradient(0, 0, 0, groundY);
  sky.addColorStop(0, "#38bdf8");
  sky.addColorStop(0.65, "#bae6fd");
  sky.addColorStop(1, "#fef9c3");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, groundY);

  // Smiling sun rays
  ctx.save();
  ctx.translate(w * 0.82, h * 0.12);
  ctx.fillStyle = "rgba(253,224,71,0.28)";
  ctx.beginPath();
  ctx.arc(0, 0, w * 0.13 + Math.sin(clock * 2) * 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fde047";
  ctx.beginPath();
  ctx.arc(0, 0, w * 0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Drifting clouds
  const drawCloud = (cx: number, cy: number, s: number) => {
    ctx.fillStyle = "rgba(255,255,255,0.92)";
    ctx.beginPath();
    ctx.arc(cx, cy, s * 0.6, 0, Math.PI * 2);
    ctx.arc(cx + s * 0.55, cy - s * 0.15, s * 0.72, 0, Math.PI * 2);
    ctx.arc(cx + s * 1.15, cy, s * 0.55, 0, Math.PI * 2);
    ctx.fill();
  };
  drawCloud(((clock * 12) % (w + 180)) - 90, h * 0.15, w * 0.07);
  drawCloud(((clock * 8 + w * 0.55) % (w + 180)) - 90, h * 0.24, w * 0.055);

  // Rolling cartoon hills
  ctx.fillStyle = "#86efac";
  ctx.beginPath();
  ctx.ellipse(w * 0.22, groundY + h * 0.02, w * 0.42, h * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#4ade80";
  ctx.beginPath();
  ctx.ellipse(w * 0.78, groundY + h * 0.03, w * 0.46, h * 0.11, 0, 0, Math.PI * 2);
  ctx.fill();

  if (isCutaway) {
    // Underground soil cross-section
    ctx.fillStyle = "#22c55e";
    ctx.fillRect(0, groundY - h * 0.015, w, h * 0.035);
    const soil = ctx.createLinearGradient(0, groundY, 0, h);
    soil.addColorStop(0, "#78350f");
    soil.addColorStop(0.55, "#451a03");
    soil.addColorStop(1, "#271003");
    ctx.fillStyle = soil;
    ctx.fillRect(0, groundY + h * 0.015, w, h - groundY);
    // Soil pebbles
    ctx.fillStyle = "rgba(180,130,90,0.3)";
    for (let i = 0; i < 18; i++) {
      ctx.beginPath();
      ctx.ellipse((i * 83) % w, groundY + h * 0.05 + ((i * 47) % Math.max(40, h * 0.35)), 8, 5, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.fillStyle = "#22c55e";
    ctx.fillRect(0, groundY, w, h - groundY);
  }
}

function drawFace(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  expression: string,
  talking: boolean,
  clock: number,
  lineW: number,
  lipOpenLevel?: number
) {
  const blinking = Math.sin(clock * 1.45) > 0.965;
  const lookX = Math.sin(clock * 0.9) * r * 0.08;
  const eyeOffset = r * 0.34;
  const eyeY = cy - r * 0.08;
  const eyeR = r * 0.16;

  // Eyebrows
  ctx.strokeStyle = "#1e1b2e";
  ctx.lineWidth = Math.max(2, lineW * 0.85);
  ctx.lineCap = "round";
  const browTilt =
    expression === "angry" ? r * 0.12 : expression === "sad" || expression === "confused" ? -r * 0.08 : 0;
  ctx.beginPath();
  ctx.moveTo(cx - eyeOffset - eyeR, eyeY - eyeR * 1.65 - browTilt);
  ctx.lineTo(cx - eyeOffset + eyeR, eyeY - eyeR * 1.65 + browTilt);
  ctx.moveTo(cx + eyeOffset - eyeR, eyeY - eyeR * 1.65 + browTilt);
  ctx.lineTo(cx + eyeOffset + eyeR, eyeY - eyeR * 1.65 - browTilt);
  ctx.stroke();

  // Eyes (with blinking eyelids)
  [-eyeOffset, eyeOffset].forEach((ox) => {
    const ex = cx + ox;
    if (blinking) {
      ctx.beginPath();
      ctx.moveTo(ex - eyeR, eyeY);
      ctx.quadraticCurveTo(ex, eyeY + eyeR * 0.5, ex + eyeR, eyeY);
      ctx.stroke();
    } else {
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(ex, eyeY, eyeR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#1e1b2e";
      ctx.beginPath();
      ctx.arc(ex + lookX, eyeY, eyeR * 0.52, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(ex + lookX - eyeR * 0.18, eyeY - eyeR * 0.2, eyeR * 0.18, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // Cheeks
  ctx.fillStyle = "rgba(251,113,133,0.35)";
  ctx.beginPath();
  ctx.ellipse(cx - eyeOffset * 1.15, eyeY + eyeR * 1.5, eyeR * 0.55, eyeR * 0.3, 0, 0, Math.PI * 2);
  ctx.ellipse(cx + eyeOffset * 1.15, eyeY + eyeR * 1.5, eyeR * 0.55, eyeR * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();

  // Audio-reactive viseme mouth shapes (closed smile, parted, rounded "O", wide-open w/ teeth & tongue)
  const my = cy + r * 0.36;
  const openNorm = talking
    ? typeof lipOpenLevel === "number"
      ? Math.min(1, Math.max(0, lipOpenLevel))
      : sampleSpeechCadence(clock, true)
    : 0;
  ctx.strokeStyle = "#1e1b2e";
  ctx.lineWidth = Math.max(2, lineW * 0.8);

  if (talking && openNorm >= 0.08) {
    const mw =
      openNorm >= 0.65
        ? r * 0.28
        : openNorm >= 0.34
          ? r * (Math.sin(clock * 7.5) > 0.2 ? 0.17 : 0.23) // alternate rounded "O" & mid-vowel
          : r * 0.21;
    const mh = Math.max(r * 0.055, openNorm * r * 0.24);

    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, my, mw, mh, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#5b1118";
    ctx.fill();
    ctx.clip();

    // Upper teeth highlight on wider visemes
    if (openNorm >= 0.42) {
      ctx.fillStyle = "#fff8f1";
      ctx.fillRect(cx - mw, my - mh, mw * 2, mh * 0.42);
    }
    // Warm tongue curve on mid/open visemes
    if (openNorm >= 0.34) {
      ctx.fillStyle = "#fb7185";
      ctx.beginPath();
      ctx.ellipse(cx, my + mh * 0.72, mw * 0.72, mh * 0.56, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    ctx.beginPath();
    ctx.ellipse(cx, my, mw, mh, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (expression === "sad") {
    ctx.beginPath();
    ctx.arc(cx, my + r * 0.14, r * 0.2, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  } else if (expression === "surprised") {
    ctx.fillStyle = "#5b1118";
    ctx.beginPath();
    ctx.arc(cx, my, r * 0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(cx, my - r * 0.08, r * 0.22, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
  }
}

function drawTalkingTreeCharacter(
  ctx: CanvasRenderingContext2D,
  cx: number,
  groundY: number,
  scale: number,
  expression: string,
  talking: boolean,
  clock: number,
  lineW: number,
  hasCutaway: boolean,
  lipOpenLevel?: number
) {
  const sway = Math.sin(clock * 1.5) * 4 * scale;
  const trunkW = 88 * scale;
  const trunkH = 195 * scale;

  ctx.save();
  ctx.lineWidth = lineW;
  ctx.strokeStyle = "#1e1b2e";
  ctx.lineJoin = "round";

  // Underground Roots if cross-section diagram active
  if (hasCutaway) {
    ctx.strokeStyle = "#92400e";
    ctx.lineWidth = 14 * scale;
    ctx.lineCap = "round";
    [-1, -0.45, 0.35, 1].forEach((dir, idx) => {
      ctx.beginPath();
      ctx.moveTo(cx + dir * 18 * scale, groundY);
      ctx.quadraticCurveTo(
        cx + dir * (70 + idx * 14) * scale,
        groundY + 50 * scale,
        cx + dir * (135 + idx * 18) * scale,
        groundY + (110 + (idx % 2) * 45) * scale
      );
      ctx.stroke();
    });
    // Animated blue water droplets moving up roots
    ctx.fillStyle = "#38bdf8";
    for (let i = 0; i < 8; i++) {
      const p = ((clock * 0.6 + i * 0.23) % 1);
      const side = i % 2 === 0 ? -1 : 1;
      const rx = cx + side * (120 * (1 - p) + 12) * scale;
      const ry = groundY + (115 * (1 - p) - p * 120) * scale;
      ctx.beginPath();
      ctx.arc(rx, ry, 6 * scale, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Trunk
  ctx.strokeStyle = "#1e1b2e";
  ctx.lineWidth = lineW;
  ctx.fillStyle = "#a16207";
  drawRoundedRect(ctx, cx - trunkW / 2, groundY - trunkH, trunkW, trunkH + 10 * scale, 22 * scale);
  ctx.fill();
  ctx.stroke();

  // Internal cutaway xylem pathway + upward animated arrows
  if (hasCutaway) {
    ctx.fillStyle = "#fde68a";
    drawRoundedRect(ctx, cx - trunkW * 0.32, groundY - trunkH + 14 * scale, trunkW * 0.64, trunkH - 18 * scale, 14 * scale);
    ctx.fill();
    ctx.stroke();
    // Xylem blue tube
    ctx.fillStyle = "rgba(56,189,248,0.45)";
    ctx.fillRect(cx - trunkW * 0.22, groundY - trunkH + 18 * scale, trunkW * 0.16, trunkH - 26 * scale);
    // Phloem amber tube
    ctx.fillStyle = "rgba(251,191,36,0.45)";
    ctx.fillRect(cx + trunkW * 0.06, groundY - trunkH + 18 * scale, trunkW * 0.16, trunkH - 26 * scale);

    // Animated upward arrows
    ctx.fillStyle = "#0284c7";
    for (let i = 0; i < 4; i++) {
      const p = ((clock * 0.8 + i * 0.25) % 1);
      const ay = groundY - 22 * scale - p * (trunkH - 42 * scale);
      const ax = cx - trunkW * 0.14;
      ctx.beginPath();
      ctx.moveTo(ax, ay - 9 * scale);
      ctx.lineTo(ax - 7 * scale, ay + 5 * scale);
      ctx.lineTo(ax + 7 * scale, ay + 5 * scale);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = "#d97706";
    for (let i = 0; i < 4; i++) {
      const p = ((clock * 0.7 + i * 0.25) % 1);
      const ay = groundY - trunkH + 30 * scale + p * (trunkH - 48 * scale);
      const ax = cx + trunkW * 0.14;
      ctx.beginPath();
      ctx.moveTo(ax, ay + 9 * scale);
      ctx.lineTo(ax - 7 * scale, ay - 5 * scale);
      ctx.lineTo(ax + 7 * scale, ay - 5 * scale);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Waving branch arms
  const wave = Math.sin(clock * 4) * 18 * scale;
  ctx.strokeStyle = "#78350f";
  ctx.lineWidth = 11 * scale;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(cx - trunkW / 2, groundY - trunkH * 0.55);
  ctx.lineTo(cx - trunkW * 1.1, groundY - trunkH * 0.72 + wave);
  ctx.moveTo(cx + trunkW / 2, groundY - trunkH * 0.55);
  ctx.lineTo(cx + trunkW * 1.1, groundY - trunkH * 0.72 - wave);
  ctx.stroke();

  // Fluffy canopy crown (layered stroke-free inner fill so circles merge cleanly)
  ctx.strokeStyle = "#1e1b2e";
  ctx.lineWidth = lineW * 1.9;
  const cy = groundY - trunkH - 36 * scale;
  const lobes = [
    [cx - 56 * scale + sway, cy + 16 * scale, 54 * scale],
    [cx + 56 * scale + sway, cy + 16 * scale, 54 * scale],
    [cx + sway, cy - 28 * scale, 68 * scale],
  ];
  lobes.forEach(([lx, ly, lr]) => {
    ctx.beginPath();
    ctx.arc(lx, ly, lr, 0, Math.PI * 2);
    ctx.stroke();
  });
  ctx.fillStyle = "#22c55e";
  lobes.forEach(([lx, ly, lr]) => {
    ctx.beginPath();
    ctx.arc(lx, ly, lr, 0, Math.PI * 2);
    ctx.fill();
  });

  // Inner canopy face when no cutaway covers trunk, else face sits cleanly on crown
  drawFace(ctx, cx + sway, hasCutaway ? cy - 22 * scale : groundY - trunkH * 0.58, 42 * scale, expression, talking, clock, lineW, lipOpenLevel);
  ctx.restore();
}

function drawHumanoidOrAnimal(
  ctx: CanvasRenderingContext2D,
  ch: ProjectCharacter,
  cx: number,
  groundY: number,
  scale: number,
  expression: string,
  gesture: string,
  talking: boolean,
  clock: number,
  lineW: number,
  lipOpenLevel?: number
) {
  const bob = Math.sin(clock * 2.8) * 3.5 * scale;
  const primary = ch.primaryColor || "#6366f1";
  const accent = ch.accentColor || "#f59e0b";
  const isLion = ch.archetype === "animal_lion";
  const isBird = ch.archetype === "animal_bird";
  const isRabbit = ch.archetype === "animal_rabbit";
  const isScientist = ch.archetype === "human_scientist";

  ctx.save();
  ctx.strokeStyle = "#1e1b2e";
  ctx.lineWidth = lineW;
  ctx.lineJoin = "round";

  if (isBird) {
    const by = groundY - 125 * scale + Math.sin(clock * 4.5) * 14 * scale;
    const flap = Math.sin(clock * 12) * 18 * scale;
    // Wings
    ctx.fillStyle = primary;
    ctx.beginPath();
    ctx.ellipse(cx - 28 * scale, by + flap * 0.5, 22 * scale, 11 * scale, -0.5, 0, Math.PI * 2);
    ctx.ellipse(cx + 28 * scale, by - flap * 0.5, 22 * scale, 11 * scale, 0.5, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    // Round body
    ctx.beginPath();
    ctx.arc(cx, by, 32 * scale, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    // White belly
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(cx, by + 9 * scale, 20 * scale, 0, Math.PI * 2);
    ctx.fill();
    // Audio-reactive beak opening
    const beakOpenNorm = talking
      ? typeof lipOpenLevel === "number"
        ? Math.min(1, Math.max(0, lipOpenLevel))
        : sampleSpeechCadence(clock, true)
      : 0;
    const open = beakOpenNorm * 9.5 * scale;
    if (open > 1.2 * scale) {
      ctx.fillStyle = "#5b1118";
      ctx.beginPath();
      ctx.moveTo(cx - 7 * scale, by + 2 * scale);
      ctx.lineTo(cx + 7 * scale, by + 2 * scale);
      ctx.lineTo(cx, by + 11 * scale + open);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(cx - 8 * scale, by + 2 * scale);
    ctx.lineTo(cx + 8 * scale, by + 2 * scale);
    ctx.lineTo(cx, by + 10 * scale);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    if (open > 1.2 * scale) {
      ctx.beginPath();
      ctx.moveTo(cx - 6.5 * scale, by + 3 * scale + open * 0.45);
      ctx.lineTo(cx + 6.5 * scale, by + 3 * scale + open * 0.45);
      ctx.lineTo(cx, by + 12 * scale + open);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    }
    drawFace(ctx, cx, by - 4 * scale, 26 * scale, expression, false, clock, lineW * 0.8);
    ctx.restore();
    return;
  }

  // Legs
  ctx.fillStyle = "#334155";
  drawRoundedRect(ctx, cx - 22 * scale, groundY - 58 * scale, 16 * scale, 58 * scale, 8 * scale);
  ctx.fill(); ctx.stroke();
  drawRoundedRect(ctx, cx + 6 * scale, groundY - 58 * scale, 16 * scale, 58 * scale, 8 * scale);
  ctx.fill(); ctx.stroke();

  // Body
  ctx.fillStyle = isScientist ? "#ffffff" : primary;
  drawRoundedRect(ctx, cx - 34 * scale, groundY - 126 * scale + bob, 68 * scale, 78 * scale, 20 * scale);
  ctx.fill(); ctx.stroke();

  // Scarf / Tie accent
  if (isLion || isScientist) {
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(cx - 10 * scale, groundY - 124 * scale + bob);
    ctx.lineTo(cx + 10 * scale, groundY - 124 * scale + bob);
    ctx.lineTo(cx + 4 * scale, groundY - 94 * scale + bob);
    ctx.lineTo(cx - 4 * scale, groundY - 94 * scale + bob);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
  }

  // Animated Arms / Gestures (waving, pointing, explaining)
  const wave = gesture === "waving" || gesture === "pointing" ? Math.sin(clock * 6) * 20 * scale : Math.sin(clock * 2.5) * 6 * scale;
  ctx.strokeStyle = isScientist ? "#ffffff" : primary;
  ctx.lineWidth = 14 * scale;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(cx - 34 * scale, groundY - 108 * scale + bob);
  ctx.lineTo(cx - 58 * scale, groundY - 78 * scale + bob + wave * 0.4);
  ctx.moveTo(cx + 34 * scale, groundY - 108 * scale + bob);
  ctx.lineTo(cx + 66 * scale, gesture === "pointing" ? groundY - 135 * scale + bob : groundY - 82 * scale + bob - wave);
  ctx.stroke();

  // Lion mane / Rabbit ears
  const headY = groundY - 160 * scale + bob;
  ctx.strokeStyle = "#1e1b2e";
  ctx.lineWidth = lineW;
  if (isLion) {
    ctx.fillStyle = "#b45309";
    ctx.beginPath();
    ctx.arc(cx, headY, 46 * scale, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
  } else if (isRabbit) {
    ctx.fillStyle = "#f8fafc";
    ctx.beginPath();
    ctx.ellipse(cx - 18 * scale, headY - 46 * scale, 11 * scale, 30 * scale, -0.15, 0, Math.PI * 2);
    ctx.ellipse(cx + 18 * scale, headY - 46 * scale, 11 * scale, 30 * scale, 0.15, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
  }

  // Head
  ctx.fillStyle = isLion ? "#fbbf24" : isRabbit ? "#f8fafc" : "#fde68a";
  ctx.beginPath();
  ctx.arc(cx, headY, 36 * scale, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  // Scientist glasses
  if (isScientist) {
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 3 * scale;
    ctx.beginPath();
    ctx.arc(cx - 12 * scale, headY - 3 * scale, 10 * scale, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + 12 * scale, headY - 3 * scale, 10 * scale, 0, Math.PI * 2);
    ctx.stroke();
  }

  drawFace(ctx, cx, headY, 35 * scale, expression, talking, clock, lineW * 0.85, lipOpenLevel);
  ctx.restore();
}

function drawDiagramOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  diagrams: DiagramInstruction[],
  progress: number,
  clock: number
) {
  if (!diagrams.length) return;
  const lineW = Math.max(2.5, w / 240);
  const labelSize = Math.max(13, Math.round(w * 0.032));

  diagrams.forEach((d) => {
    ctx.save();
    ctx.lineWidth = lineW;
    ctx.font = `800 ${labelSize}px system-ui, -apple-system, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    if (d.type === "tree_cross_section" || d.type === "roots") {
      // Crisp floating educational labels (explicitly marked illustrative)
      const badge = (txt: string, x: number, y: number, bg: string) => {
        const tw = ctx.measureText(txt).width + 20;
        ctx.fillStyle = bg;
        ctx.strokeStyle = "#0f172a";
        drawRoundedRect(ctx, x - tw / 2, y - labelSize * 0.85, tw, labelSize * 1.7, 10);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#ffffff";
        ctx.fillText(txt, x, y);
      };
      if (d.type === "tree_cross_section") {
        badge("XYLEM ↑", w * 0.24, h * 0.44, "#0284c7");
        badge("PHLOEM ↓", w * 0.76, h * 0.44, "#d97706");
      }
      if (d.type === "roots") {
        badge("ROOTS ABSORB WATER", w * 0.5, h * 0.67, "#78350f");
      }
    } else if (d.type === "thought_bubble") {
      const bx = w * 0.72;
      const by = h * 0.24 + Math.sin(clock * 2) * 5;
      ctx.fillStyle = "rgba(255,255,255,0.95)";
      ctx.strokeStyle = "#1e293b";
      drawRoundedRect(ctx, bx - w * 0.19, by - h * 0.06, w * 0.38, h * 0.12, 24);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#0f172a";
      ctx.fillText(d.label.slice(0, 18), bx, by);
    } else if (d.type === "particles") {
      for (let i = 0; i < 14; i++) {
        const p = (clock * 0.55 + i * 0.19) % 1;
        ctx.fillStyle = i % 2 === 0 ? "#38bdf8" : "#34d399";
        ctx.beginPath();
        ctx.arc(w * (0.2 + (i % 5) * 0.15) + Math.sin(clock * 3 + i) * 12, h * (0.7 - p * 0.48), Math.max(4, w * 0.011), 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (d.type === "comparison") {
      const boxW = w * 0.38;
      const boxH = h * 0.16;
      const y = h * 0.2;
      ctx.fillStyle = "rgba(15,23,42,0.85)";
      ctx.strokeStyle = "#38bdf8";
      drawRoundedRect(ctx, w * 0.08, y, boxW, boxH, 16);
      ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "#fbbf24";
      drawRoundedRect(ctx, w * 0.54, y, boxW, boxH, 16);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.fillText("A", w * 0.27, y + boxH / 2);
      ctx.fillText("B", w * 0.73, y + boxH / 2);
    } else if (d.type === "flowchart") {
      const activeStep = Math.floor(progress * 3);
      ["1. ROOTS", "2. STEM", "3. LEAVES"].forEach((step, idx) => {
        const sx = w * (0.2 + idx * 0.3);
        const sy = h * 0.18;
        ctx.fillStyle = idx <= activeStep ? "#7c3aed" : "rgba(15,23,42,0.75)";
        ctx.strokeStyle = "#e2e8f0";
        drawRoundedRect(ctx, sx - w * 0.12, sy - 20, w * 0.24, 40, 12);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#ffffff";
        ctx.font = `700 ${Math.max(11, Math.round(w * 0.025))}px system-ui, sans-serif`;
        ctx.fillText(step, sx, sy);
      });
    }
    ctx.restore();
  });

  // Honest small tag distinguishing generated illustrative diagrams
  ctx.save();
  ctx.font = `600 ${Math.max(10, Math.round(w * 0.02))}px system-ui, sans-serif`;
  ctx.fillStyle = "rgba(15,23,42,0.65)";
  drawRoundedRect(ctx, 14, 14, Math.max(130, w * 0.26), 24, 12);
  ctx.fill();
  ctx.fillStyle = "#e2e8f0";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText("Illustrative 2D Diagram", 24, 26);
  ctx.restore();
}

function drawSubtitles(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  scene: Scene,
  progress: number,
  captionStyle: CaptionStyle
) {
  if (captionStyle === "none") return;
  const text = (scene.subtitleText || scene.dialogues.map((d) => d.text).join(" ") || scene.description || "").trim();
  if (!text) return;

  const isVert = h > w;
  const words = text.split(/\s+/).filter(Boolean);
  const drawStroked = (txt: string, x: number, y: number, fill: string, size: number) => {
    ctx.font = `900 ${size}px system-ui, -apple-system, sans-serif`;
    ctx.lineJoin = "round";
    ctx.lineWidth = Math.max(5, size * 0.22);
    ctx.strokeStyle = "#000000";
    ctx.shadowColor = "rgba(0,0,0,0.75)";
    ctx.shadowBlur = 10;
    ctx.strokeText(txt, x, y);
    ctx.shadowBlur = 0;
    ctx.fillStyle = fill;
    ctx.fillText(txt, x, y);
  };

  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  if (captionStyle === "word_pop") {
    const idx = Math.min(words.length - 1, Math.floor(progress * words.length));
    const size = Math.round(isVert ? w * 0.095 : h * 0.095);
    const col = idx % 3 === 1 ? "#fbbf24" : idx % 3 === 2 ? "#67e8f9" : "#ffffff";
    drawStroked(words[idx], w / 2, h * (isVert ? 0.8 : 0.82), col, size);
  } else if (captionStyle === "word_highlight" || captionStyle === "bold_outline" || captionStyle === "action_hook") {
    const chunkSize = isVert ? 4 : 6;
    const chunks: string[][] = [];
    for (let i = 0; i < words.length; i += chunkSize) chunks.push(words.slice(i, i + chunkSize));
    const ci = Math.min(chunks.length - 1, Math.floor(progress * chunks.length));
    const activeGlobalIdx = Math.min(words.length - 1, Math.floor(progress * words.length));
    const startIdx = ci * chunkSize;
    const chunk = chunks[ci];
    const size = Math.round(isVert ? w * 0.062 : h * 0.06);
    ctx.font = `900 ${size}px system-ui, -apple-system, sans-serif`;
    const rows = chunk.length > 3 ? [chunk.slice(0, 3), chunk.slice(3)] : [chunk];
    const baseY = h * (isVert ? 0.84 : 0.86);
    rows.forEach((row, ri) => {
      const y = baseY - (rows.length - 1 - ri) * (size * 1.24);
      const joined = row.join(" ");
      let x = w / 2 - ctx.measureText(joined).width / 2;
      ctx.textAlign = "left";
      row.forEach((wd, wi) => {
        const gIdx = startIdx + ri * 3 + wi;
        const fill =
          captionStyle === "word_highlight" && gIdx === activeGlobalIdx
            ? "#fbbf24"
            : captionStyle === "action_hook" && (wi === row.length - 1 || wd.length >= 7)
              ? "#fbbf24"
              : "#ffffff";
        drawStroked(captionStyle === "action_hook" ? wd.toUpperCase() : wd, x, y, fill, size);
        x += ctx.measureText(wd + " ").width;
      });
      ctx.textAlign = "center";
    });
  } else {
    const size = Math.round(isVert ? w * 0.044 : h * 0.046);
    ctx.font = `700 ${size}px system-ui, -apple-system, sans-serif`;
    ctx.fillStyle = "rgba(0,0,0,0.68)";
    drawRoundedRect(ctx, w * 0.08, h * 0.82 - size, w * 0.84, size * 2.1, 14);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillText(text.slice(0, 62), w / 2, h * 0.82);
  }
  ctx.restore();
}

export function render2DRiggedFrame(params: RenderFrameParams): void {
  const { ctx, w, h, scene, characters, progress, clock, isPlaying, captionStyle, uploadedMedia, lipOpenLevel } = params;
  ctx.clearRect(0, 0, w, h);

  // If user uploaded real video/image for this scene, draw it as the base layer
  if (uploadedMedia) {
    const isVid = uploadedMedia instanceof HTMLVideoElement;
    const mw = isVid ? uploadedMedia.videoWidth : uploadedMedia.naturalWidth;
    const mh = isVid ? uploadedMedia.videoHeight : uploadedMedia.naturalHeight;
    if (mw && mh) {
      const r = Math.max(w / mw, h / mh);
      ctx.drawImage(uploadedMedia, (w - mw * r) / 2, (h - mh * r) / 2, mw * r, mh * r);
      drawSubtitles(ctx, w, h, scene, progress, captionStyle);
      return;
    }
  }

  const diagrams = scene.diagramInstructions || [];
  const hasRootDiagram = diagrams.some((d) => d.type === "tree_cross_section" || d.type === "roots");
  draw2DBackground(ctx, w, h, `${scene.background} ${scene.description}`, clock, hasRootDiagram);

  const groundY = hasRootDiagram ? h * 0.56 : h * 0.72;
  const lineW = Math.max(2.5, w / 220);
  const scale = Math.min(w, h) / (h > w ? 620 : 540);
  const gesture = scene.gestures?.[0] || "explaining";
  const expression = scene.expression || scene.expressions?.[0] || "friendly";
  const talking = isPlaying;

  // Draw active scene characters (up to 3 side-by-side cleanly)
  const visible = characters
    .filter((c) => c.archetype !== "narrator" && (scene.characterIds.includes(c.id) || !scene.characterIds.length))
    .slice(0, 3);
  const hasTreeChar = visible.some((c) => c.archetype === "talking_tree");

  if (hasRootDiagram && !hasTreeChar) {
    drawTalkingTreeCharacter(ctx, w * 0.5, groundY, scale * 0.92, expression, talking, clock, lineW, true, lipOpenLevel);
  }

  const positions =
    visible.length === 1
      ? [w * 0.5]
      : visible.length === 2
        ? [w * 0.3, w * 0.7]
        : [w * 0.2, w * 0.5, w * 0.8];

  visible.forEach((ch, i) => {
    const cx = positions[i];
    if (ch.archetype === "talking_tree") {
      drawTalkingTreeCharacter(ctx, cx, groundY, scale * (hasRootDiagram ? 0.9 : 0.88), expression, talking, clock, lineW, hasRootDiagram, lipOpenLevel);
    } else {
      drawHumanoidOrAnimal(ctx, ch, cx, groundY, scale * 0.9, expression, gesture, talking, clock, lineW, lipOpenLevel);
    }
  });

  if (!visible.length && !hasRootDiagram) {
    // Fallback friendly animated presenter so screen is never blank
    drawHumanoidOrAnimal(
      ctx,
      {
        id: "auto",
        name: "Presenter",
        species: "human",
        archetype: "human_presenter",
        description: "",
        appearance: "",
        colors: "",
        clothing: "",
        personality: "",
        voiceType: "friendly_narrator",
        voiceDescription: "",
        referencePrompt: "",
        primaryColor: "#7c3aed",
        accentColor: "#38bdf8",
      },
      w * 0.5,
      groundY,
      scale * 0.95,
      expression,
      gesture,
      talking,
      clock,
      lineW,
      lipOpenLevel
    );
  }

  drawDiagramOverlay(ctx, w, h, diagrams, progress, clock);
  drawSubtitles(ctx, w, h, scene, progress, captionStyle);
}
