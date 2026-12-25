"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowDown,
  AtSign,
  CheckCircle2,
  ChevronDown,
  Clock,
  Film,
  Loader2,
  Menu,
  Play,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Upload,
  Video,
  X,
} from "lucide-react";
import type {
  AnimationEngine,
  AnimationMode,
  AspectRatio,
  CaptionStyle,
  CreationMode,
  LanguageCode,
  PipelineStage,
  Project,
  QualityPreset,
  ReferenceFollowOptions,
  ReferenceStrength,
  ReferenceVideoInfo,
  ThreeDDirection,
  VisualStyle,
} from "@/types/studio";

interface StoryOrb {
  id: string;
  label: string;
  image: string;
  size: "sm" | "md" | "lg";
  mode: CreationMode;
  animMode: AnimationMode;
  direction: ThreeDDirection;
  lang: LanguageCode;
  aspect: AspectRatio;
  creative?: string;
  prompt: string;
}

// 16 original 3D portrait & cinematic world orbs (8 left, 8 right on desktop — exact Cantina constellation!)
const STORY_ORBS: StoryOrb[] = [
  // LEFT 8
  {
    id: "firefly",
    label: "Flicker",
    image: "/orbs/firefly.jpg",
    size: "lg",
    mode: "description",
    animMode: "3d_cinematic",
    direction: "stylized_3d",
    lang: "english",
    aspect: "9:16",
    creative: "Magical moonlit 3D forest with soft purple & amber bioluminescence",
    prompt:
      "Title: The Little Firefly Who Was Afraid of the Dark\n\nScene 1:\nA tiny glowing firefly named Flicker hides behind a mossy leaf in a shimmering twilight forest.\nNarrator: Every night, Flicker wondered why his little light mattered in such a huge sky.\n\nScene 2:\nA lost baby owl peeks out from a hollow trunk as Flicker bravely lights the forest path home.",
  },
  {
    id: "cat",
    label: "Midnight Cat",
    image: "/orbs/cat.jpg",
    size: "sm",
    mode: "description",
    animMode: "3d_cinematic",
    direction: "stylized_3d",
    lang: "english",
    aspect: "9:16",
    creative: "Playful night-time spy caper",
    prompt:
      "At midnight, a cheeky ginger cat puts on tiny brass detective goggles and solves the mystery of the missing tuna on a moonlit city rooftop.",
  },
  {
    id: "ocean",
    label: "Reef Guide",
    image: "/orbs/ocean.jpg",
    size: "md",
    mode: "description",
    animMode: "3d_cinematic",
    direction: "realistic_3d",
    lang: "english",
    aspect: "16:9",
    creative: "Bioluminescent underwater adventure with dancing caustics",
    prompt:
      "A wise mosaic-shelled sea turtle guides glowing lanternfish through a sunlit coral canyon down into a mysterious twilight trench.",
  },
  {
    id: "robot",
    label: "Chef Bot",
    image: "/orbs/robot.jpg",
    size: "md",
    mode: "description",
    animMode: "3d_cinematic",
    direction: "kids_3d",
    lang: "english",
    aspect: "9:16",
    creative: "Warm cozy 3D kitchen comedy",
    prompt:
      "A tiny lavender-silver kitchen robot wearing a tilted chef hat learns to flip pancakes for a sleepy cat until one stack flies straight to the ceiling!",
  },
  {
    id: "lantern",
    label: "Lantern Market",
    image: "/orbs/lantern.jpg",
    size: "md",
    mode: "description",
    animMode: "3d_cinematic",
    direction: "adventure_3d",
    lang: "english",
    aspect: "16:9",
    creative: "Warm glowing floating-lantern night market",
    prompt:
      "Two friends race through a glowing riverside lantern market at dusk to return a runaway paper dragon before the midnight festival bell.",
  },
  {
    id: "trees",
    label: "Banyan Elder",
    image: "/orbs/trees.jpg",
    size: "lg",
    mode: "script",
    animMode: "2d",
    direction: "auto",
    lang: "english",
    aspect: "9:16",
    prompt:
      "Title: The Secret Life of Trees\n\nScene 1:\nA large cartoon tree with expressive eyes stands in a sunny forest.\nNarrator: Have you ever wondered how trees transport water and nutrients?\n\nScene 2:\nShow an animated cross-section cutaway of the roots underground and trunk with coloured arrows moving upward.\nNarrator: Inside every tree are tiny pathways called xylem that carry water up from the roots!",
  },
  {
    id: "cabin",
    label: "Whisper Cabin",
    image: "/orbs/cabin.jpg",
    size: "sm",
    mode: "description",
    animMode: "3d_cinematic",
    direction: "stylized_3d",
    lang: "english",
    aspect: "16:9",
    creative: "Cozy misty mountain twilight cabin",
    prompt:
      "Deep in the misty pine hills, a timber cabin lights up with glowing violet fireflies telling bedtime stories through its frosted windows.",
  },
  {
    id: "dino",
    label: "Fern Dino",
    image: "/orbs/dino.jpg",
    size: "lg",
    mode: "description",
    animMode: "3d_cinematic",
    direction: "adventure_3d",
    lang: "english",
    aspect: "16:9",
    creative: "Semi-realistic prehistoric adventure through misty fern valleys",
    prompt:
      "Title: Dawn of the Fern Valley\n\nScene 1:\nA cute young sauropod dinosaur crosses towering Cretaceous tree ferns as golden mist rises.\nNarrator: Millions of years ago, giant herds shaped ancient river valleys.\n\nScene 2:\nA feathered gliding creature dives down from a volcanic ridge to warn the herd.",
  },

  // RIGHT 8
  {
    id: "europa",
    label: "Europa Explorer",
    image: "/orbs/europa.jpg",
    size: "lg",
    mode: "description",
    animMode: "3d_cinematic",
    direction: "realistic_3d",
    lang: "english",
    aspect: "16:9",
    creative: "Dramatic space documentary with crisp orbital lighting",
    prompt:
      "Title: First Footsteps on Europa\n\nScene 1:\nWide establishing shot of an icy moon curving beneath a glowing sunlit planet in deep space.\nNarrator: Beneath miles of frozen crust lies one of the solar system's deepest hidden oceans.\n\nScene 2:\nAn astronaut lowers a compact glowing probe drone toward a sunlit canyon fissure.",
  },
  {
    id: "shrine",
    label: "Sakura Shrine",
    image: "/orbs/shrine.jpg",
    size: "sm",
    mode: "description",
    animMode: "3d_cinematic",
    direction: "fantasy_3d",
    lang: "english",
    aspect: "9:16",
    creative: "Dreamy floating cherry blossoms at twilight",
    prompt:
      "Under glowing cherry blossom arches at dusk, a tiny fox spirit discovers a chime that stops falling petals in mid-air.",
  },
  {
    id: "dragon",
    label: "Crystal Dragon",
    image: "/orbs/dragon.jpg",
    size: "lg",
    mode: "description",
    animMode: "3d_cinematic",
    direction: "fantasy_3d",
    lang: "english",
    aspect: "9:16",
    creative: "Enchanted rainy neon rooftop fantasy",
    prompt:
      "A tiny iridescent crystal dragon hovers above a neon rooftop bakery in the rain and accidentally toasts croissants with purple sparkles.",
  },
  {
    id: "telugu",
    label: "Diya Spirit",
    image: "/orbs/telugu.jpg",
    size: "md",
    mode: "script",
    animMode: "3d_cinematic",
    direction: "auto",
    lang: "english_telugu",
    aspect: "9:16",
    prompt:
      "Title: చెట్ల రహస్యం\nScene 1:\nA friendly glowing diya spirit floats through a twilight lane filled with festive lanterns.\nNarrator: చెట్లు నీటిని వేర్ల నుండి ఆకులకు ఎలా పంపిస్తాయో మీకు తెలుసా?\n\nScene 2:\nShow an underground cutaway of roots pulling shimmering water droplets upward.",
  },
  {
    id: "ancient",
    label: "Chronicler",
    image: "/orbs/ancient.jpg",
    size: "md",
    mode: "description",
    animMode: "3d_cinematic",
    direction: "adventure_3d",
    lang: "english",
    aspect: "16:9",
    creative: "Golden-hour historical wonder inside a carved sandstone library",
    prompt:
      "A young Indian chronicler holds a brass oil lamp inside an ancient sandstone temple library, revealing a hidden carved star map on the ceiling.",
  },
  {
    id: "body",
    label: "Inside Blood",
    image: "/orbs/body.jpg",
    size: "md",
    mode: "description",
    animMode: "realistic_explainer",
    direction: "scientific_3d",
    lang: "english",
    aspect: "9:16",
    creative: "Scientific visualization without talking characters",
    prompt:
      "Title: How Oxygen Travels in Blood\n\nScene 1:\nInside a translucent glowing artery, red blood cells glide smoothly through pulsing plasma currents.\nNarrator: With every heartbeat, billions of red blood cells deliver fresh oxygen to your body.",
  },
  {
    id: "lighthouse",
    label: "Tide Beacon",
    image: "/orbs/lighthouse.jpg",
    size: "sm",
    mode: "description",
    animMode: "3d_cinematic",
    direction: "stylized_3d",
    lang: "english",
    aspect: "16:9",
    creative: "Atmospheric ocean cliff lighthouse at twilight",
    prompt:
      "A lonely cliffside lighthouse sends a shimmering violet beam across stormy waves to guide a lost paper boat safely home.",
  },
  {
    id: "cascade",
    label: "Jade Cascade",
    image: "/orbs/cascade.jpg",
    size: "md",
    mode: "description",
    animMode: "3d_cinematic",
    direction: "adventure_3d",
    lang: "english",
    aspect: "9:16",
    creative: "Lush emerald waterfall canyon with rainbow mist",
    prompt:
      "At the heart of a glowing waterfall canyon, water droplets rise upward into floating sky islands illuminated by golden shafts of light.",
  },
];

const ROTATING_PHRASES = [
  { text: "a tiny brave firefly", orbId: "firefly" },
  { text: "first footsteps on Europa", orbId: "europa" },
  { text: "a dragon in the rain", orbId: "dragon" },
  { text: "a robot learning to cook", orbId: "robot" },
  { text: "your cat's secret life", orbId: "cat" },
  { text: "dinosaurs at dawn", orbId: "dino" },
  { text: "how trees drink water", orbId: "trees" },
  { text: "oxygen inside your blood", orbId: "body" },
];

const THREE_D_OPTIONS: Array<{ value: ThreeDDirection; label: string }> = [
  { value: "auto", label: "Auto" },
  { value: "stylized_3d", label: "Stylized 3D" },
  { value: "realistic_3d", label: "Realistic 3D" },
  { value: "kids_3d", label: "Children's 3D" },
  { value: "adventure_3d", label: "Adventure 3D" },
  { value: "fantasy_3d", label: "Fantasy 3D" },
  { value: "scientific_3d", label: "Scientific 3D" },
  { value: "preschool_3d", label: "Preschool 3D" },
];

const FOLLOW_LABELS: Array<[keyof ReferenceFollowOptions, string]> = [
  ["visualStyle", "Visual style"],
  ["characterMovement", "Character movement"],
  ["facialExpressions", "Facial expressions"],
  ["cameraAngles", "Camera angles"],
  ["sceneSequence", "Scene sequence"],
  ["timing", "Timing & pacing"],
  ["subtitleStyle", "Subtitle style"],
  ["background", "Background look"],
  ["originalDialogue", "Original dialogue"],
  ["replaceCharacters", "Replace characters"],
  ["createOriginalCharacters", "Create original characters"],
  ["educationalPresentation", "Educational diagrams"],
];

const FEATURED_SHOWS = [
  {
    id: "featured-europa",
    title: "Europa Horizon",
    creator: "pixel studio",
    badge: "E1",
    subtitle: "Beneath the Frozen Crust",
    duration: "0:58",
    accent: "rgba(56, 189, 248, 0.34)",
    accent2: "rgba(124, 58, 237, 0.25)",
    poster: "/shows/europa.jpg",
    orbId: "europa",
  },
  {
    id: "featured-firefly",
    title: "Flicker's Light",
    creator: "pixel studio",
    badge: "E1",
    subtitle: "Afraid of the Dark",
    duration: "0:45",
    accent: "rgba(168, 85, 247, 0.38)",
    accent2: "rgba(245, 158, 11, 0.22)",
    poster: "/shows/firefly.jpg",
    orbId: "firefly",
  },
  {
    id: "featured-dragon",
    title: "Midnight Bakery",
    creator: "pixel studio",
    badge: "E1",
    subtitle: "Purple Sparks in the Rain",
    duration: "0:52",
    accent: "rgba(236, 72, 153, 0.36)",
    accent2: "rgba(6, 182, 212, 0.24)",
    poster: "/shows/dragon.jpg",
    orbId: "dragon",
  },
  {
    id: "featured-trees",
    title: "Secret Life of Trees",
    creator: "pixel studio",
    badge: "E1",
    subtitle: "How Roots Lift Water",
    duration: "0:42",
    accent: "rgba(16, 185, 129, 0.3)",
    accent2: "rgba(124, 58, 237, 0.26)",
    poster: "/shows/trees.jpg",
    orbId: "trees",
  },
];

// Asymmetric 8-left + 8-right positions mirroring Cantina's constellation layout
const LEFT_ORB_POS = [
  "top-[11%] left-[14%]",
  "top-[20%] left-[4.5%]",
  "top-[28%] left-[10%]",
  "top-[46%] left-[5.5%]",
  "top-[56%] left-[12.5%]",
  "top-[64%] left-[4%]",
  "top-[74%] left-[11%]",
  "top-[78%] left-[2.5%]",
];
const RIGHT_ORB_POS = [
  "top-[15%] right-[13%]",
  "top-[12%] right-[3.5%]",
  "top-[31%] right-[9.5%]",
  "top-[38%] right-[3.5%]",
  "top-[54%] right-[4%]",
  "top-[61%] right-[11.5%]",
  "top-[73%] right-[12%]",
  "top-[77%] right-[3.5%]",
];

const ORB_SIZES: Record<StoryOrb["size"], string> = {
  sm: "w-11 h-11 xl:w-12 xl:h-12",
  md: "w-14 h-14 xl:w-[60px] xl:h-[60px]",
  lg: "w-[62px] h-[62px] xl:w-[72px] xl:h-[72px]",
};

function cleanShortTitle(raw: string, maxLen = 34): string {
  const cleaned = raw.replace(/^#+\s*/, "").replace(/^Scene\s+\d+\s*[—-]\s*/i, "").trim();
  if (cleaned.length <= maxLen) return cleaned;
  const cut = cleaned.slice(0, maxLen);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > 14 ? cut.slice(0, lastSpace) : cut).trim()}…`;
}

export function CreateHomeStudio() {
  const router = useRouter();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const showsRef = useRef<HTMLElement>(null);

  const [mobileMenu, setMobileMenu] = useState(false);
  const [phraseIdx, setPhraseIdx] = useState(0);
  const [styleOpen, setStyleOpen] = useState(false);
  const [castOpen, setCastOpen] = useState(false);
  const [showRefBox, setShowRefBox] = useState(false);

  const [mode, setMode] = useState<CreationMode>("description");
  const [animationMode, setAnimationMode] = useState<AnimationMode>("3d_cinematic");
  const [threeDDirection, setThreeDDirection] = useState<ThreeDDirection>("auto");
  const [creativeDirection, setCreativeDirection] = useState("");
  const [useExistingCharacters, setUseExistingCharacters] = useState(false);
  const [sourceCharacterProjectId, setSourceCharacterProjectId] = useState("");
  const [existingProjects, setExistingProjects] = useState<Project[]>([]);
  const [recentProjects, setRecentProjects] = useState<Project[]>([]);
  const [activeShowIdx, setActiveShowIdx] = useState(0);

  const [input, setInput] = useState("");
  const [visualStyle, setVisualStyle] = useState<VisualStyle>("auto");
  const [language, setLanguage] = useState<LanguageCode>("english");
  const [targetDurationSec, setTargetDurationSec] = useState<number>(0);
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>("9:16");
  const [quality] = useState<QualityPreset>("hd");
  const [subtitleStyle, setSubtitleStyle] = useState<CaptionStyle>("bold_outline");
  const [engine, setEngine] = useState<AnimationEngine>("generative_ai");

  const [refVideo, setRefVideo] = useState<ReferenceVideoInfo | null>(null);
  const [refUploading, setRefUploading] = useState(false);
  const [refError, setRefError] = useState("");
  const [refStrength, setRefStrength] = useState<ReferenceStrength>("medium");
  const [refFollow, setRefFollow] = useState<ReferenceFollowOptions>({
    visualStyle: true,
    characterMovement: true,
    facialExpressions: true,
    cameraAngles: true,
    sceneSequence: true,
    timing: true,
    subtitleStyle: true,
    background: false,
    originalDialogue: true,
    replaceCharacters: false,
    createOriginalCharacters: false,
    educationalPresentation: true,
  });

  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const [stages, setStages] = useState<PipelineStage[] | null>(null);
  const [createdProjectId, setCreatedProjectId] = useState<string | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => {
      setPhraseIdx((i) => (i + 1) % ROTATING_PHRASES.length);
    }, 3200);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    fetch("/api/projects")
      .then((r) => r.json())
      .then((d) => {
        const list = (d.projects || []) as Project[];
        setRecentProjects(list.slice(0, 6));
        const withChars = list.filter((p) => (p.projectCharacters || []).some((c) => c.archetype !== "narrator"));
        setExistingProjects(withChars);
        if (withChars[0]) setSourceCharacterProjectId((prev) => prev || withChars[0].id);
      })
      .catch(() => {});
  }, []);

  const applyOrb = (orb: StoryOrb) => {
    setInput(orb.prompt);
    setMode(orb.mode);
    setAnimationMode(orb.animMode);
    setThreeDDirection(orb.direction);
    setCreativeDirection(orb.creative || "");
    setLanguage(orb.lang);
    setAspectRatio(orb.aspect);
    setEngine(orb.animMode === "2d" ? "2d_scripted" : "generative_ai");
    setVisualStyle(orb.animMode === "2d" ? "2d_educational" : "auto");
    setError("");
    setCastOpen(false);
    textareaRef.current?.focus();
  };

  const handleUploadRef = async (file: File) => {
    setRefUploading(true);
    setRefError("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/reference/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed.");
      setRefVideo(data.reference);
      setMode("reference");
      if (data.reference.width && data.reference.height) {
        const isVert = data.reference.height > data.reference.width;
        setAspectRatio(isVert ? "9:16" : data.reference.width === data.reference.height ? "1:1" : "16:9");
      }
    } catch (err) {
      setRefError(err instanceof Error ? err.message : "Could not analyze reference video.");
    } finally {
      setRefUploading(false);
    }
  };

  const handleDeleteRef = async () => {
    if (!refVideo) return;
    await fetch("/api/reference/upload", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: refVideo.url }),
    }).catch(() => {});
    setRefVideo(null);
    setMode("description");
  };

  const handleGenerate = async () => {
    setError("");
    if (input.trim().length < 5) {
      setError("Describe your story or tap a floating character orb first.");
      textareaRef.current?.focus();
      return;
    }
    setCreating(true);
    try {
      const res = await fetch("/api/cartoon/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: refVideo ? "reference" : mode,
          input,
          animationMode,
          threeDDirection,
          creativeDirection,
          useExistingCharacters,
          sourceCharacterProjectId: useExistingCharacters ? sourceCharacterProjectId : undefined,
          visualStyle,
          language,
          targetDurationSec,
          aspectRatio,
          quality,
          subtitleStyle,
          engine,
          referenceVideo: refVideo,
          referenceStrength: refStrength,
          referenceFollow: refFollow,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not create video project.");
      setStages(data.pipelineStages || []);
      setCreatedProjectId(data.project.id);
      window.setTimeout(() => {
        router.push(`/studio/${data.project.id}`);
      }, 750);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setCreating(false);
    }
  };

  const cycleAspect = () => {
    setAspectRatio((a) => (a === "9:16" ? "16:9" : a === "16:9" ? "1:1" : "9:16"));
  };

  const cycleDuration = () => {
    const opts = [0, 15, 30, 60, 90, 120];
    const idx = opts.indexOf(targetDurationSec);
    setTargetDurationSec(opts[(idx + 1) % opts.length]);
  };

  const modeLabel =
    animationMode === "2d"
      ? "2D Cartoon"
      : animationMode === "realistic_explainer"
        ? "Realistic"
        : threeDDirection === "auto"
          ? "Auto"
          : THREE_D_OPTIONS.find((o) => o.value === threeDDirection)?.label || "3D";

  // Featured high-art 9:16 shows first (exact Cantina wow factor!), followed by user's real saved projects
  const showItems = [
    ...FEATURED_SHOWS.map((f) => ({
      ...f,
      href: null as string | null,
    })),
    ...recentProjects.map((p, idx) => {
      const thumb = p.scenes?.find((s) => s.imageUrl)?.imageUrl;
      const fallbackPosters = ["/shows/firefly.jpg", "/shows/europa.jpg", "/shows/dragon.jpg", "/shows/trees.jpg"];
      const totalDur = Math.max(5, Math.round((p.scenes || []).reduce((acc, s) => acc + (s.durationSec || 5), 0)));
      const mm = Math.floor(totalDur / 60);
      const ss = String(totalDur % 60).padStart(2, "0");
      return {
        id: p.id,
        title: cleanShortTitle(p.title, 28),
        creator: p.language === "telugu" ? "Telugu" : p.animationMode === "2d" ? "2D Rigged" : "Your Studio",
        badge: `${p.scenes?.length || 1}S`,
        subtitle: cleanShortTitle(p.scenes?.[0]?.title || "Open in Studio", 32),
        duration: `${mm}:${ss}`,
        accent: idx % 2 === 0 ? "rgba(124, 58, 237, 0.36)" : "rgba(236, 72, 153, 0.32)",
        accent2: "rgba(6, 182, 212, 0.24)",
        poster: thumb || fallbackPosters[idx % fallbackPosters.length],
        href: `/studio/${p.id}`,
        orbId: null as string | null,
      };
    }),
  ];

  const activeShow = showItems[activeShowIdx % showItems.length];
  const nextShow = showItems[(activeShowIdx + 1) % showItems.length];

  const activePhrase = ROTATING_PHRASES[phraseIdx];
  const leftOrbs = STORY_ORBS.slice(0, 8);
  const rightOrbs = STORY_ORBS.slice(8, 16);

  return (
    <div className="min-h-screen cantina-canvas text-white relative overflow-x-clip">
      {/* Minimal Top Navigation Bar (Cantina layout, Pixel Paradise purple/fuchsia/cyan theme) */}
      <header className="sticky top-0 z-40 h-16 px-4 sm:px-8 flex items-center justify-between bg-[#060714]/75 backdrop-blur-xl border-b border-violet-300/[0.08]">
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          className="text-lg sm:text-xl font-black tracking-tight bg-gradient-to-r from-violet-400 via-fuchsia-400 to-cyan-300 bg-clip-text text-transparent hover:brightness-110 transition"
        >
          pixel paradise
        </button>

        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300">
          <Link href="/" className="text-white">Home</Link>
          <Link href="/studio" className="hover:text-white transition">Studio</Link>
          <Link href="/voices" className="hover:text-white transition">Voices</Link>
          <Link href="/library" className="hover:text-white transition">Editor</Link>
          <Link href="/settings" className="hover:text-white transition">Settings</Link>
        </nav>

        <div className="hidden md:flex items-center gap-2.5">
          <Link
            href="/login"
            className="px-4 py-2 rounded-full text-sm font-semibold border border-violet-300/20 bg-white/[0.05] hover:bg-violet-500/20 text-white transition"
          >
            Sign In
          </Link>
          <Link
            href="/dashboard"
            className="px-4 py-2 rounded-full text-sm font-bold bg-white text-[#0b0d1e] hover:bg-fuchsia-200 transition"
          >
            Get Started
          </Link>
        </div>

        <button
          type="button"
          aria-label="Open menu"
          onClick={() => setMobileMenu((v) => !v)}
          className="md:hidden w-10 h-10 rounded-full border border-violet-300/25 bg-white/[0.06] flex items-center justify-center text-white"
        >
          {mobileMenu ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </header>

      {/* Mobile Dropdown Menu */}
      {mobileMenu && (
        <div className="md:hidden fixed inset-x-3 top-[72px] z-50 rounded-2xl border border-violet-400/25 bg-[#0b0d1e]/95 backdrop-blur-xl p-4 space-y-2 shadow-2xl">
          {[
            { href: "/", label: "Home" },
            { href: "/dashboard", label: "My Shows & Projects" },
            { href: "/studio", label: "Animation Studio" },
            { href: "/voices", label: "Voices (EN + Telugu)" },
            { href: "/library", label: "Editor & SFX" },
            { href: "/settings", label: "Settings & API" },
            { href: "/login", label: "Sign In" },
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileMenu(false)}
              className="block px-3 py-2.5 rounded-xl text-sm font-medium text-slate-200 hover:bg-violet-500/20"
            >
              {item.label}
            </Link>
          ))}
        </div>
      )}

      {/* Full-Viewport Hero Playground */}
      <section className="relative min-h-[calc(100vh-64px)] flex flex-col items-center justify-center px-4 py-10 sm:py-12">
        {/* Desktop 16-Orb Floating 3D Character Constellation (8 Left + 8 Right) */}
        <div className="hidden lg:block pointer-events-none absolute inset-0 max-w-[1440px] mx-auto">
          {leftOrbs.map((orb, i) => (
            <button
              key={orb.id}
              type="button"
              onClick={() => applyOrb(orb)}
              title={`Try "${orb.label}"`}
              style={{ animationDelay: `${i * 0.65}s` }}
              className={`pointer-events-auto cantina-orb-float absolute ${LEFT_ORB_POS[i]} group`}
            >
              <div
                className={`${ORB_SIZES[orb.size]} rounded-full overflow-hidden ring-2 ring-violet-300/30 group-hover:ring-fuchsia-400 shadow-[0_12px_34px_rgba(3,4,14,0.85)] transition-transform duration-200 group-hover:scale-110`}
              >
                <img src={orb.image} alt={orb.label} className="w-full h-full object-cover" />
              </div>
              <span className="mt-1 block text-[10px] font-semibold text-violet-200/90 opacity-0 group-hover:opacity-100 transition text-center whitespace-nowrap drop-shadow">
                {orb.label}
              </span>
            </button>
          ))}
          {rightOrbs.map((orb, i) => (
            <button
              key={orb.id}
              type="button"
              onClick={() => applyOrb(orb)}
              title={`Try "${orb.label}"`}
              style={{ animationDelay: `${i * 0.72 + 0.35}s` }}
              className={`pointer-events-auto cantina-orb-float absolute ${RIGHT_ORB_POS[i]} group`}
            >
              <div
                className={`${ORB_SIZES[orb.size]} rounded-full overflow-hidden ring-2 ring-violet-300/30 group-hover:ring-cyan-300 shadow-[0_12px_34px_rgba(3,4,14,0.85)] transition-transform duration-200 group-hover:scale-110`}
              >
                <img src={orb.image} alt={orb.label} className="w-full h-full object-cover" />
              </div>
              <span className="mt-1 block text-[10px] font-semibold text-cyan-200/90 opacity-0 group-hover:opacity-100 transition text-center whitespace-nowrap drop-shadow">
                {orb.label}
              </span>
            </button>
          ))}
        </div>

        {/* Mobile Corner 3D Orbs (2 above headline, just like Cantina mobile!) */}
        <div className="flex lg:hidden items-center justify-between w-full max-w-[360px] mb-3 px-2">
          {[STORY_ORBS[0], STORY_ORBS[8]].map((orb) => (
            <button key={orb.id} type="button" onClick={() => applyOrb(orb)} title={orb.label}>
              <div className="w-12 h-12 rounded-full overflow-hidden ring-2 ring-violet-300/35 shadow-xl">
                <img src={orb.image} alt={orb.label} className="w-full h-full object-cover" />
              </div>
            </button>
          ))}
        </div>

        {/* Center Hero Headline + Single Glowing Composer */}
        <div className="relative z-10 w-full max-w-[680px] flex flex-col items-center gap-6">
          <div className="text-center space-y-1 px-2">
            <h1 className="text-[28px] sm:text-5xl md:text-[54px] font-bold tracking-tight leading-[1.08] text-white">
              Imagine a story about
            </h1>
            <button
              type="button"
              onClick={() => {
                const match = STORY_ORBS.find((o) => o.id === activePhrase.orbId);
                if (match) applyOrb(match);
              }}
              className="text-[26px] sm:text-5xl md:text-[54px] font-light italic tracking-tight leading-[1.14] bg-gradient-to-r from-violet-300 via-fuchsia-400 to-cyan-300 bg-clip-text text-transparent hover:brightness-125 transition cursor-pointer"
              title="Tap to load this story idea"
            >
              {activePhrase.text}
            </button>
          </div>

          {/* Above-Composer Quick Pills */}
          <div className="w-full space-y-2.5">
            <div className="flex items-center justify-between px-1">
              <button
                type="button"
                onClick={() => setStyleOpen((v) => !v)}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#11142c]/90 border border-violet-300/20 text-xs font-semibold text-white hover:bg-violet-500/25 transition"
              >
                <img src="/orbs/firefly.jpg" alt="" className="w-4 h-4 rounded-full object-cover" />
                {modeLabel}
                <ChevronDown className="w-3.5 h-3.5 text-violet-300" />
              </button>

              <button
                type="button"
                onClick={cycleDuration}
                title="Click to cycle duration"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#11142c]/90 border border-violet-300/20 text-xs font-semibold text-white hover:bg-violet-500/25 transition"
              >
                <Clock className="w-3.5 h-3.5 text-cyan-300" />
                {targetDurationSec === 0 ? "45s" : `${targetDurationSec}s`}
                <ChevronDown className="w-3.5 h-3.5 text-violet-300" />
              </button>
            </div>

            {/* Single Glowing Composer Box */}
            <div className="cantina-composer rounded-[24px] p-3.5 sm:p-4 space-y-3 relative">
              <textarea
                ref={textareaRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                rows={4}
                placeholder="Imagine anything. Tap a character to add them."
                className="w-full bg-transparent text-white placeholder:text-slate-400/80 text-sm sm:text-base leading-relaxed resize-none focus:outline-none px-1 pt-0.5"
              />

              {/* Inline Reference Video Preview Chip */}
              {refVideo && (
                <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white/[0.06] border border-cyan-400/30 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <Film className="w-4 h-4 text-cyan-300 shrink-0" />
                    <span className="truncate text-slate-200">
                      Reference: {refVideo.width}×{refVideo.height} • {refVideo.durationSec}s
                    </span>
                  </div>
                  <button type="button" onClick={() => void handleDeleteRef()} className="text-rose-300 hover:underline inline-flex items-center gap-1 shrink-0">
                    <Trash2 className="w-3.5 h-3.5" /> Remove
                  </button>
                </div>
              )}

              {/* Bottom Composer Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setCastOpen((v) => !v);
                      setStyleOpen(false);
                    }}
                    title="Pick a character or story starter"
                    className={`w-9 h-9 rounded-full border flex items-center justify-center transition ${
                      castOpen
                        ? "bg-violet-500/30 border-fuchsia-400 text-white"
                        : "bg-white/[0.06] border-violet-300/20 text-slate-200 hover:bg-violet-500/20"
                    }`}
                  >
                    <AtSign className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setStyleOpen((v) => !v);
                      setCastOpen(false);
                    }}
                    className={`px-3 h-9 rounded-full border text-xs font-semibold inline-flex items-center gap-1.5 transition ${
                      styleOpen
                        ? "bg-violet-500/30 border-fuchsia-400 text-white"
                        : "bg-white/[0.06] border-violet-300/20 text-slate-200 hover:bg-violet-500/20"
                    }`}
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" /> Style
                  </button>

                  <button
                    type="button"
                    onClick={cycleAspect}
                    title="Cycle aspect ratio"
                    className="px-3 h-9 rounded-full border border-violet-300/20 bg-white/[0.06] hover:bg-violet-500/20 text-xs font-semibold text-slate-200 transition"
                  >
                    {aspectRatio}
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowRefBox((v) => !v)}
                    className={`px-3 h-9 rounded-full border text-xs font-semibold inline-flex items-center gap-1.5 transition ${
                      showRefBox || refVideo
                        ? "bg-cyan-500/25 border-cyan-400 text-cyan-100"
                        : "bg-white/[0.06] border-violet-300/20 text-slate-200 hover:bg-violet-500/20"
                    }`}
                  >
                    <Upload className="w-3.5 h-3.5" /> Ref
                  </button>
                </div>

                <button
                  type="button"
                  disabled={creating}
                  onClick={() => void handleGenerate()}
                  className="cantina-cta px-5 h-10 rounded-full text-sm font-bold text-white inline-flex items-center gap-2 disabled:opacity-60"
                >
                  {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Video className="w-4 h-4" />}
                  <span>{creating ? "Creating..." : "Create Video"}</span>
                </button>
              </div>
            </div>

            {/* Quick Character / Story Portrait Picker */}
            {castOpen && (
              <div className="rounded-2xl border border-violet-400/30 bg-[#0b0d1e]/95 backdrop-blur-xl p-3 grid grid-cols-2 sm:grid-cols-4 gap-2 shadow-2xl">
                {STORY_ORBS.slice(0, 12).map((orb) => (
                  <button
                    key={orb.id}
                    type="button"
                    onClick={() => applyOrb(orb)}
                    className="flex items-center gap-2 px-2 py-1.5 rounded-xl bg-white/[0.04] hover:bg-violet-500/20 border border-white/10 hover:border-fuchsia-400/60 text-left text-xs transition"
                  >
                    <img src={orb.image} alt={orb.label} className="w-8 h-8 rounded-full object-cover ring-1 ring-violet-300/30 shrink-0" />
                    <span className="truncate font-medium text-slate-100">{orb.label}</span>
                  </button>
                ))}
              </div>
            )}

            {/* Collapsible Style & Advanced Settings Drawer */}
            {styleOpen && (
              <div className="rounded-2xl border border-violet-400/30 bg-[#0b0d1e]/95 backdrop-blur-xl p-4 space-y-4 shadow-2xl text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white">Studio Direction &amp; Options</span>
                  <button type="button" onClick={() => setStyleOpen(false)} className="text-slate-400 hover:text-white">
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: "3d_cinematic", label: "3D Cinematic" },
                      { id: "realistic_explainer", label: "Realistic" },
                      { id: "2d", label: "2D Cartoon" },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        setAnimationMode(m.id);
                        setEngine(m.id === "2d" ? "2d_scripted" : "generative_ai");
                      }}
                      className={`py-2 px-2 rounded-xl border font-semibold transition ${
                        animationMode === m.id
                          ? "bg-violet-600/35 border-fuchsia-400 text-white"
                          : "bg-white/[0.04] border-white/10 text-slate-300 hover:border-violet-400/40"
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>

                {animationMode !== "2d" && (
                  <div className="flex flex-wrap gap-1.5">
                    {THREE_D_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setThreeDDirection(opt.value)}
                        className={`px-2.5 py-1 rounded-full border transition ${
                          threeDDirection === opt.value
                            ? "bg-cyan-500/25 border-cyan-400 text-cyan-100 font-semibold"
                            : "bg-white/[0.04] border-white/10 text-slate-300 hover:border-violet-400/40"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <label className="space-y-1 text-slate-400">
                    <span>Language</span>
                    <select value={language} onChange={(e) => setLanguage(e.target.value as LanguageCode)} className="studio-input text-xs py-2 bg-[#070918]">
                      <option value="english">English</option>
                      <option value="telugu">Telugu</option>
                      <option value="english_telugu">English + Telugu</option>
                      <option value="other">Other</option>
                    </select>
                  </label>
                  <label className="space-y-1 text-slate-400">
                    <span>Subtitle Style</span>
                    <select value={subtitleStyle} onChange={(e) => setSubtitleStyle(e.target.value as CaptionStyle)} className="studio-input text-xs py-2 bg-[#070918]">
                      <option value="bold_outline">Bold White Outlined</option>
                      <option value="word_highlight">Word Highlight</option>
                      <option value="word_pop">Word-by-Word Pop</option>
                      <option value="action_hook">Yellow Action Hook</option>
                      <option value="cinema">Simple Clean</option>
                      <option value="none">None</option>
                    </select>
                  </label>
                </div>

                <label className="block space-y-1 text-slate-400">
                  <span>Optional Creative Direction</span>
                  <input
                    value={creativeDirection}
                    onChange={(e) => setCreativeDirection(e.target.value)}
                    placeholder="e.g. Dramatic space documentary, Scientific visualization without talking characters..."
                    className="studio-input text-xs py-2 bg-[#070918]"
                  />
                </label>

                <div className="space-y-1.5 pt-1 border-t border-white/10">
                  <label className="flex items-center gap-2 text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={useExistingCharacters}
                      onChange={(e) => setUseExistingCharacters(e.target.checked)}
                      className="accent-fuchsia-500"
                    />
                    <span>Continue characters from an existing project (OFF = fresh unique cast)</span>
                  </label>
                  {useExistingCharacters && (
                    <select
                      value={sourceCharacterProjectId}
                      onChange={(e) => setSourceCharacterProjectId(e.target.value)}
                      className="studio-input text-xs py-1.5 bg-[#070918]"
                    >
                      {existingProjects.length === 0 && (
                        <option value="">No prior projects with saved characters</option>
                      )}
                      {existingProjects.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.title}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </div>
            )}

            {/* Collapsible Reference Video Upload Drawer */}
            {showRefBox && (
              <div className="rounded-2xl border border-dashed border-cyan-400/35 bg-[#0b0d1e]/95 p-4 space-y-3 text-xs shadow-2xl">
                {!refVideo ? (
                  <label className="flex flex-col items-center justify-center py-4 px-4 rounded-xl border border-white/12 bg-[#070918] hover:border-cyan-400/60 cursor-pointer transition text-center gap-1.5">
                    {refUploading ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin text-cyan-300" />
                        <span className="text-cyan-200">Analyzing with FFprobe &amp; extracting keyframes...</span>
                      </>
                    ) : (
                      <>
                        <Upload className="w-5 h-5 text-cyan-300" />
                        <span className="font-semibold text-white">Upload optional reference video (MP4, MOV, WEBM)</span>
                      </>
                    )}
                    <input
                      type="file"
                      accept="video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void handleUploadRef(f);
                        e.target.value = "";
                      }}
                    />
                  </label>
                ) : (
                  <div className="space-y-2.5">
                    <div className="grid grid-cols-4 gap-1.5">
                      {refVideo.keyframes.map((kf, i) => (
                        <img key={kf} src={kf} alt={`Keyframe ${i + 1}`} className="w-full aspect-video object-cover rounded-lg border border-white/15" />
                      ))}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-slate-400">Strength:</span>
                      {(["low", "medium", "high"] as ReferenceStrength[]).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setRefStrength(st)}
                          className={`px-2 py-0.5 rounded-full capitalize border ${
                            refStrength === st ? "bg-cyan-500/25 border-cyan-400 text-cyan-100" : "bg-white/[0.04] border-white/10 text-slate-400"
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-1">
                      {FOLLOW_LABELS.map(([key, label]) => (
                        <label key={key} className="flex items-center gap-1.5 text-[11px] text-slate-300 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={refFollow[key]}
                            onChange={(e) => setRefFollow((prev) => ({ ...prev, [key]: e.target.checked }))}
                            className="accent-fuchsia-500"
                          />
                          {label}
                        </label>
                      ))}
                    </div>
                  </div>
                )}
                {refError && <div className="text-rose-300">{refError}</div>}
              </div>
            )}

            {error && (
              <div className="rounded-xl border border-rose-500/40 bg-rose-950/50 px-4 py-2.5 text-xs text-rose-200 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {error}
              </div>
            )}

            {stages && (
              <div className="rounded-2xl border border-violet-400/35 bg-[#0e1028]/95 p-4 space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-white inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-cyan-300" />
                    Production Plan Ready — Opening Studio...
                  </span>
                  {createdProjectId && (
                    <button type="button" onClick={() => router.push(`/studio/${createdProjectId}`)} className="cantina-cta px-3 py-1 rounded-full font-bold text-white">
                      Open
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                  {stages.slice(0, 6).map((st) => (
                    <div key={st.key} className="rounded-lg bg-black/40 border border-white/10 px-2.5 py-1.5">
                      <div className="font-semibold text-white truncate">{st.label}</div>
                      <div className="text-[10px] text-fuchsia-300 capitalize">{st.status.replace(/_/g, " ")}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <p className="text-center text-[11px] text-slate-400/80 leading-relaxed pt-1">
              Unique characters &amp; shots created automatically per script — free AI frames, English &amp; Telugu MP3 voices, and MP4 export included (₹0).
            </p>
          </div>
        </div>

        {/* Mobile Bottom Corner Orbs (matching Cantina mobile layout!) */}
        <div className="flex lg:hidden items-center justify-between w-full max-w-[360px] mt-4 px-2">
          {[STORY_ORBS[10], STORY_ORBS[7]].map((orb) => (
            <button key={orb.id} type="button" onClick={() => applyOrb(orb)} title={orb.label}>
              <div className="w-12 h-12 rounded-full overflow-hidden ring-2 ring-fuchsia-400/35 shadow-xl">
                <img src={orb.image} alt={orb.label} className="w-full h-full object-cover" />
              </div>
            </button>
          ))}
        </div>

        {/* Bottom Scroll Cue */}
        <button
          type="button"
          onClick={() => showsRef.current?.scrollIntoView({ behavior: "smooth" })}
          className="relative z-10 mt-8 sm:mt-10 flex flex-col items-center gap-2 text-xs font-medium text-slate-300 hover:text-white transition"
        >
          <span>Click to browse shows</span>
          <span className="w-9 h-9 rounded-full bg-gradient-to-br from-violet-500 via-fuchsia-500 to-cyan-400 text-white flex items-center justify-center shadow-[0_0_26px_rgba(192,38,211,0.55)] hover:scale-110 transition">
            <ArrowDown className="w-4 h-4" />
          </span>
        </button>
      </section>

      {/* Full-Bleed 9:16 Shows Carousel (Cantina replica with Pixel Paradise ambient glow) */}
      <section
        ref={showsRef}
        id="shows"
        className="relative min-h-[92vh] flex flex-col items-center justify-center px-4 py-16 overflow-hidden border-t border-violet-300/[0.08]"
      >
        {/* Dynamic Ambient Blurred Wash */}
        <div
          className="pointer-events-none absolute inset-0 transition-all duration-700"
          style={{
            background: `radial-gradient(circle at 46% 50%, ${activeShow.accent} 0%, ${activeShow.accent2} 34%, rgba(6,7,20,0.96) 70%, #060714 100%)`,
          }}
        />

        <div className="relative z-10 w-full max-w-4xl flex flex-col items-center gap-7">
          {/* Show Header */}
          <div className="flex items-center gap-3">
            <img
              src={activeShow.poster}
              alt={activeShow.title}
              className="w-12 h-12 rounded-xl object-cover border border-white/25 shadow-xl"
            />
            <div className="text-left">
              <div className="text-lg sm:text-xl font-bold text-white leading-tight">{activeShow.title}</div>
              <div className="text-xs text-slate-300">
                Created by <span className="text-white font-semibold">{activeShow.creator}</span>
              </div>
            </div>
          </div>

          {/* Centered Active 9:16 Card + Dimmed Next Preview Card */}
          <div className="flex items-center justify-center gap-6 w-full">
            <button
              type="button"
              onClick={() => {
                if (activeShow.href) {
                  router.push(activeShow.href);
                } else if (activeShow.orbId) {
                  const found = STORY_ORBS.find((o) => o.id === activeShow.orbId);
                  if (found) applyOrb(found);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }
              }}
              className="relative w-[268px] sm:w-[308px] aspect-[9/16] rounded-[26px] overflow-hidden border border-violet-300/25 shadow-[0_32px_90px_rgba(0,0,0,0.8)] group text-left transition-transform duration-300 hover:scale-[1.02]"
            >
              <img src={activeShow.poster} alt={activeShow.title} className="absolute inset-0 w-full h-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#060714]/92 via-transparent to-black/20" />
              <span className="absolute top-4 right-4 w-9 h-9 rounded-full bg-black/45 backdrop-blur-md border border-white/25 flex items-center justify-center text-white group-hover:bg-gradient-to-r group-hover:from-violet-500 group-hover:to-fuchsia-500 transition">
                <Play className="w-4 h-4 fill-current ml-0.5" />
              </span>
              <div className="absolute inset-x-4 bottom-4 space-y-1.5">
                <span className="inline-block text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-violet-600/45 backdrop-blur-md border border-white/20 text-white">
                  {activeShow.badge}
                </span>
                <div className="text-base font-extrabold text-white leading-snug">{activeShow.subtitle}</div>
                <div className="text-[11px] text-slate-200 flex items-center justify-between">
                  <span>{activeShow.href ? "Open in Studio" : "Try this story"}</span>
                  <span>{activeShow.duration}</span>
                </div>
              </div>
            </button>

            {/* Dimmed Next Preview Card */}
            <button
              type="button"
              onClick={() => setActiveShowIdx((i) => (i + 1) % showItems.length)}
              className="hidden sm:block relative w-[205px] aspect-[9/16] rounded-[22px] overflow-hidden border border-violet-300/15 opacity-60 hover:opacity-95 transition text-left"
            >
              <img src={nextShow.poster} alt={nextShow.title} className="absolute inset-0 w-full h-full object-cover" />
              <div className="absolute inset-0 bg-[#060714]/50" />
              <div className="absolute inset-x-3 bottom-3 space-y-1">
                <span className="inline-block text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/15 backdrop-blur-md text-white">
                  {nextShow.badge}
                </span>
                <div className="text-xs font-bold text-white leading-snug">{nextShow.title}</div>
              </div>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setActiveShowIdx((i) => (i + 1) % showItems.length)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-violet-300/20 bg-black/45 backdrop-blur-md text-xs font-semibold text-white hover:bg-violet-500/25 transition"
          >
            Next show
            <span className="w-5 h-5 rounded-full bg-white text-[#060714] flex items-center justify-center">
              <ChevronDown className="w-3.5 h-3.5" />
            </span>
          </button>
        </div>
      </section>

      {/* Bottom Conversion CTA & Minimal Footer */}
      <footer className="relative z-10 border-t border-violet-300/[0.08] bg-[#060714] px-6 py-16 text-center space-y-8">
        <div className="max-w-xl mx-auto space-y-3">
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
            Watch more on Pixel Paradise
          </h2>
          <p className="text-sm text-slate-400">
            Every story, every unique character, free AI frames, English &amp; Telugu MP3 voices, and the tools to make your own.
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={() => {
                window.scrollTo({ top: 0, behavior: "smooth" });
                textareaRef.current?.focus();
              }}
              className="cantina-cta px-8 py-3.5 rounded-full text-white text-sm font-extrabold inline-flex items-center gap-2"
            >
              <Sparkles className="w-4 h-4" /> Start Creating Free
            </button>
          </div>
        </div>

        <div className="max-w-6xl mx-auto pt-8 border-t border-violet-300/[0.08] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <span>© 2026 Pixel Paradise AI Studio</span>
          <div className="flex items-center gap-5">
            <Link href="/dashboard" className="hover:text-violet-300 transition">My Shows</Link>
            <Link href="/studio" className="hover:text-violet-300 transition">Studio</Link>
            <Link href="/voices" className="hover:text-violet-300 transition">Voices</Link>
            <Link href="/settings" className="hover:text-violet-300 transition">Settings</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
