"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clapperboard,
  Clock,
  Film,
  Layers,
  Loader2,
  Menu,
  Mic,
  Play,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Upload,
  Users,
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

type StarterCategory = "all" | "stories" | "science" | "regional" | "worlds";

interface StoryCard {
  id: string;
  label: string;
  tag: string;
  category: Exclude<StarterCategory, "all">;
  image: string;
  mode: CreationMode;
  animMode: AnimationMode;
  direction: ThreeDDirection;
  lang: LanguageCode;
  aspect: AspectRatio;
  creative?: string;
  prompt: string;
}

const STORY_LIBRARY: StoryCard[] = [
  {
    id: "europa",
    label: "Europa Horizon",
    tag: "Sci-Fi 3D",
    category: "science",
    image: "/orbs/europa.jpg",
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
    id: "firefly",
    label: "Flicker's Light",
    tag: "Stylized 3D",
    category: "stories",
    image: "/orbs/firefly.jpg",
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
    id: "dragon",
    label: "Midnight Bakery",
    tag: "Fantasy 3D",
    category: "stories",
    image: "/orbs/dragon.jpg",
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
    id: "trees",
    label: "Secret Life of Trees",
    tag: "2D Explainer",
    category: "science",
    image: "/orbs/trees.jpg",
    mode: "script",
    animMode: "2d",
    direction: "auto",
    lang: "english",
    aspect: "9:16",
    prompt:
      "Title: The Secret Life of Trees\n\nScene 1:\nA large cartoon tree with expressive eyes stands in a sunny forest.\nNarrator: Have you ever wondered how trees transport water and nutrients?\n\nScene 2:\nShow an animated cross-section cutaway of the roots underground and trunk with coloured arrows moving upward.\nNarrator: Inside every tree are tiny pathways called xylem that carry water up from the roots!",
  },
  {
    id: "dino",
    label: "Fern Valley Dino",
    tag: "Adventure 3D",
    category: "stories",
    image: "/orbs/dino.jpg",
    mode: "description",
    animMode: "3d_cinematic",
    direction: "adventure_3d",
    lang: "english",
    aspect: "16:9",
    creative: "Semi-realistic prehistoric adventure through misty fern valleys",
    prompt:
      "Title: Dawn of the Fern Valley\n\nScene 1:\nA cute young sauropod dinosaur crosses towering Cretaceous tree ferns as golden mist rises.\nNarrator: Millions of years ago, giant herds shaped ancient river valleys.\n\nScene 2:\nA feathered gliding creature dives down from a volcanic ridge to warn the herd.\nNarrator: High above the valley, a watchful flyer spots danger and calls out to the herd!",
  },
  {
    id: "telugu",
    label: "Diya Spirit",
    tag: "Telugu Story",
    category: "regional",
    image: "/orbs/telugu.jpg",
    mode: "script",
    animMode: "3d_cinematic",
    direction: "auto",
    lang: "telugu",
    aspect: "9:16",
    prompt:
      "Title: చెట్ల రహస్యం\nScene 1:\nA friendly glowing diya spirit floats through a twilight lane filled with festive lanterns.\nNarrator: చెట్లు నీటిని వేర్ల నుండి ఆకులకు ఎలా పంపిస్తాయో మీకు తెలుసా?\n\nScene 2:\nShow an underground cutaway of roots pulling shimmering water droplets upward.\nNarrator: చెట్ల వేర్లు నేల లోపల నుండి నీటిని మరియు పోషకాలను పీల్చుకుని, సన్నని నాళాల ద్వారా పైకి ఆకులకు పంపిస్తాయి.",
  },
  {
    id: "ancient",
    label: "Temple Chronicler",
    tag: "History 3D",
    category: "regional",
    image: "/orbs/ancient.jpg",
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
    id: "robot",
    label: "Chef Bot",
    tag: "Comedy 3D",
    category: "regional",
    image: "/orbs/robot.jpg",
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
    id: "body",
    label: "Inside Blood",
    tag: "Scientific 3D",
    category: "science",
    image: "/orbs/body.jpg",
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
    id: "ocean",
    label: "Reef Guide",
    tag: "Ocean 3D",
    category: "science",
    image: "/orbs/ocean.jpg",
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
    id: "cat",
    label: "Midnight Detective",
    tag: "Mystery 3D",
    category: "stories",
    image: "/orbs/cat.jpg",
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
    id: "lantern",
    label: "Lantern Market",
    tag: "World",
    category: "worlds",
    image: "/orbs/lantern.jpg",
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
    id: "shrine",
    label: "Sakura Shrine",
    tag: "World",
    category: "worlds",
    image: "/orbs/shrine.jpg",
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
    id: "lighthouse",
    label: "Tide Beacon",
    tag: "World",
    category: "worlds",
    image: "/orbs/lighthouse.jpg",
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
    tag: "World",
    category: "worlds",
    image: "/orbs/cascade.jpg",
    mode: "description",
    animMode: "3d_cinematic",
    direction: "adventure_3d",
    lang: "english",
    aspect: "9:16",
    creative: "Lush emerald waterfall canyon with rainbow mist",
    prompt:
      "At the heart of a glowing waterfall canyon, water droplets rise upward into floating sky islands illuminated by golden shafts of light.",
  },
  {
    id: "cabin",
    label: "Whisper Cabin",
    tag: "World",
    category: "worlds",
    image: "/orbs/cabin.jpg",
    mode: "description",
    animMode: "3d_cinematic",
    direction: "stylized_3d",
    lang: "english",
    aspect: "16:9",
    creative: "Cozy misty mountain twilight cabin",
    prompt:
      "Deep in the misty pine hills, a timber cabin lights up with glowing violet fireflies telling bedtime stories through its frosted windows.",
  },
];

const FEATURED_REELS = [
  {
    id: "reel-europa",
    title: "Europa Horizon",
    meta: "SCI-FI • 16:9",
    duration: "0:58",
    scenes: "4 SCENES",
    subtitle: "Beneath miles of frozen crust lies a hidden ocean.",
    poster: "/shows/europa.jpg",
    storyId: "europa",
  },
  {
    id: "reel-firefly",
    title: "Flicker's Light",
    meta: "STYLIZED 3D • 9:16",
    duration: "0:45",
    scenes: "3 SCENES",
    subtitle: "One tiny light guides a lost owl through the night.",
    poster: "/shows/firefly.jpg",
    storyId: "firefly",
  },
  {
    id: "reel-dragon",
    title: "Midnight Bakery",
    meta: "FANTASY 3D • 9:16",
    duration: "0:52",
    scenes: "3 SCENES",
    subtitle: "Purple sparks, neon rain, and warm croissants.",
    poster: "/shows/dragon.jpg",
    storyId: "dragon",
  },
  {
    id: "reel-trees",
    title: "Secret Life of Trees",
    meta: "2D EXPLAINER • 9:16",
    duration: "0:42",
    scenes: "3 SCENES",
    subtitle: "An illustrated cutaway showing how roots lift water.",
    poster: "/shows/trees.jpg",
    storyId: "trees",
  },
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

function cleanShortTitle(raw: string, maxLen = 30): string {
  const cleaned = raw.replace(/^#+\s*/, "").replace(/^Scene\s+\d+\s*[—-]\s*/i, "").trim();
  if (cleaned.length <= maxLen) return cleaned;
  const cut = cleaned.slice(0, maxLen);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > 12 ? cut.slice(0, lastSpace) : cut).trim()}…`;
}

export function CreateHomeStudio() {
  const router = useRouter();
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const [mobileMenu, setMobileMenu] = useState(false);
  const [styleOpen, setStyleOpen] = useState(false);
  const [castOpen, setCastOpen] = useState(false);
  const [showRefBox, setShowRefBox] = useState(false);

  const [activeReelIdx, setActiveReelIdx] = useState(0);
  const [category, setCategory] = useState<StarterCategory>("all");
  const [roomTab, setRoomTab] = useState<"featured" | "yours">("featured");
  const [selectedStoryId, setSelectedStoryId] = useState<string | null>(null);

  const [mode, setMode] = useState<CreationMode>("description");
  const [animationMode, setAnimationMode] = useState<AnimationMode>("3d_cinematic");
  const [threeDDirection, setThreeDDirection] = useState<ThreeDDirection>("auto");
  const [creativeDirection, setCreativeDirection] = useState("");
  const [useExistingCharacters, setUseExistingCharacters] = useState(false);
  const [sourceCharacterProjectId, setSourceCharacterProjectId] = useState("");
  const [existingProjects, setExistingProjects] = useState<Project[]>([]);
  const [recentProjects, setRecentProjects] = useState<Project[]>([]);

  const [input, setInput] = useState("");
  const [visualStyle, setVisualStyle] = useState<VisualStyle>("auto");
  const [language, setLanguage] = useState<LanguageCode>("english");
  const [targetDurationSec, setTargetDurationSec] = useState<number>(0);
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>("16:9");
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
  const [fanPaused, setFanPaused] = useState(false);
  const [tickSec, setTickSec] = useState(0);
  const [authUser, setAuthUser] = useState<{
    id: string;
    email: string;
    name: string;
    avatarUrl: string | null;
    isOwner?: boolean;
  } | null>(null);

  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setAuthUser(d.user || null))
      .catch(() => setAuthUser(null));
  }, []);

  useEffect(() => {
    if (fanPaused) return;
    const id = window.setInterval(() => {
      setActiveReelIdx((i) => (i + 1) % FEATURED_REELS.length);
    }, 4500);
    return () => window.clearInterval(id);
  }, [fanPaused]);

  useEffect(() => {
    const id = window.setInterval(() => {
      setTickSec((s) => (s + 1) % 3600);
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    fetch("/api/projects")
      .then((r) => r.json())
      .then((d) => {
        const list = (d.projects || []) as Project[];
        setRecentProjects(list.slice(0, 8));
        const withChars = list.filter((p) => (p.projectCharacters || []).some((c) => c.archetype !== "narrator"));
        setExistingProjects(withChars);
        if (withChars[0]) setSourceCharacterProjectId((prev) => prev || withChars[0].id);
      })
      .catch(() => {});
  }, []);

  const applyStory = (card: StoryCard, scrollTop = false) => {
    setSelectedStoryId(card.id);
    setInput(card.prompt);
    setMode(card.mode);
    setAnimationMode(card.animMode);
    setThreeDDirection(card.direction);
    setCreativeDirection(card.creative || "");
    setLanguage(card.lang);
    setAspectRatio(card.aspect);
    setEngine(card.animMode === "2d" ? "2d_scripted" : "generative_ai");
    setVisualStyle(card.animMode === "2d" ? "2d_educational" : "auto");
    setError("");
    setCastOpen(false);
    const reelPos = FEATURED_REELS.findIndex((r) => r.storyId === card.id);
    if (reelPos >= 0) setActiveReelIdx(reelPos);
    if (scrollTop) window.scrollTo({ top: 0, behavior: "smooth" });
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
      setError("Write a story idea or click any poster card on the right to start.");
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
      router.push(`/studio/${data.project.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setCreating(false);
    }
  };

  const cycleAspect = () => {
    setAspectRatio((a) => (a === "16:9" ? "9:16" : a === "9:16" ? "1:1" : "16:9"));
  };

  const cycleDuration = () => {
    const opts = [0, 15, 30, 60, 90, 120];
    const idx = opts.indexOf(targetDurationSec);
    setTargetDurationSec(opts[(idx + 1) % opts.length]);
  };

  const filteredCards =
    category === "all" ? STORY_LIBRARY : STORY_LIBRARY.filter((c) => c.category === category);

  const activeReel = FEATURED_REELS[activeReelIdx];
  const prevReel = FEATURED_REELS[(activeReelIdx + FEATURED_REELS.length - 1) % FEATURED_REELS.length];
  const nextReel = FEATURED_REELS[(activeReelIdx + 1) % FEATURED_REELS.length];

  const fallbackPosters = ["/shows/europa.jpg", "/shows/firefly.jpg", "/shows/dragon.jpg", "/shows/trees.jpg"];

  return (
    <div className="min-h-screen pp-stage-canvas text-white relative overflow-x-clip">
      {/* Studio Top Bar — Floating Glass Architecture */}
      <header className="sticky top-0 z-40 h-16 px-4 sm:px-8 flex items-center justify-between bg-[#060816]/80 backdrop-blur-xl border-b border-white/[0.07]">
        <Link href="/" className="flex items-center gap-2.5 group">
          <span
            className="w-9 h-9 rounded-xl flex items-center justify-center shadow-lg transition-transform duration-300 group-hover:scale-105 group-hover:-rotate-3"
            style={{ background: "linear-gradient(135deg,#6d28d9,#c026d3,#06b6d4)" }}
          >
            <Clapperboard className="w-4 h-4 text-white" />
          </span>
          <span className="flex flex-col leading-none">
            <span className="text-sm font-black tracking-[0.14em] text-white">PIXEL PARADISE</span>
            <span className="text-[10px] font-medium text-violet-300/80 tracking-[0.08em] mt-0.5">AI ANIMATION STUDIO</span>
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-1 rounded-xl border border-white/10 bg-[#0d1129]/75 p-1 text-xs font-semibold text-slate-300">
          <Link href="/" className="px-3.5 py-1.5 rounded-lg bg-white/10 text-white">Create</Link>
          <Link href="/studio" className="px-3.5 py-1.5 rounded-lg hover:text-white hover:bg-white/5 transition">Studio</Link>
          <Link href="/voices" className="px-3.5 py-1.5 rounded-lg hover:text-white hover:bg-white/5 transition">Voices</Link>
          <Link href="/library" className="px-3.5 py-1.5 rounded-lg hover:text-white hover:bg-white/5 transition">Editor</Link>
          {authUser?.isOwner && (
            <Link href="/settings" className="px-3.5 py-1.5 rounded-lg hover:text-white hover:bg-amber-500/15 text-amber-200 transition">Admin</Link>
          )}
        </nav>

        <div className="hidden md:flex items-center gap-2">
          {authUser ? (
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-lg text-xs font-semibold text-white border border-violet-400/35 bg-violet-950/40 hover:bg-violet-900/50 transition"
              title={`Signed in as ${authUser.email}`}
            >
              {authUser.avatarUrl ? (
                <img src={authUser.avatarUrl} alt="" className="w-6 h-6 rounded-full object-cover" />
              ) : (
                <span className="w-6 h-6 rounded-full bg-violet-600/60 text-white text-[10px] font-bold flex items-center justify-center uppercase">
                  {authUser.name.slice(0, 1)}
                </span>
              )}
              <span className="max-w-[110px] truncate">{authUser.name}</span>
              {authUser.isOwner && (
                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-amber-200">
                  OWNER
                </span>
              )}
            </Link>
          ) : (
            <Link
              href="/login"
              className="px-3.5 py-1.5 rounded-lg text-xs font-semibold text-slate-200 border border-white/12 hover:bg-white/10 transition"
            >
              Sign In
            </Link>
          )}
          <Link
            href="/dashboard"
            className="px-4 py-1.5 rounded-lg text-xs font-bold bg-white text-[#080a1c] hover:bg-cyan-200 transition"
          >
            My Projects
          </Link>
        </div>

        <button
          type="button"
          aria-label="Open menu"
          onClick={() => setMobileMenu((v) => !v)}
          className="md:hidden w-9 h-9 rounded-lg border border-white/15 bg-white/[0.05] flex items-center justify-center text-white"
        >
          {mobileMenu ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
        </button>
      </header>

      {mobileMenu && (
        <div className="md:hidden fixed inset-x-3 top-[70px] z-50 rounded-xl border border-violet-400/25 bg-[#0b0f26]/95 backdrop-blur-xl p-3 space-y-1 shadow-2xl">
          {[
            { href: "/", label: "Create Film" },
            { href: "/dashboard", label: "My Projects" },
            { href: "/studio", label: "Animation Studio" },
            { href: "/voices", label: "Voices (EN + Telugu)" },
            { href: "/library", label: "Editor & SFX" },
            ...(authUser?.isOwner ? [{ href: "/settings", label: "Owner Admin & API" }] : []),
            ...(authUser
              ? [{ href: "/dashboard", label: `Signed in: ${authUser.name}` }]
              : [{ href: "/login", label: "Sign In" }]),
          ].map((item) => (
            <Link
              key={item.href + item.label}
              href={item.href}
              onClick={() => setMobileMenu(false)}
              className="block px-3 py-2 rounded-lg text-sm font-medium text-slate-200 hover:bg-violet-500/20"
            >
              {item.label}
            </Link>
          ))}
        </div>
      )}

      {/* =====================================================================
          ASYMMETRIC "DIRECTOR'S STAGE" HERO (Left Slate Deck + Right 3D Fan)
         ===================================================================== */}
      <main className="max-w-7xl mx-auto px-4 sm:px-8 pt-8 sm:pt-12 pb-16 space-y-16">
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* LEFT: Headline + Film-Slate Composer Deck */}
          <div className="lg:col-span-7 space-y-6">
            <div className="space-y-3">
              <div className="pp-fade-up flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md border border-cyan-400/25 bg-cyan-950/35 text-[10px] font-bold uppercase tracking-[0.18em] text-cyan-200">
                  <span className="w-1.5 h-1.5 rounded-full bg-cyan-300 animate-pulse" />
                  Scene Slate • Free ₹0 Pipeline
                </div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-emerald-400/30 bg-emerald-950/35 text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-200">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
                  Family-Safe • No Nudity
                </div>
              </div>
              <h1
                style={{ animationDelay: "70ms" }}
                className="pp-fade-up text-3xl sm:text-5xl xl:text-[54px] font-black tracking-tight leading-[1.06] text-white"
              >
                Turn one script into a{" "}
                <span className="pp-gradient-flow bg-gradient-to-r from-violet-300 via-fuchsia-400 to-cyan-300 bg-clip-text text-transparent">
                  living animated world.
                </span>
              </h1>
              <p
                style={{ animationDelay: "140ms" }}
                className="pp-fade-up text-sm sm:text-base text-slate-300/90 max-w-xl leading-relaxed"
              >
                Paste a scene or describe an idea. Pixel Paradise designs fresh characters, directs every shot, adds English or Telugu voices, and exports real MP4 videos.
              </p>
            </div>

            {/* Film-Slate Composer Deck */}
            <div style={{ animationDelay: "200ms" }} className="pp-fade-up pp-slate-card rounded-2xl overflow-hidden">
              {/* Top Film Perforation & Timecode Slate Bar */}
              <div className="h-1.5 pp-perforations opacity-50" />
              <div className="px-4 py-2.5 border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-2 bg-black/25">
                <div className="flex items-center gap-2 text-[11px] font-mono text-slate-400">
                  <span className="inline-flex items-center gap-1 text-fuchsia-400 font-bold">
                    <span className="pp-rec-dot inline-block w-2 h-2 rounded-full bg-fuchsia-400" />
                    REC
                  </span>
                  <span>
                    00:{String(Math.floor(tickSec / 60)).padStart(2, "0")}:{String(tickSec % 60).padStart(2, "0")}:{String((tickSec * 7) % 24).padStart(2, "0")}
                  </span>
                  <span className="hidden sm:inline text-slate-600">•</span>
                  <span className="hidden sm:inline text-cyan-300/90">{aspectRatio}</span>
                </div>

                {/* Mode Segmented Toggle */}
                <div className="flex items-center gap-0.5 rounded-lg bg-black/45 p-0.5 border border-white/10 text-[11px] font-semibold">
                  {(
                    [
                      { id: "3d_cinematic", label: "3D Film" },
                      { id: "realistic_explainer", label: "Realistic" },
                      { id: "2d", label: "2D Rig" },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        setAnimationMode(m.id);
                        setEngine(m.id === "2d" ? "2d_scripted" : "generative_ai");
                      }}
                      className={`px-2.5 py-1 rounded-md transition ${
                        animationMode === m.id
                          ? "bg-violet-600 text-white shadow"
                          : "text-slate-400 hover:text-white"
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Script Input */}
              <div className="p-4 space-y-3">
                <textarea
                  ref={textareaRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  rows={5}
                  placeholder="Write a story idea or paste scenes, dialogues & narrator lines — e.g. 'A tiny firefly guides a lost owl through a moonlit forest…'"
                  className="w-full bg-transparent text-white placeholder:text-slate-500 text-sm sm:text-[15px] leading-relaxed resize-none focus:outline-none"
                />

                {refVideo && (
                  <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-cyan-950/35 border border-cyan-400/25 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <Film className="w-4 h-4 text-cyan-300 shrink-0" />
                      <span className="truncate text-slate-200">
                        Reference clip: {refVideo.width}×{refVideo.height} • {refVideo.durationSec}s
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleDeleteRef()}
                      className="text-rose-300 hover:underline inline-flex items-center gap-1 shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Remove
                    </button>
                  </div>
                )}

                {/* Composer Action Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/[0.07]">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setCastOpen((v) => !v);
                        setStyleOpen(false);
                      }}
                      className={`px-2.5 h-9 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 transition ${
                        castOpen
                          ? "bg-violet-500/25 border-violet-400 text-white"
                          : "bg-white/[0.04] border-white/12 text-slate-200 hover:bg-white/[0.09]"
                      }`}
                    >
                      <Users className="w-3.5 h-3.5 text-fuchsia-300" /> Ideas
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setStyleOpen((v) => !v);
                        setCastOpen(false);
                      }}
                      className={`px-2.5 h-9 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 transition ${
                        styleOpen
                          ? "bg-violet-500/25 border-violet-400 text-white"
                          : "bg-white/[0.04] border-white/12 text-slate-200 hover:bg-white/[0.09]"
                      }`}
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5 text-cyan-300" /> Style
                    </button>

                    <button
                      type="button"
                      onClick={cycleAspect}
                      className="px-2.5 h-9 rounded-lg border border-white/12 bg-white/[0.04] hover:bg-white/[0.09] text-xs font-semibold text-slate-200 transition"
                    >
                      {aspectRatio}
                    </button>

                    <button
                      type="button"
                      onClick={cycleDuration}
                      className="px-2.5 h-9 rounded-lg border border-white/12 bg-white/[0.04] hover:bg-white/[0.09] text-xs font-semibold text-slate-200 inline-flex items-center gap-1 transition"
                    >
                      <Clock className="w-3.5 h-3.5 text-violet-300" />
                      {targetDurationSec === 0 ? "Auto" : `${targetDurationSec}s`}
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowRefBox((v) => !v)}
                      className={`px-2.5 h-9 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 transition ${
                        showRefBox || refVideo
                          ? "bg-cyan-500/20 border-cyan-400 text-cyan-100"
                          : "bg-white/[0.04] border-white/12 text-slate-200 hover:bg-white/[0.09]"
                      }`}
                    >
                      <Upload className="w-3.5 h-3.5" /> Ref
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={creating}
                    onClick={() => void handleGenerate()}
                    className="pp-cta-btn pp-cta-sheen px-5 h-10 rounded-xl text-sm font-bold text-white inline-flex items-center gap-2 disabled:opacity-60"
                  >
                    {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                    <span>{creating ? "Opening Studio..." : "Generate Film"}</span>
                    {!creating && <ArrowRight className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>

            {/* Collapsible Ideas Grid */}
            {castOpen && (
              <div className="rounded-xl border border-violet-400/25 pp-pop-in bg-[#0c1029]/95 p-3 grid grid-cols-2 sm:grid-cols-4 gap-2 shadow-2xl">
                {STORY_LIBRARY.slice(0, 8).map((card) => (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => applyStory(card)}
                    className="flex items-center gap-2 p-1.5 rounded-lg bg-white/[0.04] hover:bg-violet-500/20 border border-white/10 hover:border-fuchsia-400/50 text-left text-xs transition"
                  >
                    <img src={card.image} alt={card.label} className="w-9 h-9 rounded-md object-cover shrink-0" />
                    <span className="min-w-0">
                      <span className="block truncate font-semibold text-white">{card.label}</span>
                      <span className="block text-[10px] text-slate-400">{card.tag}</span>
                    </span>
                  </button>
                ))}
              </div>
            )}

            {/* Collapsible Style & Options Drawer */}
            {styleOpen && (
              <div className="rounded-xl border border-violet-400/25 pp-pop-in bg-[#0c1029]/95 p-4 space-y-4 shadow-2xl text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-white">Direction, Language &amp; Character Options</span>
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-200">
                      <ShieldCheck className="w-3 h-3" /> Family-Safe Guardrails ON
                    </span>
                  </div>
                  <button type="button" onClick={() => setStyleOpen(false)} className="text-slate-400 hover:text-white">
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {animationMode !== "2d" && (
                  <div className="space-y-1.5">
                    <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Visual Direction</span>
                    <div className="flex flex-wrap gap-1.5">
                      {THREE_D_OPTIONS.map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setThreeDDirection(opt.value)}
                          className={`px-2.5 py-1 rounded-md border transition ${
                            threeDDirection === opt.value
                              ? "bg-cyan-500/20 border-cyan-400 text-cyan-100 font-semibold"
                              : "bg-white/[0.04] border-white/10 text-slate-300 hover:border-violet-400/40"
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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

                <div className="space-y-1.5 pt-2 border-t border-white/10">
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

            {/* Collapsible Reference Video Drawer */}
            {showRefBox && (
              <div className="rounded-xl border border-dashed border-cyan-400/35 pp-pop-in bg-[#0c1029]/95 p-4 space-y-3 text-xs shadow-2xl">
                {!refVideo ? (
                  <label className="flex flex-col items-center justify-center py-4 px-4 rounded-lg border border-white/12 bg-[#070918] hover:border-cyan-400/60 cursor-pointer transition text-center gap-1.5">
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
                        <img key={kf} src={kf} alt={`Keyframe ${i + 1}`} className="w-full aspect-video object-cover rounded-md border border-white/15" />
                      ))}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-slate-400">Strength:</span>
                      {(["low", "medium", "high"] as ReferenceStrength[]).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setRefStrength(st)}
                          className={`px-2 py-0.5 rounded-md capitalize border ${
                            refStrength === st ? "bg-cyan-500/20 border-cyan-400 text-cyan-100" : "bg-white/[0.04] border-white/10 text-slate-400"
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
              <div className="rounded-lg border border-rose-500/40 bg-rose-950/50 px-4 py-2.5 text-xs text-rose-200 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {error}
              </div>
            )}

            {stages && (
              <div className="rounded-xl border border-violet-400/35 bg-[#0e122d]/95 p-4 space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-white inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-cyan-300" />
                    Production Plan Ready — Opening Studio...
                  </span>
                  {createdProjectId && (
                    <button type="button" onClick={() => router.push(`/studio/${createdProjectId}`)} className="pp-cta-btn px-3 py-1 rounded-lg font-bold text-white">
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
          </div>

          {/* RIGHT: Interactive 3D Tilted Storyboard Poster Fan */}
          <div
            style={{ animationDelay: "260ms" }}
            onMouseEnter={() => setFanPaused(true)}
            onMouseLeave={() => setFanPaused(false)}
            className="pp-fade-up lg:col-span-5 flex flex-col items-center gap-5"
          >
            <div className="relative w-full max-w-[380px] h-[390px] sm:h-[430px] flex items-center justify-center">
              {/* Back-Left Tilted Card */}
              <button
                type="button"
                aria-label={`Preview ${prevReel.title}`}
                onClick={() => setActiveReelIdx((activeReelIdx + FEATURED_REELS.length - 1) % FEATURED_REELS.length)}
                className="pp-fan-left absolute left-0 sm:left-1 top-10 w-[170px] sm:w-[192px] aspect-[3/4] rounded-2xl overflow-hidden border border-white/15 opacity-60 hover:opacity-95 transition-opacity duration-300 shadow-2xl"
              >
                <img src={prevReel.poster} alt={prevReel.title} className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-[#060816]/45" />
              </button>

              {/* Back-Right Tilted Card */}
              <button
                type="button"
                aria-label={`Preview ${nextReel.title}`}
                onClick={() => setActiveReelIdx((activeReelIdx + 1) % FEATURED_REELS.length)}
                className="pp-fan-right absolute right-0 sm:right-1 top-10 w-[170px] sm:w-[192px] aspect-[3/4] rounded-2xl overflow-hidden border border-white/15 opacity-60 hover:opacity-95 transition-opacity duration-300 shadow-2xl"
              >
                <img src={nextReel.poster} alt={nextReel.title} className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-[#060816]/45" />
              </button>

              {/* Front Active Poster Card */}
              <button
                key={activeReel.id}
                type="button"
                onClick={() => {
                  const found = STORY_LIBRARY.find((s) => s.id === activeReel.storyId);
                  if (found) applyStory(found);
                }}
                className="pp-fan-front pp-pop-in pp-poster-hover relative z-10 w-[228px] sm:w-[258px] aspect-[3/4] rounded-2xl overflow-hidden border border-violet-300/45 shadow-[0_30px_80px_rgba(2,4,14,0.85),0_0_40px_-10px_rgba(168,85,247,0.45)] text-left group"
              >
                <img src={activeReel.poster} alt={activeReel.title} className="absolute inset-0 w-full h-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#060816] via-[#060816]/20 to-black/25" />

                <div className="absolute top-3 inset-x-3 flex items-center justify-between text-[10px] font-bold">
                  <span className="px-2 py-0.5 rounded bg-black/55 backdrop-blur border border-white/15 text-cyan-200 tracking-wider">
                    {activeReel.meta}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-violet-600/75 text-white">
                    {activeReel.duration}
                  </span>
                </div>

                <div className="absolute inset-x-3.5 bottom-3.5 space-y-1.5">
                  <div className="text-[10px] font-mono text-fuchsia-300 tracking-widest">{activeReel.scenes}</div>
                  <div className="text-lg font-extrabold text-white leading-tight">{activeReel.title}</div>
                  <div className="text-[11px] text-slate-300 leading-snug line-clamp-2">{activeReel.subtitle}</div>
                  <div className="pt-1 inline-flex items-center gap-1.5 text-[11px] font-bold text-cyan-300 group-hover:text-white transition">
                    <Play className="w-3.5 h-3.5 fill-current" /> Load this script
                  </div>
                </div>
              </button>
            </div>

            {/* Clean Reel Selector Dots */}
            <div className="flex items-center gap-2">
              {FEATURED_REELS.map((r, i) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setActiveReelIdx(i)}
                  className={`h-1.5 rounded-full transition-all ${
                    i === activeReelIdx ? "w-8 bg-gradient-to-r from-violet-400 to-cyan-300" : "w-2 bg-white/20 hover:bg-white/40"
                  }`}
                  aria-label={`Select ${r.title}`}
                />
              ))}
            </div>
          </div>
        </section>

        {/* =====================================================================
            CAST & WORLDS FILMSTRIP (Rounded-Square Cards + Category Tabs)
           ===================================================================== */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-white">Quick-Start Story Filmstrip</h2>
              <p className="text-xs text-slate-400">Pick any original character or world frame to pre-fill your script — or write your own above.</p>
            </div>
            <div className="flex flex-wrap gap-1 rounded-lg bg-[#0d1129]/80 border border-white/10 p-1 text-xs font-semibold">
              {(
                [
                  { id: "all", label: "All" },
                  { id: "stories", label: "3D Stories" },
                  { id: "science", label: "Science" },
                  { id: "regional", label: "Telugu & Kids" },
                  { id: "worlds", label: "Worlds" },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setCategory(t.id)}
                  className={`px-3 py-1 rounded-md transition ${
                    category === t.id ? "bg-violet-600 text-white" : "text-slate-400 hover:text-white"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
            {filteredCards.map((card) => {
              const active = selectedStoryId === card.id;
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => applyStory(card, true)}
                  className={`shrink-0 w-[112px] sm:w-[126px] rounded-xl overflow-hidden border text-left group transition-all ${
                    active
                      ? "border-cyan-400 shadow-[0_0_20px_rgba(34,211,238,0.3)] -translate-y-0.5"
                      : "border-white/10 bg-[#0d1129]/70 hover:border-violet-400/60 hover:-translate-y-0.5"
                  }`}
                >
                  <div className="aspect-square overflow-hidden relative">
                    <img src={card.image} alt={card.label} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                    <div className="absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-[#090d24] to-transparent" />
                  </div>
                  <div className="p-2 bg-[#0b0f26]">
                    <div className="text-[11px] font-bold text-white truncate">{card.label}</div>
                    <div className="text-[9px] font-medium text-violet-300/80 uppercase tracking-wider truncate">{card.tag}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* =====================================================================
            3-STEP STUDIO PIPELINE STRIP
           ===================================================================== */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              step: "01",
              icon: Layers,
              title: "One Script, Zero Forms",
              desc: "Describe a world or paste full scenes with dialogues. No separate character builder required.",
              accent: "text-violet-300 border-violet-500/25",
            },
            {
              step: "02",
              icon: Sparkles,
              title: "Unique Cast & Shot Plan",
              desc: "Every project gets its own visual direction, color palette, camera angles, and character seeds.",
              accent: "text-fuchsia-300 border-fuchsia-500/25",
            },
            {
              step: "03",
              icon: Mic,
              title: "Free Voices & MP4 Export",
              desc: "Built-in English & Telugu MP3 voices, AI frames, subtitles, and FFmpeg MP4 assembly at ₹0.",
              accent: "text-cyan-300 border-cyan-500/25",
            },
          ].map(({ step, icon: Icon, title, desc, accent }) => (
            <div
              key={step}
              className={`rounded-2xl border bg-[#0b0f26]/70 p-5 flex items-start gap-4 ${accent}`}
            >
              <div className="shrink-0 w-10 h-10 rounded-xl bg-white/[0.05] border border-white/10 flex items-center justify-center">
                <Icon className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <div className="text-[10px] font-mono tracking-widest opacity-75">STEP {step}</div>
                <div className="text-sm font-bold text-white">{title}</div>
                <p className="text-xs text-slate-400 leading-relaxed">{desc}</p>
              </div>
            </div>
          ))}
        </section>

        {/* =====================================================================
            SCREENING ROOM (Editorial 4-Column Bento Poster Grid)
           ===================================================================== */}
        <section id="screening-room" className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-2xl font-black tracking-tight text-white">Screening Room</h2>
              <p className="text-xs text-slate-400">Browse featured story starters or reopen your recent studio projects.</p>
            </div>
            <div className="flex items-center gap-1 rounded-lg bg-[#0d1129]/80 border border-white/10 p-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setRoomTab("featured")}
                className={`px-3.5 py-1.5 rounded-md transition ${roomTab === "featured" ? "bg-violet-600 text-white" : "text-slate-400 hover:text-white"}`}
              >
                Featured
              </button>
              <button
                type="button"
                onClick={() => setRoomTab("yours")}
                className={`px-3.5 py-1.5 rounded-md transition ${roomTab === "yours" ? "bg-violet-600 text-white" : "text-slate-400 hover:text-white"}`}
              >
                Your Projects ({recentProjects.length})
              </button>
            </div>
          </div>

          {roomTab === "featured" ? (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {FEATURED_REELS.map((reel) => (
                <button
                  key={reel.id}
                  type="button"
                  onClick={() => {
                    const found = STORY_LIBRARY.find((s) => s.id === reel.storyId);
                    if (found) applyStory(found, true);
                  }}
                  className="pp-poster-hover relative aspect-[3/4] rounded-2xl overflow-hidden border border-white/12 text-left group"
                >
                  <img src={reel.poster} alt={reel.title} className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#060816] via-[#060816]/25 to-transparent" />
                  <div className="absolute top-3 left-3 px-2 py-0.5 rounded bg-black/55 backdrop-blur border border-white/15 text-[10px] font-bold text-white">
                    {reel.scenes}
                  </div>
                  <div className="absolute top-3 right-3 px-2 py-0.5 rounded bg-violet-600/80 text-[10px] font-bold text-white">
                    {reel.duration}
                  </div>
                  <div className="absolute inset-x-3.5 bottom-3.5 space-y-1">
                    <div className="text-[10px] font-semibold tracking-wider text-cyan-300">{reel.meta}</div>
                    <div className="text-sm sm:text-base font-extrabold text-white leading-tight">{reel.title}</div>
                    <p className="text-[11px] text-slate-300 line-clamp-2 hidden sm:block">{reel.subtitle}</p>
                  </div>
                </button>
              ))}
            </div>
          ) : recentProjects.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/15 bg-[#0b0f26]/60 p-10 text-center space-y-2">
              <p className="text-sm font-semibold text-white">No projects yet</p>
              <p className="text-xs text-slate-400">Pick any starter poster above or paste a script to create your first animated film.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {recentProjects.map((p, idx) => {
                const thumb = p.scenes?.find((s) => s.imageUrl)?.imageUrl || fallbackPosters[idx % fallbackPosters.length];
                const totalDur = Math.max(5, Math.round((p.scenes || []).reduce((acc, s) => acc + (s.durationSec || 5), 0)));
                const mm = Math.floor(totalDur / 60);
                const ss = String(totalDur % 60).padStart(2, "0");
                return (
                  <Link
                    key={p.id}
                    href={`/studio/${p.id}`}
                    className="pp-poster-hover relative aspect-[3/4] rounded-2xl overflow-hidden border border-white/12 text-left group block"
                  >
                    <img src={thumb} alt={p.title} className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#060816] via-[#060816]/30 to-transparent" />
                    <div className="absolute top-3 left-3 px-2 py-0.5 rounded bg-black/55 backdrop-blur border border-white/15 text-[10px] font-bold text-white">
                      {(p.scenes?.length || 1)} {(p.scenes?.length || 1) === 1 ? "SCENE" : "SCENES"}
                    </div>
                    <div className="absolute top-3 right-3 px-2 py-0.5 rounded bg-fuchsia-600/80 text-[10px] font-bold text-white">
                      {mm}:{ss}
                    </div>
                    <div className="absolute inset-x-3.5 bottom-3.5 space-y-1">
                      <div className="text-[10px] font-semibold tracking-wider text-cyan-300 uppercase">
                        {p.animationMode === "2d" ? "2D Rig" : p.animationMode === "realistic_explainer" ? "Realistic" : "3D Film"} • {p.aspectRatio}
                      </div>
                      <div className="text-sm sm:text-base font-extrabold text-white leading-tight">
                        {cleanShortTitle(p.title, 34)}
                      </div>
                      <div className="text-[11px] font-semibold text-violet-300 inline-flex items-center gap-1">
                        Open Studio <ArrowRight className="w-3 h-3" />
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      </main>

      {/* Studio Footer */}
      <footer className="border-t border-white/[0.08] bg-[#050712] px-6 py-10">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <div className="flex items-center gap-2.5">
            <span className="font-black tracking-[0.12em] text-white">PIXEL PARADISE</span>
            <span className="text-slate-600">•</span>
            <span>Create Stories. Bring Characters to Life.</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-5">
            <Link href="/dashboard" className="hover:text-white transition">My Projects</Link>
            <Link href="/studio" className="hover:text-white transition">Studio</Link>
            <Link href="/voices" className="hover:text-white transition">Voices</Link>
            <Link href="/library" className="hover:text-white transition">Editor &amp; SFX</Link>
            {authUser?.isOwner && (
              <Link href="/settings" className="text-amber-200 hover:text-amber-100 transition">Owner Admin</Link>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
