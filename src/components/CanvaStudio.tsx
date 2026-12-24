"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Clapperboard,
  Copy,
  Download,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  Loader2,
  Mic,
  Pause,
  Play,
  Plus,
  SkipBack,
  SkipForward,
  Sparkles,
  Trash2,
  Type,
  Upload,
  Volume2,
  VolumeX,
  Wand2,
  ChevronLeft,
  ChevronRight,
  CopyPlus,
  Menu,
  X,
} from "lucide-react";

type AspectRatio = "16:9" | "9:16";
type VisualStyle = "photorealistic" | "3d_cartoon" | "anime_cinematic" | "2d_storybook";
type LanguageCode = "english" | "telugu" | "english_telugu";
type MotionType = "zoomIn" | "zoomOut" | "panRight" | "panLeft" | "tiltUp";
type FxType = "sunbeams" | "rain" | "fireflies" | "petals" | "clear";
type GradeType = "natural" | "golden" | "moody" | "dawn" | "noir";
type CaptionStyle = "cinema" | "bold" | "minimal" | "none";
type LeftTab = "create" | "backgrounds" | "text" | "audio";

interface StudioScene {
  id: string;
  text: string;
  speaker: string;
  backdrop: string; // "/demo/*.jpg" or object URL
  customType?: "img" | "video";
  customFile?: File;
  durationSec: number;
  motion: MotionType;
  fx: FxType;
  grade: GradeType;
  prompt: string;
}

const BACKDROPS = [
  { id: "coral-pier", label: "Golden Lagoon", url: "/demo/coral-pier.jpg", fx: "sunbeams" as FxType, grade: "golden" as GradeType, kw: ["ocean","sea","beach","pier","lagoon","boat","island","sunset","sun","water","coast","tropical","paradise","travel"] },
  { id: "jade-cascade", label: "Jungle Waterfall", url: "/demo/jade-cascade.jpg", fx: "sunbeams" as FxType, grade: "natural" as GradeType, kw: ["jungle","waterfall","cascade","river","emerald","nature","adventure","green","mist","cliff","leo","ellie","bird","forest","wild","trail","జలపాతం"] },
  { id: "lantern-market", label: "Lantern Harbor", url: "/demo/lantern-market.jpg", fx: "fireflies" as FxType, grade: "golden" as GradeType, kw: ["lantern","market","harbor","street","festival","glow","lights","amber","night","evening","city","town","gold","walk"] },
  { id: "sakura-shrine", label: "Sakura Lake", url: "/demo/sakura-shrine.jpg", fx: "petals" as FxType, grade: "dawn" as GradeType, kw: ["japan","kyoto","sakura","blossom","cherry","shrine","temple","gate","mountain","lake","petal","dawn","spring","peace","calm"] },
  { id: "timber-cabin", label: "Twilight Cabin", url: "/demo/timber-cabin.jpg", fx: "fireflies" as FxType, grade: "moody" as GradeType, kw: ["cabin","house","home","pine","wood","cozy","twilight","smoke","warm","quiet","story","dream","sleep","escape"] },
  { id: "tide-lighthouse", label: "Storm Lighthouse", url: "/demo/tide-lighthouse.jpg", fx: "rain" as FxType, grade: "noir" as GradeType, kw: ["lighthouse","storm","cliff","wave","dark","rain","beacon","wind","guide","lost","hope","shore","mystery","crash"] },
];

const QUICK_IDEAS = [
  {
    label: "Travel Reel",
    style: "photorealistic" as VisualStyle,
    lang: "english" as LanguageCode,
    text: `Welcome to a hidden corner of paradise where golden sunlight pours across the quiet lagoon.

Follow the swaying palms to an emerald waterfall wrapped in warm morning mist.

When twilight falls, glowing paper lanterns turn the harbor water into liquid gold.`,
  },
  {
    label: "Leo's Jungle",
    style: "3d_cartoon" as VisualStyle,
    lang: "english_telugu" as LanguageCode,
    text: `LEO: Wow! What a beautiful morning in the jungle!

ELLIE: Good morning, Leo! Stay close to the waterfall trail.

BLUE BIRD: పైకి చూడు! నేను ఒక అద్భుతమైన జలపాతం చూశాను!`,
  },
  {
    label: "Stormy Short",
    style: "photorealistic" as VisualStyle,
    lang: "english" as LanguageCode,
    text: `Every storm tests the edge of the world, where dark cliffs meet the roaring tide.

High above the crashing waves, one steady lighthouse beam guides travelers safely home.`,
  },
  {
    label: "Kyoto Dawn",
    style: "photorealistic" as VisualStyle,
    lang: "english" as LanguageCode,
    text: `At first light in Kyoto, gentle mist drifts silently across the mountain lake.

Pink cherry blossom petals float past the vermilion torii gate toward the snow-capped peak.`,
  },
];

const CAST = [
  { id: "char-leo", name: "Leo", tag: "Baby Lion" },
  { id: "char-ellie", name: "Ellie", tag: "Baby Elephant" },
  { id: "char-bluebird", name: "Blue Bird", tag: "Baby Bird" },
];

const GRADES: Record<GradeType, { label: string; filter: string; tint: string }> = {
  natural: { label: "Natural", filter: "brightness(1.02) contrast(1.05) saturate(1.06)", tint: "rgba(0,0,0,0)" },
  golden: { label: "Golden", filter: "brightness(1.04) contrast(1.10) saturate(1.16) sepia(0.14)", tint: "rgba(245,158,11,0.12)" },
  moody: { label: "Blue Hour", filter: "brightness(0.84) contrast(1.18) saturate(0.90) hue-rotate(-8deg)", tint: "rgba(10,32,58,0.28)" },
  dawn: { label: "Soft Dawn", filter: "brightness(1.06) contrast(0.98) saturate(1.06)", tint: "rgba(255,196,204,0.14)" },
  noir: { label: "Cinema", filter: "brightness(0.86) contrast(1.26) saturate(0.75)", tint: "rgba(4,16,28,0.22)" },
};

const MOTIONS: MotionType[] = ["zoomIn", "panRight", "zoomOut", "panLeft", "tiltUp"];

function pickBackdrop(text: string, idx: number) {
  const l = text.toLowerCase();
  let best = BACKDROPS[idx % BACKDROPS.length];
  let bestScore = 0;
  for (const b of BACKDROPS) {
    const score = b.kw.reduce((a, k) => a + (l.includes(k) ? 1 : 0), 0);
    if (score > bestScore) { bestScore = score; best = b; }
  }
  return best;
}

function buildScenesFromText(raw: string, style: VisualStyle): StudioScene[] {
  const clean = raw.trim() || QUICK_IDEAS[0].text;
  let blocks = clean.split(/\n\s*\n+/).map((b) => b.replace(/\s+/g, " ").trim()).filter(Boolean);
  if (blocks.length <= 1) {
    const parts = clean.split(/\n+/).map((b) => b.trim()).filter(Boolean);
    blocks = parts.length > 1 ? parts : (clean.match(/[^.!?।]+[.!?।]*/g)?.map((s) => s.trim()).filter(Boolean) || [clean]);
  }
  const styleDesc =
    style === "photorealistic"
      ? "ultra photorealistic 35mm cinema film"
      : style === "3d_cartoon"
        ? "high-end 3D animated cartoon feature film"
        : style === "anime_cinematic"
          ? "cinematic anime movie frame"
          : "hand-painted animated storybook illustration";

  return blocks.slice(0, 12).map((line, idx) => {
    const m = line.match(/^([A-Za-z\u0C00-\u0C7F0-9 _'-]{1,24}):\s*(.+)$/);
    const speaker = m ? m[1].trim().toUpperCase() : "NARRATOR";
    const text = m ? m[2].trim() : line;
    const b = pickBackdrop(`${speaker} ${text}`, idx);
    const words = text.split(/\s+/).filter(Boolean).length;
    const durationSec = Math.max(4, Math.min(10, Math.round((words / 2.4 + 1.4) * 2) / 2));
    const motion = MOTIONS[idx % MOTIONS.length];
    return {
      id: `sc-${Date.now()}-${idx}`,
      speaker,
      text,
      backdrop: b.url,
      durationSec,
      motion,
      fx: b.fx,
      grade: b.grade,
      prompt: `${styleDesc}, ${b.label}, cinematic ${motion}, "${text.slice(0, 75)}"`,
    };
  });
}

function fmt(sec: number) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function CanvaStudio() {
  const [title, setTitle] = useState("Golden Lagoon Escape");
  const [promptBox, setPromptBox] = useState(QUICK_IDEAS[0].text);
  const [style, setStyle] = useState<VisualStyle>("photorealistic");
  const [language, setLanguage] = useState<LanguageCode>("english");
  const [selectedCast, setSelectedCast] = useState<string[]>([]);
  const [aspect, setAspect] = useState<AspectRatio>("16:9");
  const [captionStyle, setCaptionStyle] = useState<CaptionStyle>("cinema");
  const [leftTab, setLeftTab] = useState<LeftTab>("create");
  const [drawerOpen, setDrawerOpen] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [scenes, setScenes] = useState<StudioScene[]>(() => buildScenesFromText(QUICK_IDEAS[0].text, "photorealistic"));
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playhead, setPlayhead] = useState(0);
  const [voiceOn, setVoiceOn] = useState(true);
  const [soundOn, setSoundOn] = useState(true);
  const [building, setBuilding] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportText, setExportText] = useState("");
  const [exportPct, setExportPct] = useState(0);
  const [toast, setToast] = useState("");

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mediaCache = useRef<Record<string, HTMLImageElement | HTMLVideoElement>>({});
  const lastSpokenRef = useRef<number>(-1);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const ambientGainRef = useRef<GainNode | null>(null);
  const ambientDestRef = useRef<MediaStreamAudioDestinationNode | null>(null);

  const activeScene = scenes[selectedIdx] || scenes[0];
  const totalSec = Math.max(1, scenes.reduce((s, x) => s + x.durationSec, 0));

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((cur) => (cur === msg ? "" : cur)), 2800);
  }, []);

  // Preload demo backdrops once
  useEffect(() => {
    BACKDROPS.forEach((b) => {
      if (!mediaCache.current[b.url]) {
        const im = new Image();
        im.src = b.url;
        mediaCache.current[b.url] = im;
      }
    });
  }, []);

  // Ambient Web Audio soundscape
  const ensureAudio = useCallback(() => {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    if (!audioCtxRef.current) {
      const ac = new AC();
      const dest = ac.createMediaStreamDestination();
      const buf = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate);
      const data = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < data.length; i++) {
        const w = Math.random() * 2 - 1;
        data[i] = (last + 0.02 * w) / 1.02;
        last = data[i];
        data[i] *= 2;
      }
      const src = ac.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const filt = ac.createBiquadFilter();
      filt.type = "lowpass";
      filt.frequency.value = 340;
      const gain = ac.createGain();
      gain.gain.value = 0.0001;
      src.connect(filt).connect(gain);
      gain.connect(ac.destination);
      gain.connect(dest);
      src.start();
      audioCtxRef.current = ac;
      ambientGainRef.current = gain;
      ambientDestRef.current = dest;
    }
    if (audioCtxRef.current.state === "suspended") void audioCtxRef.current.resume();
  }, []);

  const setAmbient = useCallback((on: boolean) => {
    if (!audioCtxRef.current || !ambientGainRef.current) return;
    ambientGainRef.current.gain.setTargetAtTime(on && soundOn ? 0.055 : 0.0001, audioCtxRef.current.currentTime, 0.25);
  }, [soundOn]);

  const speakLine = useCallback((text: string) => {
    if (!voiceOn || typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    if (!text.trim()) return;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = /[\u0C00-\u0C7F]/.test(text) ? "te-IN" : "en-US";
    u.rate = 0.96;
    window.speechSynthesis.speak(u);
  }, [voiceOn]);

  const stopSpeech = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  const sceneAt = useCallback((t: number) => {
    let acc = 0;
    for (let i = 0; i < scenes.length; i++) {
      const d = scenes[i].durationSec;
      if (t < acc + d || i === scenes.length - 1) {
        return { idx: i, scene: scenes[i], localT: Math.max(0, t - acc), progress: Math.min(1, Math.max(0, (t - acc) / d)) };
      }
      acc += d;
    }
    return { idx: 0, scene: scenes[0], localT: 0, progress: 0 };
  }, [scenes]);

  // Main live canvas renderer
  useEffect(() => {
    let raf = 0;
    let last = performance.now();

    const drawHalo = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rc: number, gc: number, bc: number, a: number) => {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(${rc},${gc},${bc},${a})`);
      g.addColorStop(1, `rgba(${rc},${gc},${bc},0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    };

    const drawScene = (ctx: CanvasRenderingContext2D, sc: StudioScene, w: number, h: number, progress: number, alpha: number, clock: number) => {
      const el = mediaCache.current[sc.backdrop];
      if (!el) {
        const im = new Image();
        im.src = sc.backdrop;
        mediaCache.current[sc.backdrop] = im;
        return;
      }
      const isVid = el instanceof HTMLVideoElement;
      const mw = isVid ? el.videoWidth : el.naturalWidth;
      const mh = isVid ? el.videoHeight : el.naturalHeight;
      if (!mw || !mh) return;

      const ease = progress < 0.5 ? 2 * progress * progress : 1 - Math.pow(-2 * progress + 2, 2) / 2;
      let scale = 1.06, tx = 0, ty = 0;
      if (sc.motion === "zoomIn") scale = 1.02 + ease * 0.12;
      else if (sc.motion === "zoomOut") scale = 1.14 - ease * 0.12;
      else if (sc.motion === "panRight") { scale = 1.12; tx = (0.5 - ease) * w * 0.08; }
      else if (sc.motion === "panLeft") { scale = 1.12; tx = (ease - 0.5) * w * 0.08; }
      else if (sc.motion === "tiltUp") { scale = 1.12; ty = (ease - 0.5) * h * 0.07; }

      const ratio = Math.max(w / mw, h / mh);
      const dw = mw * ratio * scale;
      const dh = mh * ratio * scale;
      const g = GRADES[sc.grade];

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.filter = g.filter;
      ctx.drawImage(el, (w - dw) / 2 + tx, (h - dh) / 2 + ty, dw, dh);
      ctx.filter = "none";
      ctx.fillStyle = g.tint;
      ctx.fillRect(0, 0, w, h);

      // Soft cinema vignette
      const vig = ctx.createRadialGradient(w / 2, h / 2, w * 0.25, w / 2, h / 2, w * 0.72);
      vig.addColorStop(0, "rgba(0,0,0,0)");
      vig.addColorStop(1, "rgba(0,0,0,0.42)");
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);

      // Live atmospheric FX
      if (sc.fx === "rain") {
        ctx.strokeStyle = "rgba(218,240,255,0.42)";
        ctx.lineWidth = Math.max(1, w / 860);
        for (let i = 0; i < 60; i++) {
          const rx = (((i * 61 - clock * 210) % (w + 60)) + w + 60) % (w + 60) - 30;
          const ry = ((i * 97 + clock * 540) % (h + 40)) - 20;
          ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 8, ry + 26); ctx.stroke();
        }
      } else if (sc.fx === "fireflies") {
        for (let i = 0; i < 18; i++) {
          const fx = ((i * 89 + Math.sin(clock * 0.7 + i) * 32) % w + w) % w;
          const fy = ((i * 53 + Math.cos(clock * 0.9 + i * 2) * 24) % (h * 0.85)) + h * 0.08;
          const a = 0.25 + 0.75 * Math.pow(Math.abs(Math.sin(clock * 1.9 + i)), 2);
          drawHalo(ctx, fx, fy, (8 + a * 12) * (w / 960), 255, 224, 130, a * 0.52);
        }
      } else if (sc.fx === "petals") {
        for (let i = 0; i < 24; i++) {
          const px = ((i * 77 + clock * 38 + Math.sin(clock * 1.5 + i) * 28) % (w + 30)) - 15;
          const py = ((i * 59 + clock * 28) % (h + 24)) - 12;
          ctx.save();
          ctx.translate(px, py); ctx.rotate(clock * 1.2 + i);
          ctx.fillStyle = i % 2 === 0 ? "rgba(255,204,220,0.82)" : "rgba(255,240,245,0.86)";
          ctx.beginPath(); ctx.ellipse(0, 0, 5 * (w / 960), 2.8 * (w / 960), 0, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
      } else if (sc.fx === "sunbeams") {
        for (let i = 0; i < 3; i++) {
          const sh = Math.sin(clock * 0.55 + i) * w * 0.04;
          const gr = ctx.createLinearGradient(w * (0.14 + i * 0.22) + sh, 0, w * (0.44 + i * 0.22) + sh, h);
          gr.addColorStop(0, "rgba(255,242,190,0.16)");
          gr.addColorStop(1, "rgba(255,242,190,0)");
          ctx.fillStyle = gr;
          ctx.beginPath();
          ctx.moveTo(w * (0.12 + i * 0.22) + sh, 0);
          ctx.lineTo(w * (0.24 + i * 0.22) + sh, 0);
          ctx.lineTo(w * (0.60 + i * 0.22) + sh, h);
          ctx.lineTo(w * (0.38 + i * 0.22) + sh, h);
          ctx.closePath(); ctx.fill();
        }
      }
      ctx.restore();
    };

    const drawCaption = (ctx: CanvasRenderingContext2D, text: string, speaker: string, w: number, h: number) => {
      if (captionStyle === "none" || !text.trim()) return;
      ctx.save();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const display = speaker && speaker !== "NARRATOR" ? `${speaker}: ${text}` : text;
      const fontSize = Math.round(aspect === "9:16" ? w * 0.048 : h * 0.05);
      const font = `${captionStyle === "bold" ? "800" : "600"} ${fontSize}px system-ui, -apple-system, sans-serif`;
      ctx.font = font;

      const words = display.split(/\s+/);
      const lines: string[] = [];
      let cur = "";
      for (const wd of words) {
        const test = cur ? `${cur} ${wd}` : wd;
        if (ctx.measureText(test).width > w * 0.82 && cur) { lines.push(cur); cur = wd; }
        else cur = test;
      }
      if (cur) lines.push(cur);
      const clamped = lines.slice(0, 3);
      const lh = fontSize * 1.3;

      if (captionStyle === "cinema") {
        const bg = ctx.createLinearGradient(0, h - clamped.length * lh - h * 0.16, 0, h);
        bg.addColorStop(0, "rgba(0,0,0,0)");
        bg.addColorStop(1, "rgba(0,0,0,0.72)");
        ctx.fillStyle = bg;
        ctx.fillRect(0, h - clamped.length * lh - h * 0.16, w, clamped.length * lh + h * 0.16);
        ctx.fillStyle = "#ffffff";
        ctx.shadowColor = "rgba(0,0,0,0.8)";
        ctx.shadowBlur = 10;
        clamped.forEach((ln, i) => ctx.fillText(ln, w / 2, h - h * 0.075 - (clamped.length - 1 - i) * lh));
      } else if (captionStyle === "bold") {
        const baseY = aspect === "9:16" ? h * 0.72 : h * 0.78;
        clamped.forEach((ln, i) => {
          const y = baseY - (clamped.length - 1 - i) * lh;
          const tw = ctx.measureText(ln).width;
          ctx.fillStyle = "rgba(8,12,32,0.82)";
          ctx.beginPath();
          ctx.roundRect(w / 2 - tw / 2 - 16, y - fontSize * 0.62, tw + 32, fontSize * 1.24, 12);
          ctx.fill();
          ctx.fillStyle = i === clamped.length - 1 ? "#fbbf24" : "#ffffff";
          ctx.fillText(ln, w / 2, y);
        });
      } else {
        ctx.fillStyle = "rgba(0,0,0,0.28)";
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = "#ffffff";
        ctx.shadowColor = "rgba(0,0,0,0.7)";
        ctx.shadowBlur = 12;
        clamped.forEach((ln, i) => ctx.fillText(ln, w / 2, h / 2 - ((clamped.length - 1) * lh) / 2 + i * lh));
      }
      ctx.restore();
    };

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const clock = now / 1000;

      if (isPlaying) {
        setPlayhead((prev) => {
          const next = prev + dt;
          if (next >= totalSec) {
            if (!exporting) {
              setIsPlaying(false);
              stopSpeech();
              setAmbient(false);
            }
            return 0;
          }
          const cur = sceneAt(next);
          if (cur.idx !== lastSpokenRef.current && !exporting) {
            lastSpokenRef.current = cur.idx;
            setSelectedIdx(cur.idx);
            speakLine(cur.scene.text);
          }
          return next;
        });
      }

      const canvas = canvasRef.current;
      if (canvas && scenes.length) {
        const ctx = canvas.getContext("2d");
        if (ctx) {
          const w = canvas.width, h = canvas.height;
          ctx.clearRect(0, 0, w, h);
          const cur = sceneAt(playhead);
          const trans = 0.6;
          const timeLeft = cur.scene.durationSec - cur.localT;
          if (cur.idx + 1 < scenes.length && timeLeft < trans && isPlaying) {
            const tp = 1 - timeLeft / trans;
            drawScene(ctx, cur.scene, w, h, cur.progress, 1, clock);
            drawScene(ctx, scenes[cur.idx + 1], w, h, 0.02, tp, clock);
          } else {
            drawScene(ctx, cur.scene, w, h, isPlaying ? cur.progress : 0.25 + 0.1 * Math.sin(clock * 0.4), 1, clock);
          }
          drawCaption(ctx, cur.scene.text, cur.scene.speaker, w, h);
        }
      }
      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [isPlaying, playhead, scenes, aspect, captionStyle, sceneAt, totalSec, speakLine, stopSpeech, setAmbient, exporting]);

  const togglePlay = () => {
    const next = !isPlaying;
    setIsPlaying(next);
    if (next) {
      ensureAudio();
      setAmbient(true);
      const cur = sceneAt(playhead);
      lastSpokenRef.current = cur.idx;
      speakLine(cur.scene.text);
    } else {
      stopSpeech();
      setAmbient(false);
    }
  };

  const jumpToScene = (idx: number) => {
    const clamped = Math.max(0, Math.min(scenes.length - 1, idx));
    setSelectedIdx(clamped);
    let acc = 0;
    for (let i = 0; i < clamped; i++) acc += scenes[i].durationSec;
    setPlayhead(acc);
    lastSpokenRef.current = clamped;
  };

  const handleBuildVideo = async () => {
    setBuilding(true);
    try {
      // First try real AI Story Generator if configured on server (never fails ugly!)
      const projRes = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: title || "My AI Video", language, aspectRatio: aspect, visualStyle: style }),
      });
      if (projRes.ok) {
        const pData = await projRes.json();
        const storyRes = await fetch("/api/story", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            projectId: pData.project.id,
            mode: "ai",
            title: title || "My AI Video",
            language,
            durationSec: 30,
            genre: "Cinematic",
            audience: "YouTube",
            moral: "",
            characterIds: selectedCast,
            rawScript: promptBox,
          }),
        });
        if (storyRes.ok) {
          const sData = await storyRes.json();
          const built: StudioScene[] = sData.project.scenes.map((sc: { id: string; description: string; imageUrl?: string; durationSec: number; dialogues: Array<{ speaker: string; text: string }> }, idx: number) => ({
            id: sc.id,
            speaker: sc.dialogues?.[0]?.speaker || "NARRATOR",
            text: sc.dialogues?.map((d) => d.text).join(" ") || sc.description,
            backdrop: sc.imageUrl || BACKDROPS[idx % BACKDROPS.length].url,
            durationSec: sc.durationSec || 5,
            motion: MOTIONS[idx % MOTIONS.length],
            fx: BACKDROPS[idx % BACKDROPS.length].fx,
            grade: BACKDROPS[idx % BACKDROPS.length].grade,
            prompt: sc.description,
          }));
          setScenes(built);
          setSelectedIdx(0);
          setPlayhead(0);
          showToast(`✨ AI created ${built.length} scenes!`);
          return;
        }
      }
      // Seamless instant ₹0 fallback (zero scary errors!)
      const built = buildScenesFromText(promptBox, style);
      setScenes(built);
      setSelectedIdx(0);
      setPlayhead(0);
      showToast(`✨ Built ${built.length} animated scenes — press Play!`);
    } catch {
      const built = buildScenesFromText(promptBox, style);
      setScenes(built);
      setSelectedIdx(0);
      setPlayhead(0);
      showToast(`✨ Built ${built.length} animated scenes — press Play!`);
    } finally {
      setBuilding(false);
    }
  };

  const handleUpload = (file: File) => {
    const url = URL.createObjectURL(file);
    const isVideo = file.type.startsWith("video/");
    if (isVideo) {
      const vid = document.createElement("video");
      vid.src = url; vid.muted = true; vid.loop = true; vid.playsInline = true;
      void vid.play().catch(() => {});
      mediaCache.current[url] = vid;
    } else {
      const im = new Image();
      im.src = url;
      mediaCache.current[url] = im;
    }
    setScenes((prev) =>
      prev.map((s, i) => (i === selectedIdx ? { ...s, backdrop: url, customType: isVideo ? "video" : "img", customFile: file } : s))
    );
    showToast(`Added ${file.name} to Scene ${selectedIdx + 1}`);
  };

  const updateActive = (patch: Partial<StudioScene>) => {
    setScenes((prev) => prev.map((s, i) => (i === selectedIdx ? { ...s, ...patch } : s)));
  };

  const handleDownloadVideo = async () => {
    if (exporting) return;
    const canvas = canvasRef.current;
    if (!canvas || !("MediaRecorder" in window) || !canvas.captureStream) {
      showToast("Video export not supported in this browser.");
      return;
    }
    stopSpeech();
    ensureAudio();
    setAmbient(true);
    setExporting(true);
    setExportPct(0);
    setExportText("Recording your video...");
    setPlayhead(0);
    setIsPlaying(true);

    const stream = canvas.captureStream(30);
    if (soundOn && ambientDestRef.current) {
      ambientDestRef.current.stream.getAudioTracks().forEach((tr) => stream.addTrack(tr));
    }
    const preferredMimes = [
      { mime: "video/mp4;codecs=avc1.42E01E,mp4a.40.2", ext: "mp4", type: "video/mp4" },
      { mime: "video/mp4", ext: "mp4", type: "video/mp4" },
      { mime: "video/webm;codecs=vp9,opus", ext: "webm", type: "video/webm" },
      { mime: "video/webm;codecs=vp8,opus", ext: "webm", type: "video/webm" },
      { mime: "video/webm", ext: "webm", type: "video/webm" },
    ];
    const picked = preferredMimes.find((m) => MediaRecorder.isTypeSupported(m.mime));
    const rec = picked
      ? new MediaRecorder(stream, { mimeType: picked.mime, videoBitsPerSecond: 4000000 })
      : new MediaRecorder(stream);
    const outExt = picked?.ext || "webm";
    const outType = picked?.type || "video/webm";
    const chunks: BlobPart[] = [];
    rec.ondataavailable = (ev) => { if (ev.data.size > 0) chunks.push(ev.data); };
    rec.onstop = () => {
      setExporting(false);
      setIsPlaying(false);
      setAmbient(false);
      setExportPct(100);
      const blob = new Blob(chunks, { type: outType });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `${(title || "pixel-paradise-video").toLowerCase().replace(/\s+/g, "-")}.${outExt}`;
      a.click();
      showToast(`🎉 Video downloaded as .${outExt}!`);
    };

    rec.start(200);
    const startMs = Date.now();
    const timer = window.setInterval(() => {
      const elapsed = (Date.now() - startMs) / 1000;
      const pct = Math.min(99, Math.round((elapsed / totalSec) * 100));
      setExportPct(pct);
      if (elapsed >= totalSec + 0.1) {
        window.clearInterval(timer);
        if (rec.state === "recording") rec.stop();
      }
    }, 120);
  };

  const handleServerMp4 = async () => {
    if (exporting) return;
    setExporting(true);
    setExportPct(5);
    setExportText("Preparing scenes for MP4...");
    try {
      const pRes = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, aspectRatio: aspect, visualStyle: style, language }),
      });
      if (!pRes.ok) throw new Error("Could not create export project");
      const pData = await pRes.json();
      const projectId = pData.project.id as string;

      const scenePayload = scenes.map((sc, i) => ({
        id: `exp-sc-${i}`,
        position: i,
        title: `Scene ${i + 1}`,
        description: sc.text,
        background: sc.text,
        cameraDirection: sc.motion,
        sfxSuggestion: "",
        durationSec: sc.durationSec,
        expression: "friendly",
        characterIds: [],
        imageUrl: sc.backdrop.startsWith("/demo/") ? sc.backdrop : "/demo/coral-pier.jpg",
        musicVolume: 0.25,
        sfxVolume: 0.5,
        sfxStartSec: 0,
        dialogues: [{ id: `d-${i}`, speaker: sc.speaker, text: sc.text }],
      }));
      await fetch("/api/scenes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId, action: "replace_all", scenes: scenePayload }),
      });

      // Upload any user-added photos or MP4/WebM clips so FFmpeg includes them
      for (let i = 0; i < scenes.length; i++) {
        const sc = scenes[i];
        if (!sc.customFile) continue;
        setExportText(`Uploading Scene ${i + 1} media...`);
        const fd = new FormData();
        fd.append("file", sc.customFile);
        fd.append("projectId", projectId);
        fd.append("sceneId", `exp-sc-${i}`);
        const endpoint = sc.customType === "video" ? "/api/videos/upload" : "/api/images/upload";
        const upRes = await fetch(endpoint, { method: "POST", body: fd });
        if (!upRes.ok) throw new Error(`Failed uploading media for Scene ${i + 1}`);
      }

      setExportPct(15);
      setExportText("Rendering HD MP4 with FFmpeg...");
      const eRes = await fetch("/api/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId, resolution: "720p", includeFades: true, allowStillFallback: true }),
      });
      const eData = await eRes.json();
      if (!eRes.ok) throw new Error(eData.error || "MP4 export failed");

      const jobId = eData.job.id;
      for (let i = 0; i < 60; i++) {
        await new Promise((r) => setTimeout(r, 1500));
        const st = await (await fetch(`/api/export/${jobId}`)).json();
        setExportPct(Math.max(15, st.job.progress || 20));
        if (st.job.status === "completed" && st.job.outputUrl) {
          const a = document.createElement("a");
          a.href = st.job.outputUrl;
          a.download = `${(title || "pixel-paradise").toLowerCase().replace(/\s+/g, "-")}.mp4`;
          a.click();
          showToast("🎉 HD MP4 downloaded!");
          return;
        }
        if (st.job.status === "failed") throw new Error(st.job.errorMessage || "Export failed");
      }
      throw new Error("MP4 render timed out — switching to browser export.");
    } catch {
      showToast("Switching to instant browser export...");
      setExporting(false);
      void handleDownloadVideo();
      return;
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="min-h-screen sm:h-screen sm:overflow-hidden flex flex-col text-slate-100">
      {/* Slim Canva-Style Top Bar */}
      <header className="h-14 px-3 sm:px-5 border-b border-[#252b54] bg-[#0b0e23]/90 backdrop-blur-xl flex items-center justify-between gap-2 sticky top-0 z-30">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => setDrawerOpen((v) => !v)}
            className="lg:hidden p-2 rounded-lg border border-[#2c3364] text-slate-200"
            aria-label="Toggle tools panel"
          >
            {drawerOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center pp-brand-glow shrink-0"
            style={{ background: "linear-gradient(135deg,#7c3aed,#ec4899,#06b6d4)" }}
          >
            <Clapperboard className="w-4 h-4 text-white" />
          </div>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            aria-label="Video title"
            className="bg-transparent font-bold text-sm text-white focus:outline-none focus:bg-[#141836] px-2 py-1 rounded-lg w-32 sm:w-52 truncate"
          />
        </div>

        {/* Center Format Toggle */}
        <div className="hidden sm:flex items-center gap-1 p-1 rounded-full bg-[#111530] border border-[#282f5e] text-xs font-medium">
          <button
            type="button"
            onClick={() => setAspect("16:9")}
            className={`px-3 py-1 rounded-full transition ${aspect === "16:9" ? "bg-violet-600 text-white" : "text-slate-400 hover:text-white"}`}
          >
            16:9 YouTube
          </button>
          <button
            type="button"
            onClick={() => setAspect("9:16")}
            className={`px-3 py-1 rounded-full transition ${aspect === "9:16" ? "bg-violet-600 text-white" : "text-slate-400 hover:text-white"}`}
          >
            9:16 Reels
          </button>
        </div>

        {/* Right Primary Actions */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="relative hidden md:block">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="studio-btn-secondary py-1.5 px-3 text-xs"
            >
              <LayoutGrid className="w-3.5 h-3.5" /> More
            </button>
            {mobileMenuOpen && (
              <div className="absolute right-0 mt-2 w-48 studio-card rounded-xl p-1.5 shadow-2xl z-50 text-xs">
                <Link href="/dashboard" className="block px-3 py-2 rounded-lg hover:bg-[#1f254f]">All Projects</Link>
                <Link href="/characters" className="block px-3 py-2 rounded-lg hover:bg-[#1f254f]">Characters</Link>
                <Link href="/login" className="block px-3 py-2 rounded-lg hover:bg-[#1f254f]">Login / Account</Link>
                <Link href="/settings" className="block px-3 py-2 rounded-lg hover:bg-[#1f254f]">API Settings</Link>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={togglePlay}
            className="studio-btn-secondary py-1.5 px-3 text-xs hidden sm:inline-flex"
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {isPlaying ? "Pause" : "Preview"}
          </button>
          <button
            type="button"
            disabled={exporting}
            onClick={() => void handleServerMp4()}
            className="studio-btn-primary py-1.5 px-3.5 text-xs whitespace-nowrap"
          >
            {exporting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
            {exporting ? `${exportPct}%` : "Download MP4"}
          </button>
        </div>
      </header>

      {/* Main Canva Workspace: Left Icon Rail + Drawer | Center Canvas + Filmstrip */}
      <div className="flex-1 flex min-h-0 relative">
        {/* Compact Icon Rail */}
        <aside className="hidden sm:flex flex-col items-center gap-2 py-3 w-16 border-r border-[#232952] bg-[#090c20] shrink-0">
          {(
            [
              { id: "create", label: "Create", icon: Wand2 },
              { id: "backgrounds", label: "Scenes", icon: ImageIcon },
              { id: "text", label: "Text", icon: Type },
              { id: "audio", label: "Audio", icon: Mic },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => { setLeftTab(id); setDrawerOpen(true); }}
              className={`w-12 h-12 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition ${
                leftTab === id && drawerOpen
                  ? "bg-violet-600/35 text-white border border-violet-400/50"
                  : "text-slate-400 hover:bg-[#161b3d] hover:text-white"
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </aside>

        {/* Left Drawer */}
        {drawerOpen && (
          <aside className="w-full sm:w-80 border-r border-[#232952] bg-[#0d1129]/95 backdrop-blur-md p-4 overflow-y-auto shrink-0 z-20 absolute sm:static inset-0 sm:inset-auto space-y-4">
            {/* Mobile Tab Switcher */}
            <div className="flex sm:hidden gap-1 pb-2 border-b border-[#252b54]">
              {(["create", "backgrounds", "text", "audio"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setLeftTab(t)}
                  className={`flex-1 py-1.5 rounded-lg text-xs capitalize ${leftTab === t ? "bg-violet-600 text-white" : "text-slate-400"}`}
                >
                  {t}
                </button>
              ))}
            </div>

            {leftTab === "create" && (
              <div className="space-y-3.5">
                <div>
                  <h2 className="text-sm font-bold text-white flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-fuchsia-300" />
                    Describe your video
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Write your idea or script in one box — we build every scene automatically.
                  </p>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {QUICK_IDEAS.map((q) => (
                    <button
                      key={q.label}
                      type="button"
                      onClick={() => {
                        setPromptBox(q.text);
                        setStyle(q.style);
                        setLanguage(q.lang);
                        setTitle(q.label);
                        const built = buildScenesFromText(q.text, q.style);
                        setScenes(built);
                        setSelectedIdx(0);
                        setPlayhead(0);
                        showToast(`Loaded "${q.label}"`);
                      }}
                      className="px-2.5 py-1 rounded-full text-xs border border-[#2c3364] bg-[#131838] text-slate-200 hover:border-violet-400 transition"
                    >
                      {q.label}
                    </button>
                  ))}
                </div>

                <textarea
                  value={promptBox}
                  onChange={(e) => setPromptBox(e.target.value)}
                  rows={6}
                  placeholder="Describe your video or paste your script (English or Telugu)..."
                  className="studio-input text-xs sm:text-sm leading-relaxed"
                />

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <label className="space-y-1 text-slate-400">
                    <span>Style</span>
                    <select value={style} onChange={(e) => setStyle(e.target.value as VisualStyle)} className="studio-input text-xs py-1.5">
                      <option value="photorealistic">Realistic 35mm</option>
                      <option value="3d_cartoon">3D Cartoon</option>
                      <option value="anime_cinematic">Anime Film</option>
                      <option value="2d_storybook">Storybook</option>
                    </select>
                  </label>
                  <label className="space-y-1 text-slate-400">
                    <span>Language</span>
                    <select value={language} onChange={(e) => setLanguage(e.target.value as LanguageCode)} className="studio-input text-xs py-1.5">
                      <option value="english">English</option>
                      <option value="telugu">Telugu</option>
                      <option value="english_telugu">EN + Telugu</option>
                    </select>
                  </label>
                </div>

                <div className="space-y-1.5">
                  <span className="text-xs text-slate-400">Optional Characters</span>
                  <div className="flex flex-wrap gap-1.5">
                    {CAST.map((c) => {
                      const on = selectedCast.includes(c.id);
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => setSelectedCast((p) => (on ? p.filter((x) => x !== c.id) : [...p, c.id]))}
                          className={`px-2.5 py-1 rounded-full text-xs border transition ${on ? "bg-violet-600/40 border-violet-400 text-white" : "bg-[#111530] border-[#2b3262] text-slate-300"}`}
                        >
                          {c.name}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={building}
                  onClick={() => { void handleBuildVideo(); if (window.innerWidth < 640) setDrawerOpen(false); }}
                  className="studio-btn-primary w-full py-3"
                >
                  {building ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                  {building ? "Building Video..." : "Build My Video"}
                </button>
              </div>
            )}

            {leftTab === "backgrounds" && (
              <div className="space-y-3.5">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold text-white">Scene Background</h2>
                  <label className="cursor-pointer text-xs font-semibold text-violet-300 hover:underline flex items-center gap-1">
                    <Upload className="w-3.5 h-3.5" /> Upload
                    <input type="file" accept="image/*,video/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) handleUpload(f); e.target.value = ""; }} />
                  </label>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {BACKDROPS.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => { updateActive({ backdrop: b.url, fx: b.fx, grade: b.grade, customType: undefined, customFile: undefined }); showToast(`Applied ${b.label}`); }}
                      className={`rounded-xl overflow-hidden border-2 transition hover:scale-[1.03] ${activeScene?.backdrop === b.url ? "border-violet-400" : "border-transparent"}`}
                    >
                      <div className="aspect-[16/10] relative">
                        <img src={b.url} alt={b.label} className="w-full h-full object-cover" />
                      </div>
                      <div className="text-[11px] py-1 bg-[#141836] text-slate-200">{b.label}</div>
                    </button>
                  ))}
                </div>

                {activeScene && (
                  <div className="space-y-2.5 pt-3 border-t border-[#252b54] text-xs">
                    <label className="block space-y-1 text-slate-400">
                      <span>Camera Move</span>
                      <select value={activeScene.motion} onChange={(e) => updateActive({ motion: e.target.value as MotionType })} className="studio-input text-xs py-1.5">
                        <option value="zoomIn">Slow Push In</option>
                        <option value="zoomOut">Pull Back</option>
                        <option value="panRight">Pan Right</option>
                        <option value="panLeft">Pan Left</option>
                        <option value="tiltUp">Tilt Up</option>
                      </select>
                    </label>
                    <label className="block space-y-1 text-slate-400">
                      <span>Weather / Effect</span>
                      <select value={activeScene.fx} onChange={(e) => updateActive({ fx: e.target.value as FxType })} className="studio-input text-xs py-1.5">
                        <option value="sunbeams">Golden Sunbeams</option>
                        <option value="rain">Rain Showers</option>
                        <option value="fireflies">Warm Bokeh / Fireflies</option>
                        <option value="petals">Drifting Petals</option>
                        <option value="clear">Clean Clear</option>
                      </select>
                    </label>
                    <label className="block space-y-1 text-slate-400">
                      <span>Color Look</span>
                      <select value={activeScene.grade} onChange={(e) => updateActive({ grade: e.target.value as GradeType })} className="studio-input text-xs py-1.5">
                        {Object.entries(GRADES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                      </select>
                    </label>
                    <button
                      type="button"
                      onClick={async () => {
                        try { await navigator.clipboard.writeText(activeScene.prompt); showToast("Copied AI video prompt!"); } catch { showToast("Prompt ready"); }
                      }}
                      className="studio-btn-secondary w-full text-xs py-2"
                    >
                      <Copy className="w-3.5 h-3.5" /> Copy AI Prompt
                    </button>
                  </div>
                )}
              </div>
            )}

            {leftTab === "text" && activeScene && (
              <div className="space-y-3.5">
                <h2 className="text-sm font-bold text-white">Captions &amp; Text</h2>
                <div className="grid grid-cols-2 gap-1.5 text-xs">
                  {(["cinema", "bold", "minimal", "none"] as CaptionStyle[]).map((cs) => (
                    <button
                      key={cs}
                      type="button"
                      onClick={() => setCaptionStyle(cs)}
                      className={`py-2 rounded-xl border capitalize transition ${captionStyle === cs ? "bg-violet-600/35 border-violet-400 text-white" : "bg-[#111530] border-[#2c3364] text-slate-300"}`}
                    >
                      {cs === "bold" ? "Reels Pop" : cs}
                    </button>
                  ))}
                </div>
                <label className="block space-y-1 text-xs text-slate-400">
                  <span>Speaker Label</span>
                  <input value={activeScene.speaker} onChange={(e) => updateActive({ speaker: e.target.value.toUpperCase() })} className="studio-input text-xs" />
                </label>
                <label className="block space-y-1 text-xs text-slate-400">
                  <span>Scene Caption / Voice Line</span>
                  <textarea rows={4} value={activeScene.text} onChange={(e) => updateActive({ text: e.target.value })} className="studio-input text-sm" />
                </label>
                <label className="block space-y-1 text-xs text-slate-400">
                  <span>Scene Length: {activeScene.durationSec}s</span>
                  <input type="range" min={3} max={12} step={0.5} value={activeScene.durationSec} onChange={(e) => updateActive({ durationSec: Number(e.target.value) })} className="w-full accent-violet-500" />
                </label>
              </div>
            )}

            {leftTab === "audio" && (
              <div className="space-y-3.5">
                <h2 className="text-sm font-bold text-white">Voice &amp; Sound</h2>
                <button
                  type="button"
                  onClick={() => { setVoiceOn((v) => !v); if (voiceOn) stopSpeech(); }}
                  className={`w-full py-2.5 px-3 rounded-xl border text-xs font-semibold flex items-center justify-between transition ${voiceOn ? "bg-violet-600/30 border-violet-400 text-white" : "bg-[#111530] border-[#2c3364] text-slate-400"}`}
                >
                  <span className="flex items-center gap-2"><Mic className="w-4 h-4" /> Voiceover Narration</span>
                  <span>{voiceOn ? "ON" : "OFF"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => { setSoundOn((v) => !v); setAmbient(!soundOn && isPlaying); }}
                  className={`w-full py-2.5 px-3 rounded-xl border text-xs font-semibold flex items-center justify-between transition ${soundOn ? "bg-cyan-600/25 border-cyan-400 text-white" : "bg-[#111530] border-[#2c3364] text-slate-400"}`}
                >
                  <span className="flex items-center gap-2">{soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />} Ambient Soundscape</span>
                  <span>{soundOn ? "ON" : "OFF"}</span>
                </button>
                <p className="text-xs text-slate-400 leading-relaxed">
                  English &amp; Telugu lines are spoken automatically during preview using your browser&apos;s voices (₹0). Upload custom music anytime in <Link href="/library" prefetch={false} className="text-violet-300 underline">Music &amp; SFX</Link>.
                </p>
                {activeScene && (
                  <button type="button" onClick={() => speakLine(activeScene.text)} className="studio-btn-secondary w-full text-xs">
                    <Play className="w-3.5 h-3.5" /> Test Current Scene Voice
                  </button>
                )}
              </div>
            )}
          </aside>
        )}

        {/* Center Stage + Bottom Canva Timeline */}
        <section className="flex-1 min-w-0 flex flex-col justify-between p-3 sm:p-5 gap-4 overflow-hidden">
          {/* Live Canvas Preview */}
          <div className="flex-1 flex flex-col items-center justify-center gap-3 min-h-[260px]">
            <div className="relative flex items-center justify-center rounded-2xl overflow-hidden border border-[#2d3468] bg-[#050814] shadow-2xl max-w-full">
              <canvas
                ref={canvasRef}
                width={aspect === "9:16" ? 540 : 960}
                height={aspect === "9:16" ? 960 : 540}
                className="block max-w-full max-h-[52vh] cursor-pointer"
                style={{ aspectRatio: aspect === "9:16" ? "9 / 16" : "16 / 9" }}
                onClick={togglePlay}
              />
              {exporting && (
                <div className="absolute inset-0 bg-black/65 backdrop-blur-sm flex flex-col items-center justify-center gap-3 text-white p-4">
                  <Loader2 className="w-7 h-7 animate-spin text-fuchsia-400" />
                  <div className="text-sm font-semibold">{exportText} ({exportPct}%)</div>
                  <div className="w-56 h-2 rounded-full bg-white/15 overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-violet-500 to-pink-500 transition-all" style={{ width: `${exportPct}%` }} />
                  </div>
                </div>
              )}
            </div>

            {/* Playback Bar */}
            <div className="w-full max-w-2xl flex items-center gap-3 studio-card px-4 py-2 rounded-full">
              <button type="button" onClick={() => jumpToScene(selectedIdx - 1)} className="text-slate-300 hover:text-white"><SkipBack className="w-4 h-4" /></button>
              <button type="button" onClick={togglePlay} className="w-8 h-8 rounded-full bg-gradient-to-r from-violet-600 to-pink-500 text-white flex items-center justify-center shrink-0">
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
              </button>
              <button type="button" onClick={() => jumpToScene(selectedIdx + 1)} className="text-slate-300 hover:text-white"><SkipForward className="w-4 h-4" /></button>
              <span className="text-xs font-mono tabular-nums text-slate-300 w-10">{fmt(playhead)}</span>
              <input
                type="range"
                min={0}
                max={1000}
                value={Math.round((playhead / totalSec) * 1000)}
                onChange={(e) => setPlayhead((Number(e.target.value) / 1000) * totalSec)}
                className="flex-1 accent-violet-500"
              />
              <span className="text-xs font-mono tabular-nums text-slate-400 w-10 text-right">{fmt(totalSec)}</span>
            </div>
          </div>

          {/* Canva-Style Bottom Filmstrip Timeline */}
          <div className="studio-card rounded-2xl p-3 space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs px-1">
              <div className="flex items-center gap-2 font-semibold text-white">
                <Layers className="w-3.5 h-3.5 text-violet-300" />
                Scenes ({scenes.length})
              </div>
              <div className="flex items-center gap-1">
                <button type="button" onClick={() => { if (selectedIdx > 0) { const copy = [...scenes]; [copy[selectedIdx - 1], copy[selectedIdx]] = [copy[selectedIdx], copy[selectedIdx - 1]]; setScenes(copy); setSelectedIdx(selectedIdx - 1); } }} className="p-1.5 rounded-lg hover:bg-[#1e244d] text-slate-300" title="Move left"><ChevronLeft className="w-3.5 h-3.5" /></button>
                <button type="button" onClick={() => { if (selectedIdx < scenes.length - 1) { const copy = [...scenes]; [copy[selectedIdx + 1], copy[selectedIdx]] = [copy[selectedIdx], copy[selectedIdx + 1]]; setScenes(copy); setSelectedIdx(selectedIdx + 1); } }} className="p-1.5 rounded-lg hover:bg-[#1e244d] text-slate-300" title="Move right"><ChevronRight className="w-3.5 h-3.5" /></button>
                <button type="button" onClick={() => { const copy = [...scenes]; copy.splice(selectedIdx + 1, 0, { ...activeScene, id: `sc-${Date.now()}` }); setScenes(copy); setSelectedIdx(selectedIdx + 1); }} className="p-1.5 rounded-lg hover:bg-[#1e244d] text-slate-300" title="Duplicate scene"><CopyPlus className="w-3.5 h-3.5" /></button>
                <button type="button" onClick={() => { if (scenes.length <= 1) return; setScenes((p) => p.filter((_, i) => i !== selectedIdx)); setSelectedIdx(Math.max(0, selectedIdx - 1)); }} className="p-1.5 rounded-lg hover:bg-rose-950/40 text-rose-300" title="Delete scene"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            </div>

            <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
              {scenes.map((sc, i) => (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => jumpToScene(i)}
                  className={`shrink-0 w-36 rounded-xl overflow-hidden border-2 text-left transition hover:scale-[1.03] ${
                    i === selectedIdx ? "border-violet-400 shadow-lg shadow-violet-900/50" : "border-[#282f5c]"
                  }`}
                >
                  <div className="aspect-[16/9] relative bg-[#080c1f] overflow-hidden">
                    {sc.customType === "video" ? (
                      <div className="w-full h-full flex items-center justify-center text-[11px] font-mono text-cyan-300">VIDEO</div>
                    ) : (
                      <img src={sc.backdrop} alt="" className="w-full h-full object-cover" />
                    )}
                    <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-black/70 text-[10px] font-mono text-white">{i + 1}</span>
                    <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-black/70 text-[10px] font-mono text-white">{sc.durationSec}s</span>
                  </div>
                  <div className="px-2 py-1 text-[11px] text-slate-200 bg-[#10142e] truncate">{sc.text}</div>
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  const b = BACKDROPS[scenes.length % BACKDROPS.length];
                  setScenes((p) => [...p, { id: `sc-${Date.now()}`, speaker: "NARRATOR", text: "A new moment unfolds.", backdrop: b.url, durationSec: 5, motion: "zoomIn", fx: b.fx, grade: b.grade, prompt: b.label }]);
                  setSelectedIdx(scenes.length);
                }}
                className="shrink-0 w-24 h-[92px] rounded-xl border-2 border-dashed border-[#363e76] hover:border-violet-400 flex flex-col items-center justify-center gap-1 text-xs text-slate-400 hover:text-white transition"
              >
                <Plus className="w-5 h-5" />
                Add
              </button>
            </div>
          </div>
        </section>
      </div>

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-full bg-[#121636]/95 border border-violet-400/50 text-white px-4 py-2 text-xs font-semibold shadow-2xl animate-fade-in">
          {toast}
        </div>
      )}
    </div>
  );
}
