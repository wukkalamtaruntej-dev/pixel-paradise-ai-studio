export type GradeKey = "none" | "teal_orange" | "golden" | "moody" | "vibrant" | "vintage" | "freeze";
export type FxKey = "none" | "glow_motes" | "sparkles" | "rain_streaks" | "vignette_dust";
export type CameraMoveKey = "static" | "zoomIn" | "zoomOut" | "panRight" | "panLeft";

export interface CinematicPreset {
  id: string;
  label: string;
  swatch: string;
  grade: GradeKey;
  fx: FxKey;
  camera: CameraMoveKey;
  description: string;
}

export const CINEMATIC_PRESETS: CinematicPreset[] = [
  {
    id: "teal_orange",
    label: "Teal & Orange",
    swatch: "linear-gradient(135deg, #0ea5e9, #f97316)",
    grade: "teal_orange",
    fx: "vignette_dust",
    camera: "zoomIn",
    description: "Movie-trailer contrast with warm skin tones and cool shadows.",
  },
  {
    id: "golden_hour",
    label: "Golden Hour",
    swatch: "linear-gradient(135deg, #fbbf24, #d97706)",
    grade: "golden",
    fx: "glow_motes",
    camera: "panRight",
    description: "Warm glowing sunlight with drifting golden dust motes.",
  },
  {
    id: "moody_neon",
    label: "Moody Night",
    swatch: "linear-gradient(135deg, #312e81, #ec4899)",
    grade: "moody",
    fx: "sparkles",
    camera: "zoomOut",
    description: "Deep cinematic contrast with glowing floating sparkles.",
  },
  {
    id: "vibrant_kids",
    label: "Vibrant 3D",
    swatch: "linear-gradient(135deg, #22c55e, #8b5cf6)",
    grade: "vibrant",
    fx: "sparkles",
    camera: "zoomIn",
    description: "Bright, crisp colors for family & kids 3D cartoons.",
  },
  {
    id: "vintage_film",
    label: "Vintage Film",
    swatch: "linear-gradient(135deg, #a8a29e, #92400e)",
    grade: "vintage",
    fx: "vignette_dust",
    camera: "panLeft",
    description: "Soft nostalgic film tone with subtle grain and vignette.",
  },
  {
    id: "dramatic_freeze",
    label: "Dramatic Noir",
    swatch: "linear-gradient(135deg, #0f172a, #94a3b8)",
    grade: "freeze",
    fx: "vignette_dust",
    camera: "static",
    description: "Desaturated high-contrast freeze frame for dramatic twists.",
  },
];

export const GRADE_OPTIONS: Array<{ value: GradeKey; label: string }> = [
  { value: "none", label: "Natural" },
  { value: "teal_orange", label: "Teal & Orange" },
  { value: "golden", label: "Golden Hour" },
  { value: "moody", label: "Moody Night" },
  { value: "vibrant", label: "Vibrant 3D" },
  { value: "vintage", label: "Vintage Film" },
  { value: "freeze", label: "Dramatic Noir" },
];

export const FX_OPTIONS: Array<{ value: FxKey; label: string }> = [
  { value: "none", label: "None" },
  { value: "glow_motes", label: "Golden Dust Motes" },
  { value: "sparkles", label: "Magic Sparkles" },
  { value: "rain_streaks", label: "Soft Rain" },
  { value: "vignette_dust", label: "Cinema Vignette + Grain" },
];

export function getGradeCssFilter(grade?: string): string {
  switch (grade) {
    case "teal_orange":
      return "contrast(1.12) saturate(1.18) sepia(0.08) hue-rotate(-4deg)";
    case "golden":
      return "contrast(1.06) saturate(1.2) sepia(0.18) brightness(1.04)";
    case "moody":
    case "noir":
      return "contrast(1.22) saturate(0.76) brightness(0.9)";
    case "vibrant":
      return "contrast(1.08) saturate(1.32) brightness(1.03)";
    case "vintage":
      return "contrast(0.96) saturate(0.78) sepia(0.28) brightness(0.98)";
    case "freeze":
      return "grayscale(0.92) contrast(1.28) brightness(0.88)";
    default:
      return "none";
  }
}

export function getCameraClass(cameraDirection?: string): string {
  const c = (cameraDirection || "").toLowerCase();
  if (c === "static" || c.includes("fixed")) return "pp-cam-static";
  if (c === "zoomout" || c.includes("pull")) return "pp-cam-zoom-out";
  if (c === "panright" || c.includes("pan right")) return "pp-cam-pan-right";
  if (c === "panleft" || c.includes("pan left")) return "pp-cam-pan-left";
  return "pp-cam-zoom-in";
}

/**
 * Returns FFmpeg filter fragments for cinematic color grades & atmospheric FX.
 */
export function buildFfmpegGradeAndFxFilters(grade?: string, fx?: string): string[] {
  const filters: string[] = [];
  if (fx === "freeze" || grade === "freeze") {
    filters.push("eq=saturation=0.08:brightness=-0.10:contrast=1.26");
  } else if (grade === "teal_orange") {
    filters.push(
      "colorbalance=rs=0.05:gs=-0.01:bs=-0.07:rh=0.08:gh=0.02:bh=-0.06",
      "eq=contrast=1.10:saturation=1.16"
    );
  } else if (grade === "golden") {
    filters.push(
      "colorbalance=rs=0.07:gs=0.03:bs=-0.06:rm=0.04:bm=-0.04",
      "eq=saturation=1.18:contrast=1.06:brightness=0.03"
    );
  } else if (grade === "moody" || grade === "noir") {
    filters.push("eq=saturation=0.74:brightness=-0.08:contrast=1.22", "vignette=PI/4");
  } else if (grade === "vibrant") {
    filters.push("eq=saturation=1.30:contrast=1.08:brightness=0.02");
  } else if (grade === "vintage") {
    filters.push(
      "colorbalance=rs=0.06:gs=0.02:bs=-0.04",
      "eq=saturation=0.76:contrast=0.96",
      "vignette=PI/4.5"
    );
  }

  if (fx === "vignette_dust") {
    if (!filters.some((f) => f.startsWith("vignette"))) filters.push("vignette=PI/4.2");
    filters.push("noise=alls=7:allf=t+u");
  } else if (fx === "glow_motes" || fx === "sparkles") {
    if (!filters.some((f) => f.startsWith("vignette"))) filters.push("vignette=PI/5");
    filters.push("eq=brightness=0.02:saturation=1.06");
  } else if (fx === "rain_streaks") {
    filters.push("colorbalance=bs=0.06:rs=-0.03", "eq=contrast=1.08:brightness=-0.04", "vignette=PI/4.2");
  }

  return filters;
}

/**
 * Builds an FFmpeg zoompan expression honoring the scene's chosen camera direction.
 */
export function buildFfmpegZoompan(params: {
  cameraDirection?: string;
  frames: number;
  w: number;
  h: number;
  fps: number;
}): string {
  const { cameraDirection, frames, w, h, fps } = params;
  const c = (cameraDirection || "").toLowerCase();
  const safeFrames = Math.max(1, frames);

  if (c === "static" || c.includes("fixed")) {
    return `zoompan=z='1.03':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${safeFrames}:s=${w}x${h}:fps=${fps}`;
  }
  if (c === "zoomout" || c.includes("pull")) {
    return `zoompan=z='if(lte(on,1),1.15,max(1.0,zoom-0.15/${safeFrames}))':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${safeFrames}:s=${w}x${h}:fps=${fps}`;
  }
  if (c === "panright" || c.includes("pan right")) {
    return `zoompan=z='1.12':x='(iw-iw/zoom)*(on/${safeFrames})':y='ih/2-(ih/zoom/2)':d=${safeFrames}:s=${w}x${h}:fps=${fps}`;
  }
  if (c === "panleft" || c.includes("pan left")) {
    return `zoompan=z='1.12':x='(iw-iw/zoom)*(1-on/${safeFrames})':y='ih/2-(ih/zoom/2)':d=${safeFrames}:s=${w}x${h}:fps=${fps}`;
  }
  // Default smooth cinematic push-in
  return `zoompan=z='min(1.0+0.14*(on/${safeFrames}),1.14)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${safeFrames}:s=${w}x${h}:fps=${fps}`;
}
