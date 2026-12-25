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
  emoji: string;
  gradient: string;
  mode: CreationMode;
  animMode: AnimationMode;
  direction: ThreeDDirection;
  lang: LanguageCode;
  aspect: AspectRatio;
  creative?: string;
  prompt: string;
}

const STORY_ORBS: StoryOrb[] = [
  {
    id: "firefly",
    label: "Little Firefly",
    emoji: "✨",
    gradient: "from-lime-400 via-emerald-500 to-teal-700",
    mode: "description",
    animMode: "3d_cinematic",
    direction: "stylized_3d",
    lang: "english",
    aspect: "9:16",
    creative: "Magical moonlit 3D forest with soft bioluminescent glow",
    prompt:
      "Title: The Little Firefly Who Was Afraid of the Dark\n\nScene 1:\nA tiny glowing firefly named Flicker hides behind a mossy leaf in a shimmering twilight forest.\nNarrator: Every night, Flicker wondered why his little light mattered in such a huge sky.\n\nScene 2:\nA lost baby owl peeks out from a hollow trunk as Flicker bravely lights the forest path home.",
  },
  {
    id: "europa",
    label: "Europa Explorer",
    emoji: "🚀",
    gradient: "from-sky-400 via-blue-600 to-indigo-900",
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
    id: "dino",
    label: "Fern Valley Dino",
    emoji: "🦕",
    gradient: "from-amber-400 via-orange-600 to-stone-800",
    mode: "description",
    animMode: "3d_cinematic",
    direction: "adventure_3d",
    lang: "english",
    aspect: "16:9",
    creative: "Semi-realistic prehistoric adventure through misty fern valleys",
    prompt:
      "Title: Dawn of the Fern Valley\n\nScene 1:\nA young sauropod dinosaur crosses towering Cretaceous tree ferns as golden mist rises.\nNarrator: Millions of years ago, giant herds shaped ancient river valleys.\n\nScene 2:\nA feathered gliding creature dives down from a volcanic ridge to warn the herd.",
  },
  {
    id: "trees",
    label: "Talking Tree (2D)",
    emoji: "🌳",
    gradient: "from-emerald-400 via-green-600 to-emerald-950",
    mode: "script",
    animMode: "2d",
    direction: "auto",
    lang: "english",
    aspect: "9:16",
    prompt:
      "Title: The Secret Life of Trees\n\nScene 1:\nA large cartoon tree with expressive eyes stands in a sunny forest.\nNarrator: Have you ever wondered how trees transport water and nutrients?\n\nScene 2:\nShow an animated cross-section cutaway of the roots underground and trunk with coloured arrows moving upward.\nNarrator: Inside every tree are tiny pathways called xylem that carry water up from the roots!",
  },
  {
    id: "robot",
    label: "Chef Robot",
    emoji: "🤖",
    gradient: "from-cyan-300 via-teal-500 to-slate-800",
    mode: "description",
    animMode: "3d_cinematic",
    direction: "kids_3d",
    lang: "english",
    aspect: "9:16",
    creative: "Warm Pixar-inspired cozy kitchen comedy",
    prompt:
      "A tiny clumsy kitchen robot learns how to flip pancakes for a sleepy cat. Every flip flies higher until the cat catches a glowing golden stack right on its plate!",
  },
  {
    id: "telugu",
    label: "Telugu Story",
    emoji: "🪔",
    gradient: "from-amber-300 via-rose-500 to-purple-900",
    mode: "script",
    animMode: "3d_cinematic",
    direction: "auto",
    lang: "english_telugu",
    aspect: "9:16",
    prompt:
      "Title: చెట్ల రహస్యం\nScene 1:\nA friendly ancient tree glows inside a sunlit emerald forest.\nNarrator: చెట్లు నీటిని వేర్ల నుండి ఆకులకు ఎలా పంపిస్తాయో మీకు తెలుసా?\n\nScene 2:\nShow an underground cutaway of roots pulling shimmering water droplets upward.",
  },
  {
    id: "body",
    label: "Inside Blood",
    emoji: "🧬",
    gradient: "from-rose-500 via-red-700 to-indigo-950",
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
    label: "Coral Reef",
    emoji: "🐢",
    gradient: "from-teal-300 via-cyan-600 to-blue-950",
    mode: "description",
    animMode: "3d_cinematic",
    direction: "realistic_3d",
    lang: "english",
    aspect: "16:9",
    creative: "Bioluminescent underwater adventure with dancing caustics",
    prompt:
      "A serene reef turtle guides a school of glowing lanternfish through a sunlit coral canyon down into a mysterious bioluminescent trench.",
  },
  {
    id: "dragon",
    label: "City Dragon",
    emoji: "🐉",
    gradient: "from-fuchsia-500 via-purple-600 to-slate-900",
    mode: "description",
    animMode: "3d_cinematic",
    direction: "fantasy_3d",
    lang: "english",
    aspect: "9:16",
    creative: "Enchanted twilight rooftop fantasy",
    prompt:
      "A tiny crystal dragon discovers a rooftop bakery in a rainy neon city and accidentally toasts croissants with purple sparkles.",
  },
  {
    id: "friends",
    label: "Paper Rocket",
    emoji: "🪁",
    gradient: "from-yellow-300 via-orange-500 to-pink-700",
    mode: "description",
    animMode: "3d_cinematic",
    direction: "kids_3d",
    lang: "english",
    aspect: "16:9",
    creative: "Uplifting golden-hour friendship story",
    prompt:
      "Two inventive classmates meet on a sunny hillside park to build a paper rocket. When the wind snaps a wing, they repair it together and watch it soar across the golden sky.",
  },
  {
    id: "cat",
    label: "Secret Cat",
    emoji: "🐈",
    gradient: "from-violet-400 via-indigo-600 to-slate-950",
    mode: "description",
    animMode: "3d_cinematic",
    direction: "stylized_3d",
    lang: "english",
    aspect: "9:16",
    creative: "Playful night-time spy caper",
    prompt:
      "At midnight, a sleepy house cat puts on tiny detective goggles and solves the mystery of who stole the missing tuna from the kitchen counter.",
  },
  {
    id: "ancient",
    label: "Ancient Temple",
    emoji: "🏛️",
    gradient: "from-amber-500 via-orange-800 to-zinc-900",
    mode: "description",
    animMode: "3d_cinematic",
    direction: "adventure_3d",
    lang: "english",
    aspect: "16:9",
    creative: "Golden-hour historical wonder with sandstone carvings",
    prompt:
      "A young chronicler carries a lantern through an ancient carved sandstone library hall where brass oil lamps reveal a hidden star map.",
  },
];

const ROTATING_PHRASES = [
  { text: "a tiny brave firefly", orbId: "firefly" },
  { text: "your cat's double life", orbId: "cat" },
  { text: "a robot learning to cook", orbId: "robot" },
  { text: "first footsteps on Europa", orbId: "europa" },
  { text: "how trees drink water", orbId: "trees" },
  { text: "dragons above the city", orbId: "dragon" },
  { text: "dinosaurs at dawn", orbId: "dino" },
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

const DEMO_SHOWS = [
  {
    id: "starter-firefly",
    title: "The Little Firefly",
    creator: "pixel studio",
    badge: "E1",
    subtitle: "Scared of the Dark",
    duration: "0:45",
    accent: "rgba(16, 185, 129, 0.35)",
    cardGrad: "from-emerald-900 via-teal-950 to-black",
    emoji: "✨",
    orbId: "firefly",
  },
  {
    id: "starter-europa",
    title: "Europa Horizon",
    creator: "pixel studio",
    badge: "E1",
    subtitle: "Beneath the Frozen Crust",
    duration: "0:58",
    accent: "rgba(56, 189, 248, 0.35)",
    cardGrad: "from-sky-900 via-indigo-950 to-black",
    emoji: "🚀",
    orbId: "europa",
  },
  {
    id: "starter-trees",
    title: "Secret Life of Trees",
    creator: "pixel studio",
    badge: "E1",
    subtitle: "How Roots Lift Water",
    duration: "0:42",
    accent: "rgba(245, 158, 11, 0.32)",
    cardGrad: "from-amber-900 via-emerald-950 to-black",
    emoji: "🌳",
    orbId: "trees",
  },
];

// Asymmetric desktop positions mimicking Cantina's floating constellation
const LEFT_ORB_POS = [
  "top-[14%] left-[12%]",
  "top-[22%] left-[4%]",
  "top-[30%] left-[9%]",
  "top-[49%] left-[5%]",
  "top-[60%] left-[10%]",
  "top-[72%] left-[4%]",
];
const RIGHT_ORB_POS = [
  "top-[16%] right-[11%]",
  "top-[26%] right-[4%]",
  "top-[37%] right-[10%]",
  "top-[50%] right-[5%]",
  "top-[62%] right-[11%]",
  "top-[73%] right-[5%]",
];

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
      setError("Describe your story or tap a glowing character orb first.");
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

  // Build combined Shows list: user's real saved projects first, then curated starters
  const showItems = [
    ...recentProjects.map((p, idx) => {
      const thumb = p.scenes?.find((s) => s.imageUrl)?.imageUrl;
      const totalDur = Math.max(5, Math.round((p.scenes || []).reduce((acc, s) => acc + (s.durationSec || 5), 0)));
      const mm = Math.floor(totalDur / 60);
      const ss = String(totalDur % 60).padStart(2, "0");
      const accentPalette = [
        "rgba(16, 185, 129, 0.32)",
        "rgba(91, 140, 255, 0.32)",
        "rgba(245, 158, 11, 0.3)",
        "rgba(236, 72, 153, 0.28)",
      ];
      return {
        id: p.id,
        title: p.title.replace(/^#+\s*/, ""),
        creator: p.language === "telugu" ? "Telugu" : p.animationMode === "2d" ? "2D Rigged" : "3D Studio",
        badge: `${p.scenes?.length || 1}S`,
        subtitle: p.scenes?.[0]?.title?.replace(/^Scene \d+\s*[—-]\s*/i, "") || "Open in Studio",
        duration: `${mm}:${ss}`,
        accent: accentPalette[idx % accentPalette.length],
        cardGrad: "from-slate-800 via-slate-950 to-black",
        imageUrl: thumb,
        emoji: p.animationMode === "2d" ? "🎨" : p.animationMode === "realistic_explainer" ? "🔬" : "🎬",
        href: `/studio/${p.id}`,
        orbId: null as string | null,
      };
    }),
    ...DEMO_SHOWS.map((d) => ({ ...d, imageUrl: undefined as string | undefined, href: null as string | null })),
  ];

  const activeShow = showItems[activeShowIdx % showItems.length];
  const nextShow = showItems[(activeShowIdx + 1) % showItems.length];

  const activePhrase = ROTATING_PHRASES[phraseIdx];
  const leftOrbs = STORY_ORBS.slice(0, 6);
  const rightOrbs = STORY_ORBS.slice(6, 12);

  return (
    <div className="min-h-screen cantina-canvas text-white relative overflow-x-clip">
      {/* Minimal Top Navigation Bar (Cantina-inspired) */}
      <header className="sticky top-0 z-40 h-16 px-4 sm:px-8 flex items-center justify-between bg-[#050708]/75 backdrop-blur-xl border-b border-white/[0.06]">
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          className="text-lg sm:text-xl font-black tracking-tight text-emerald-400 hover:text-emerald-300 transition"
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
            className="px-4 py-2 rounded-full text-sm font-semibold border border-white/15 bg-white/[0.04] hover:bg-white/[0.1] text-white transition"
          >
            Sign In
          </Link>
          <Link
            href="/dashboard"
            className="px-4 py-2 rounded-full text-sm font-bold bg-white text-black hover:bg-emerald-300 transition"
          >
            My Shows
          </Link>
        </div>

        <button
          type="button"
          aria-label="Open menu"
          onClick={() => setMobileMenu((v) => !v)}
          className="md:hidden w-10 h-10 rounded-full border border-white/15 bg-white/[0.05] flex items-center justify-center text-white"
        >
          {mobileMenu ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </header>

      {/* Mobile Dropdown Menu */}
      {mobileMenu && (
        <div className="md:hidden fixed inset-x-3 top-[72px] z-50 rounded-2xl border border-white/15 bg-[#090d0e]/95 backdrop-blur-xl p-4 space-y-2 shadow-2xl">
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
              className="block px-3 py-2.5 rounded-xl text-sm font-medium text-slate-200 hover:bg-white/10"
            >
              {item.label}
            </Link>
          ))}
        </div>
      )}

      {/* Full-Viewport Hero Playground */}
      <section className="relative min-h-[calc(100vh-64px)] flex flex-col items-center justify-center px-4 py-10 sm:py-14">
        {/* Desktop Floating Inspiration Constellation */}
        <div className="hidden lg:block pointer-events-none absolute inset-0 max-w-[1440px] mx-auto">
          {leftOrbs.map((orb, i) => (
            <button
              key={orb.id}
              type="button"
              onClick={() => applyOrb(orb)}
              title={`Try "${orb.label}"`}
              style={{ animationDelay: `${i * 0.7}s` }}
              className={`pointer-events-auto cantina-orb-float absolute ${LEFT_ORB_POS[i]} group`}
            >
              <div
                className={`w-14 h-14 xl:w-16 xl:h-16 rounded-full bg-gradient-to-br ${orb.gradient} ring-2 ring-white/20 group-hover:ring-emerald-300 shadow-[0_10px_30px_rgba(0,0,0,0.6)] flex items-center justify-center text-2xl xl:text-3xl transition-transform duration-200 group-hover:scale-110`}
              >
                {orb.emoji}
              </div>
              <span className="mt-1.5 block text-[10px] font-semibold text-slate-400 opacity-0 group-hover:opacity-100 transition text-center whitespace-nowrap">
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
              style={{ animationDelay: `${i * 0.8 + 0.3}s` }}
              className={`pointer-events-auto cantina-orb-float absolute ${RIGHT_ORB_POS[i]} group`}
            >
              <div
                className={`w-14 h-14 xl:w-16 xl:h-16 rounded-full bg-gradient-to-br ${orb.gradient} ring-2 ring-white/20 group-hover:ring-emerald-300 shadow-[0_10px_30px_rgba(0,0,0,0.6)] flex items-center justify-center text-2xl xl:text-3xl transition-transform duration-200 group-hover:scale-110`}
              >
                {orb.emoji}
              </div>
              <span className="mt-1.5 block text-[10px] font-semibold text-slate-400 opacity-0 group-hover:opacity-100 transition text-center whitespace-nowrap">
                {orb.label}
              </span>
            </button>
          ))}
        </div>

        {/* Center Hero Headline + Single Glowing Composer */}
        <div className="relative z-10 w-full max-w-[680px] flex flex-col items-center gap-6">
          <div className="text-center space-y-1">
            <h1 className="text-3xl sm:text-5xl md:text-[54px] font-bold tracking-tight leading-[1.08] text-white">
              Imagine a story about
            </h1>
            <button
              type="button"
              onClick={() => {
                const match = STORY_ORBS.find((o) => o.id === activePhrase.orbId);
                if (match) applyOrb(match);
              }}
              className="text-3xl sm:text-5xl md:text-[54px] font-light italic tracking-tight leading-[1.12] text-emerald-400 hover:text-emerald-300 transition cursor-pointer"
              title="Tap to load this story idea"
            >
              {activePhrase.text}
            </button>
          </div>

          {/* Mobile Compact Orb Strip */}
          <div className="flex lg:hidden items-center gap-2.5 overflow-x-auto max-w-full pb-1 px-1">
            {STORY_ORBS.slice(0, 7).map((orb) => (
              <button
                key={orb.id}
                type="button"
                onClick={() => applyOrb(orb)}
                className="shrink-0 flex flex-col items-center gap-1"
              >
                <div className={`w-11 h-11 rounded-full bg-gradient-to-br ${orb.gradient} ring-1 ring-white/25 flex items-center justify-center text-lg shadow-lg`}>
                  {orb.emoji}
                </div>
                <span className="text-[9px] text-slate-400">{orb.label.split(" ")[0]}</span>
              </button>
            ))}
          </div>

          {/* Above-Composer Quick Pills */}
          <div className="w-full space-y-2.5">
            <div className="flex items-center justify-between px-1">
              <button
                type="button"
                onClick={() => setStyleOpen((v) => !v)}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/[0.06] border border-white/12 text-xs font-semibold text-white hover:bg-white/[0.12] transition"
              >
                <span className="w-4 h-4 rounded-full bg-gradient-to-br from-emerald-400 to-sky-500 inline-block" />
                {modeLabel}
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              <button
                type="button"
                onClick={cycleDuration}
                title="Click to cycle duration"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.06] border border-white/12 text-xs font-semibold text-white hover:bg-white/[0.12] transition"
              >
                <Clock className="w-3.5 h-3.5 text-emerald-300" />
                {targetDurationSec === 0 ? "Auto" : `${targetDurationSec}s`}
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>
            </div>

            {/* Single Glowing Composer Box */}
            <div className="cantina-composer rounded-[24px] p-3.5 sm:p-4 space-y-3 relative">
              <textarea
                ref={textareaRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                rows={4}
                placeholder="Imagine anything. Paste your script or tap a glowing orb to try an idea..."
                className="w-full bg-transparent text-white placeholder:text-slate-500 text-sm sm:text-base leading-relaxed resize-none focus:outline-none px-1 pt-0.5"
              />

              {/* Inline Reference Video Preview Chip */}
              {refVideo && (
                <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white/[0.05] border border-emerald-400/25 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <Film className="w-4 h-4 text-emerald-300 shrink-0" />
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
                    title="Pick a quick story or character idea"
                    className={`w-9 h-9 rounded-full border flex items-center justify-center transition ${
                      castOpen
                        ? "bg-emerald-500/20 border-emerald-400 text-emerald-200"
                        : "bg-white/[0.05] border-white/12 text-slate-200 hover:bg-white/[0.1]"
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
                        ? "bg-emerald-500/20 border-emerald-400 text-emerald-200"
                        : "bg-white/[0.05] border-white/12 text-slate-200 hover:bg-white/[0.1]"
                    }`}
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" /> Style
                  </button>

                  <button
                    type="button"
                    onClick={cycleAspect}
                    title="Cycle aspect ratio"
                    className="px-3 h-9 rounded-full border border-white/12 bg-white/[0.05] hover:bg-white/[0.1] text-xs font-semibold text-slate-200 transition"
                  >
                    {aspectRatio}
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowRefBox((v) => !v)}
                    className={`px-3 h-9 rounded-full border text-xs font-semibold inline-flex items-center gap-1.5 transition ${
                      showRefBox || refVideo
                        ? "bg-sky-500/20 border-sky-400 text-sky-200"
                        : "bg-white/[0.05] border-white/12 text-slate-200 hover:bg-white/[0.1]"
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

            {/* Quick Story/Cast Picker Popover */}
            {castOpen && (
              <div className="rounded-2xl border border-white/15 bg-[#090d0e]/95 backdrop-blur-xl p-3 grid grid-cols-2 sm:grid-cols-3 gap-2 shadow-2xl">
                {STORY_ORBS.map((orb) => (
                  <button
                    key={orb.id}
                    type="button"
                    onClick={() => applyOrb(orb)}
                    className="flex items-center gap-2 px-2.5 py-2 rounded-xl bg-white/[0.04] hover:bg-emerald-500/15 border border-white/10 hover:border-emerald-400/50 text-left text-xs transition"
                  >
                    <span className={`w-7 h-7 rounded-full bg-gradient-to-br ${orb.gradient} flex items-center justify-center text-sm shrink-0`}>
                      {orb.emoji}
                    </span>
                    <span className="truncate font-medium text-slate-100">{orb.label}</span>
                  </button>
                ))}
              </div>
            )}

            {/* Collapsible Style & Advanced Settings Drawer */}
            {styleOpen && (
              <div className="rounded-2xl border border-emerald-400/25 bg-[#090d0e]/95 backdrop-blur-xl p-4 space-y-4 shadow-2xl text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white">Studio Direction &amp; Options</span>
                  <button type="button" onClick={() => setStyleOpen(false)} className="text-slate-400 hover:text-white">
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Animation Mode */}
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
                          ? "bg-emerald-500/20 border-emerald-400 text-emerald-100"
                          : "bg-white/[0.04] border-white/10 text-slate-300 hover:border-white/25"
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>

                {/* 3D Visual Direction Chips */}
                {animationMode !== "2d" && (
                  <div className="flex flex-wrap gap-1.5">
                    {THREE_D_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setThreeDDirection(opt.value)}
                        className={`px-2.5 py-1 rounded-full border transition ${
                          threeDDirection === opt.value
                            ? "bg-emerald-500/25 border-emerald-400 text-emerald-100 font-semibold"
                            : "bg-white/[0.04] border-white/10 text-slate-300 hover:border-white/25"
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
                    <select value={language} onChange={(e) => setLanguage(e.target.value as LanguageCode)} className="studio-input text-xs py-2 bg-black/60">
                      <option value="english">English</option>
                      <option value="telugu">Telugu</option>
                      <option value="english_telugu">English + Telugu</option>
                      <option value="other">Other</option>
                    </select>
                  </label>
                  <label className="space-y-1 text-slate-400">
                    <span>Subtitle Style</span>
                    <select value={subtitleStyle} onChange={(e) => setSubtitleStyle(e.target.value as CaptionStyle)} className="studio-input text-xs py-2 bg-black/60">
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
                    className="studio-input text-xs py-2 bg-black/60"
                  />
                </label>

                <div className="space-y-1.5 pt-1 border-t border-white/10">
                  <label className="flex items-center gap-2 text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={useExistingCharacters}
                      onChange={(e) => setUseExistingCharacters(e.target.checked)}
                      className="accent-emerald-400"
                    />
                    <span>Continue characters from an existing project (OFF = fresh unique cast)</span>
                  </label>
                  {useExistingCharacters && (
                    <select
                      value={sourceCharacterProjectId}
                      onChange={(e) => setSourceCharacterProjectId(e.target.value)}
                      className="studio-input text-xs py-1.5 bg-black/60"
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
              <div className="rounded-2xl border border-dashed border-sky-400/35 bg-[#090d0e]/95 p-4 space-y-3 text-xs shadow-2xl">
                {!refVideo ? (
                  <label className="flex flex-col items-center justify-center py-4 px-4 rounded-xl border border-white/12 bg-black/40 hover:border-sky-400/60 cursor-pointer transition text-center gap-1.5">
                    {refUploading ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin text-sky-300" />
                        <span className="text-sky-200">Analyzing with FFprobe &amp; extracting keyframes...</span>
                      </>
                    ) : (
                      <>
                        <Upload className="w-5 h-5 text-sky-300" />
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
                            refStrength === st ? "bg-sky-500/25 border-sky-400 text-sky-100" : "bg-white/[0.04] border-white/10 text-slate-400"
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
                            className="accent-emerald-400"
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
              <div className="rounded-2xl border border-emerald-500/35 bg-[#081210]/95 p-4 space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-white inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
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
                      <div className="text-[10px] text-emerald-300 capitalize">{st.status.replace(/_/g, " ")}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <p className="text-center text-[11px] text-slate-500 leading-relaxed pt-1">
              Unique characters &amp; shots created per script automatically — free AI frames, English &amp; Telugu MP3 voices, and MP4 export included (₹0, no card).
            </p>
          </div>
        </div>

        {/* Bottom Scroll Cue */}
        <button
          type="button"
          onClick={() => showsRef.current?.scrollIntoView({ behavior: "smooth" })}
          className="relative z-10 mt-10 flex flex-col items-center gap-2 text-xs font-medium text-slate-300 hover:text-white transition"
        >
          <span>Click to browse shows</span>
          <span className="w-9 h-9 rounded-full bg-emerald-400 text-black flex items-center justify-center shadow-[0_0_24px_rgba(52,211,153,0.55)] hover:scale-110 transition">
            <ArrowDown className="w-4 h-4" />
          </span>
        </button>
      </section>

      {/* Cantina-Style Full-Bleed Shows Carousel */}
      <section
        ref={showsRef}
        id="shows"
        className="relative min-h-[90vh] flex flex-col items-center justify-center px-4 py-16 overflow-hidden border-t border-white/[0.06]"
      >
        {/* Dynamic Ambient Blurred Wash */}
        <div
          className="pointer-events-none absolute inset-0 transition-all duration-700"
          style={{
            background: `radial-gradient(circle at 50% 50%, ${activeShow.accent} 0%, rgba(5,7,8,0.92) 62%, #050708 100%)`,
          }}
        />

        <div className="relative z-10 w-full max-w-4xl flex flex-col items-center gap-7">
          {/* Show Header */}
          <div className="flex items-center gap-3">
            <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${activeShow.cardGrad} border border-white/20 flex items-center justify-center text-xl shadow-xl`}>
              {activeShow.emoji}
            </div>
            <div className="text-left">
              <div className="text-lg sm:text-xl font-bold text-white leading-tight">{activeShow.title}</div>
              <div className="text-xs text-slate-300">
                Created by <span className="text-white font-semibold">{activeShow.creator}</span>
              </div>
            </div>
          </div>

          {/* Centered Active 9:16 Card + Dimmed Next Preview Card */}
          <div className="flex items-center justify-center gap-5 w-full">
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
              className="relative w-[260px] sm:w-[300px] aspect-[9/16] rounded-[26px] overflow-hidden border border-white/20 shadow-[0_30px_80px_rgba(0,0,0,0.75)] group text-left transition-transform duration-300 hover:scale-[1.02]"
            >
              {activeShow.imageUrl ? (
                <img src={activeShow.imageUrl} alt={activeShow.title} className="absolute inset-0 w-full h-full object-cover" />
              ) : (
                <div className={`absolute inset-0 bg-gradient-to-b ${activeShow.cardGrad} flex items-center justify-center text-7xl`}>
                  {activeShow.emoji}
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/15 to-transparent" />
              <span className="absolute top-4 right-4 w-9 h-9 rounded-full bg-black/45 backdrop-blur-md border border-white/20 flex items-center justify-center text-white group-hover:bg-emerald-400 group-hover:text-black transition">
                <Play className="w-4 h-4 fill-current ml-0.5" />
              </span>
              <div className="absolute inset-x-4 bottom-4 space-y-1.5">
                <span className="inline-block text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-white">
                  {activeShow.badge}
                </span>
                <div className="text-base font-extrabold text-white line-clamp-2">{activeShow.subtitle}</div>
                <div className="text-[11px] text-slate-300 flex items-center justify-between">
                  <span>{activeShow.href ? "Open in Studio" : "Try this starter"}</span>
                  <span>{activeShow.duration}</span>
                </div>
              </div>
            </button>

            {/* Dimmed Next Preview Card */}
            <button
              type="button"
              onClick={() => setActiveShowIdx((i) => (i + 1) % showItems.length)}
              className="hidden sm:block relative w-[200px] aspect-[9/16] rounded-[22px] overflow-hidden border border-white/12 opacity-60 hover:opacity-90 transition text-left"
            >
              {nextShow.imageUrl ? (
                <img src={nextShow.imageUrl} alt={nextShow.title} className="absolute inset-0 w-full h-full object-cover" />
              ) : (
                <div className={`absolute inset-0 bg-gradient-to-b ${nextShow.cardGrad} flex items-center justify-center text-5xl`}>
                  {nextShow.emoji}
                </div>
              )}
              <div className="absolute inset-0 bg-black/45" />
              <div className="absolute inset-x-3 bottom-3 space-y-1">
                <span className="inline-block text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/15 text-white">
                  {nextShow.badge}
                </span>
                <div className="text-xs font-bold text-white line-clamp-2">{nextShow.title}</div>
              </div>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setActiveShowIdx((i) => (i + 1) % showItems.length)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-white/15 bg-black/45 backdrop-blur-md text-xs font-semibold text-white hover:bg-white/10 transition"
          >
            Next show
            <span className="w-5 h-5 rounded-full bg-white text-black flex items-center justify-center">
              <ChevronDown className="w-3.5 h-3.5" />
            </span>
          </button>
        </div>
      </section>

      {/* Bottom Conversion CTA & Minimal Footer */}
      <footer className="relative z-10 border-t border-white/[0.06] bg-[#050708] px-6 py-16 text-center space-y-8">
        <div className="max-w-xl mx-auto space-y-3">
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
            Create your own shows
          </h2>
          <p className="text-sm text-slate-400">
            Every story, every unique character, free frames, English &amp; Telugu MP3 voices, and real MP4 export.
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={() => {
                window.scrollTo({ top: 0, behavior: "smooth" });
                textareaRef.current?.focus();
              }}
              className="px-7 py-3.5 rounded-full bg-emerald-400 hover:bg-emerald-300 text-black text-sm font-extrabold shadow-[0_0_32px_rgba(52,211,153,0.4)] transition inline-flex items-center gap-2"
            >
              <Sparkles className="w-4 h-4" /> Start Creating Free
            </button>
          </div>
        </div>

        <div className="max-w-6xl mx-auto pt-8 border-t border-white/[0.06] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <span>© 2026 Pixel Paradise AI Studio</span>
          <div className="flex items-center gap-5">
            <Link href="/dashboard" className="hover:text-slate-300 transition">My Shows</Link>
            <Link href="/studio" className="hover:text-slate-300 transition">Studio</Link>
            <Link href="/voices" className="hover:text-slate-300 transition">Voices</Link>
            <Link href="/settings" className="hover:text-slate-300 transition">Settings</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
