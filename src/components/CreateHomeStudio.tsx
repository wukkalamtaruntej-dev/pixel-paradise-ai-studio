"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Film,
  Layers,
  Loader2,
  Mic,
  Pause,
  Play,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Upload,
  Volume2,
  X,
} from "lucide-react";
import { SiteFooter, SiteHeader, type PublicUserSummary } from "@/components/SiteChrome";
import {
  HERO_DEMO_EXAMPLE,
  SCREENING_REELS,
  STARTER_STORIES,
  TELUGU_VOICE_SAMPLES,
  type ScreeningReel,
  type StarterCategory,
  type StoryCard,
} from "@/data/starterStories";
import { FREE_TIER_LIMITS, FREE_TIER_SUMMARY_ROWS } from "@/lib/limits";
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

function ScreeningVideoCard({
  reel,
  onUseScript,
}: {
  reel: ScreeningReel;
  onUseScript: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  function togglePlayback() {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      void v.play();
      setPlaying(true);
    } else {
      v.pause();
      setPlaying(false);
    }
  }

  return (
    <article className="pp-poster-hover rounded-2xl overflow-hidden border border-white/15 bg-[#0b0f26] flex flex-col">
      <div className="relative aspect-[3/4] bg-black overflow-hidden">
        <video
          ref={videoRef}
          src={reel.videoSrc}
          poster={reel.poster}
          muted
          loop
          playsInline
          preload="none"
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#060816] via-[#060816]/15 to-transparent" />
        <div className="absolute top-3 left-3 px-2 py-0.5 rounded bg-black/70 border border-white/15 text-xs font-bold text-white">
          {reel.scenes}
        </div>
        <div className="absolute top-3 right-3 px-2 py-0.5 rounded bg-violet-700/90 text-xs font-bold text-white">
          {reel.duration}
        </div>
        <button
          type="button"
          onClick={togglePlayback}
          aria-label={playing ? `Pause ${reel.title} sample video` : `Play ${reel.title} sample video`}
          aria-pressed={playing}
          className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-black/75 hover:bg-violet-600 border border-white/25 px-3 py-1.5 text-xs font-bold text-white transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
        >
          {playing ? <Pause className="w-3.5 h-3.5" aria-hidden="true" /> : <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />}
          {playing ? "Pause" : "Play clip"}
        </button>
      </div>

      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div className="space-y-1">
          <div className="text-xs font-semibold tracking-wider text-cyan-300">{reel.meta}</div>
          <h3 className="text-base font-extrabold text-white leading-snug">{reel.title}</h3>
          <p className="text-xs text-slate-300 leading-relaxed">{reel.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={onUseScript}
          className="w-full py-2 rounded-lg border border-white/15 bg-white/[0.06] hover:bg-violet-600/35 hover:border-violet-400 text-xs font-bold text-white inline-flex items-center justify-center gap-1.5 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
        >
          Try a similar script <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>
    </article>
  );
}

export function CreateHomeStudio({ initialUser }: { initialUser: PublicUserSummary | null }) {
  const router = useRouter();
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const [styleOpen, setStyleOpen] = useState(false);
  const [castOpen, setCastOpen] = useState(false);
  const [showRefBox, setShowRefBox] = useState(false);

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
  const [quality] = useState<QualityPreset>("standard");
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

  // Only fetch /api/projects when the server confirmed a signed-in user (prevents 401 console error!)
  useEffect(() => {
    if (!initialUser) return;
    fetch("/api/projects")
      .then((r) => (r.ok ? r.json() : { projects: [] }))
      .then((d) => {
        const list = (d.projects || []) as Project[];
        setRecentProjects(list.slice(0, 8));
        const withChars = list.filter((p) => (p.projectCharacters || []).some((c) => c.archetype !== "narrator"));
        setExistingProjects(withChars);
        if (withChars[0]) setSourceCharacterProjectId((prev) => prev || withChars[0].id);
      })
      .catch(() => {});
  }, [initialUser]);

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
      setError("Write a story idea or pick a starter card below to begin.");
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
      if (res.status === 401) {
        router.push("/login?next=/");
        return;
      }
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
    const opts = [0, 15, 30, FREE_TIER_LIMITS.maxVideoDurationSec];
    const idx = opts.indexOf(targetDurationSec);
    setTargetDurationSec(opts[(idx + 1) % opts.length]);
  };

  const filteredCards =
    category === "all" ? STARTER_STORIES : STARTER_STORIES.filter((c) => c.category === category);

  const fallbackPosters = ["/shows/europa.webp", "/shows/firefly.webp", "/shows/dragon.webp", "/shows/trees.webp"];

  return (
    <div className="min-h-screen pp-stage-canvas text-white relative overflow-x-clip flex flex-col">
      <SiteHeader user={initialUser} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-8 pt-8 sm:pt-12 pb-16 space-y-16">
        {/* HERO: Left Script-to-Video Composer + Right Real Muted Video Proof */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href="#free-limits"
                  className="inline-flex items-center gap-2 px-3 py-1 rounded-md border border-cyan-400/35 bg-cyan-950/45 text-xs font-bold text-cyan-200 hover:border-cyan-300 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
                >
                  Free ₹0 Mode • Up to {FREE_TIER_LIMITS.maxVideoDurationSec}s MP4
                </a>
                <Link
                  href="/faq"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-emerald-400/35 bg-emerald-950/45 text-xs font-bold text-emerald-200 hover:border-emerald-300 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" aria-hidden="true" />
                  Family-Safe Filter On
                </Link>
              </div>

              <h1 className="text-3xl sm:text-5xl xl:text-[52px] font-black tracking-tight leading-[1.08] text-white">
                Turn one script into a{" "}
                <span className="pp-gradient-flow bg-gradient-to-r from-violet-300 via-fuchsia-400 to-cyan-300 bg-clip-text text-transparent">
                  living animated world.
                </span>
              </h1>
              <p className="text-sm sm:text-base text-slate-200 max-w-xl leading-relaxed">
                Paste a story idea or full script. Pixel Paradise plans each scene, adds English or Telugu (<span lang="te">తెలుగు</span>) voices, and exports real MP4 videos.
              </p>
            </div>

            {/* Script-to-Video Composer Box */}
            <div className="pp-slate-card rounded-2xl overflow-hidden">
              <div className="px-4 py-2.5 border-b border-white/10 flex flex-wrap items-center justify-between gap-2 bg-black/30">
                <div className="flex items-center gap-2 text-xs text-slate-200 font-medium">
                  <span
                    className="inline-flex items-center gap-1.5"
                    title="Your script is turned into scenes, voices, and an MP4 video."
                  >
                    <Film className="w-3.5 h-3.5 text-cyan-300" aria-hidden="true" />
                    Script-to-Video Box
                  </span>
                  <span className="text-slate-500" aria-hidden="true">•</span>
                  <span className="text-cyan-200">{aspectRatio}</span>
                </div>

                {/* Visible English / Telugu Switch */}
                <div className="flex items-center gap-1 rounded-lg bg-black/50 p-0.5 border border-white/15 text-xs font-semibold" role="group" aria-label="Voice language">
                  {(
                    [
                      { id: "english", label: "English" },
                      { id: "telugu", label: "తెలుగు" },
                      { id: "english_telugu", label: "Both" },
                    ] as const
                  ).map((langOpt) => (
                    <button
                      key={langOpt.id}
                      type="button"
                      aria-pressed={language === langOpt.id}
                      onClick={() => setLanguage(langOpt.id)}
                      className={`px-2.5 py-1 rounded-md transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
                        language === langOpt.id
                          ? "bg-violet-600 text-white"
                          : "text-slate-300 hover:text-white"
                      }`}
                    >
                      {langOpt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label htmlFor="script-input" className="text-xs font-semibold text-slate-200">
                    Your story idea or script
                  </label>
                  <div className="flex items-center gap-1 rounded-lg bg-black/40 p-0.5 border border-white/10 text-xs font-semibold" role="group" aria-label="Animation style">
                    {(
                      [
                        { id: "3d_cinematic", label: "3D Film", tip: "Cinematic 3D scenes with depth and lighting" },
                        { id: "realistic_explainer", label: "Realistic", tip: "Documentary & realistic visual style" },
                        { id: "2d", label: "2D Cartoon", tip: "Simple 2D animated talking characters & diagrams" },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        title={m.tip}
                        aria-pressed={animationMode === m.id}
                        onClick={() => {
                          setAnimationMode(m.id);
                          setEngine(m.id === "2d" ? "2d_scripted" : "generative_ai");
                        }}
                        className={`px-2.5 py-1 rounded-md transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
                          animationMode === m.id
                            ? "bg-violet-600 text-white"
                            : "text-slate-300 hover:text-white"
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                <textarea
                  id="script-input"
                  ref={textareaRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  rows={4}
                  placeholder="Write a story idea or paste dialogues — e.g. 'A tiny firefly guides a lost owl through a moonlit forest…'"
                  className="w-full rounded-xl bg-black/35 border border-white/15 px-3.5 py-2.5 text-white placeholder:text-slate-400 text-sm sm:text-[15px] leading-relaxed resize-none focus:outline-none focus:ring-2 focus:ring-cyan-300 focus:border-cyan-300"
                />

                {refVideo && (
                  <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-cyan-950/40 border border-cyan-400/30 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <Film className="w-4 h-4 text-cyan-300 shrink-0" aria-hidden="true" />
                      <span className="truncate text-slate-100">
                        Reference clip: {refVideo.width}×{refVideo.height} • {refVideo.durationSec}s
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleDeleteRef()}
                      className="text-rose-200 hover:underline inline-flex items-center gap-1 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 rounded"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" /> Remove
                    </button>
                  </div>
                )}

                {/* Composer Toolbar — Plain Language + Tooltips */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-2 border-t border-white/10">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      title="Pick a ready-made starter story idea"
                      aria-expanded={castOpen}
                      onClick={() => {
                        setCastOpen((v) => !v);
                        setStyleOpen(false);
                      }}
                      className={`px-2.5 h-9 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
                        castOpen
                          ? "bg-violet-500/30 border-violet-300 text-white"
                          : "bg-white/[0.06] border-white/15 text-slate-100 hover:bg-white/10"
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5 text-fuchsia-300" aria-hidden="true" /> Starter Ideas
                    </button>

                    <button
                      type="button"
                      title="Customize visual look, subtitle style, and character continuity"
                      aria-expanded={styleOpen}
                      onClick={() => {
                        setStyleOpen((v) => !v);
                        setCastOpen(false);
                      }}
                      className={`px-2.5 h-9 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
                        styleOpen
                          ? "bg-violet-500/30 border-violet-300 text-white"
                          : "bg-white/[0.06] border-white/15 text-slate-100 hover:bg-white/10"
                      }`}
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5 text-cyan-300" aria-hidden="true" /> Options
                    </button>

                    <button
                      type="button"
                      title="Switch video shape between 16:9 YouTube, 9:16 Shorts, and 1:1 Square"
                      aria-label={`Aspect ratio ${aspectRatio}. Click to change.`}
                      onClick={cycleAspect}
                      className="px-2.5 h-9 rounded-lg border border-white/15 bg-white/[0.06] hover:bg-white/10 text-xs font-semibold text-slate-100 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
                    >
                      {aspectRatio}
                    </button>

                    <button
                      type="button"
                      title="Target video length (Auto fits your script, up to 60s on Free ₹0 Mode)"
                      aria-label={`Duration ${targetDurationSec === 0 ? "Auto" : `${targetDurationSec} seconds`}. Click to change.`}
                      onClick={cycleDuration}
                      className="px-2.5 h-9 rounded-lg border border-white/15 bg-white/[0.06] hover:bg-white/10 text-xs font-semibold text-slate-100 inline-flex items-center gap-1 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
                    >
                      <Clock className="w-3.5 h-3.5 text-violet-300" aria-hidden="true" />
                      {targetDurationSec === 0 ? "Auto length" : `${targetDurationSec}s`}
                    </button>

                    <button
                      type="button"
                      title="Optional: upload a short reference clip to guide camera pacing and style"
                      aria-expanded={showRefBox}
                      onClick={() => setShowRefBox((v) => !v)}
                      className={`px-2.5 h-9 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
                        showRefBox || refVideo
                          ? "bg-cyan-500/25 border-cyan-300 text-cyan-100"
                          : "bg-white/[0.06] border-white/15 text-slate-100 hover:bg-white/10"
                      }`}
                    >
                      <Upload className="w-3.5 h-3.5" aria-hidden="true" /> Ref video
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={creating}
                    onClick={() => void handleGenerate()}
                    className="pp-cta-btn w-full sm:w-auto px-5 h-10 rounded-xl text-sm font-bold text-white inline-flex items-center justify-center gap-2 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 shrink-0"
                  >
                    {creating ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> : <Sparkles className="w-4 h-4" aria-hidden="true" />}
                    <span>{creating ? "Creating…" : "Generate Film"}</span>
                    {!creating && <ArrowRight className="w-4 h-4" aria-hidden="true" />}
                  </button>
                </div>
              </div>
            </div>

            {castOpen && (
              <div className="rounded-xl border border-violet-400/30 bg-[#0c1029] p-3 grid grid-cols-1 sm:grid-cols-2 gap-2 shadow-2xl">
                {STARTER_STORIES.map((card) => (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => applyStory(card)}
                    className="flex items-center gap-2.5 p-2 rounded-lg bg-white/[0.05] hover:bg-violet-500/25 border border-white/10 hover:border-fuchsia-400/50 text-left text-xs transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
                  >
                    <Image src={card.image} alt={card.label} width={44} height={44} className="w-11 h-11 rounded-md object-cover shrink-0" />
                    <span className="min-w-0">
                      <span className="block font-bold text-white">{card.label}</span>
                      <span className="block text-xs text-slate-300">{card.tag}</span>
                    </span>
                  </button>
                ))}
              </div>
            )}

            {styleOpen && (
              <div className="rounded-xl border border-violet-400/30 bg-[#0c1029] p-4 space-y-4 shadow-2xl text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-white">Visual look, subtitles &amp; characters</span>
                  <button type="button" aria-label="Close options" onClick={() => setStyleOpen(false)} className="text-slate-300 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 rounded p-1">
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>

                {animationMode !== "2d" && (
                  <div className="space-y-1.5">
                    <span className="text-xs font-semibold text-slate-300">Visual look</span>
                    <div className="flex flex-wrap gap-1.5">
                      {THREE_D_OPTIONS.map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          aria-pressed={threeDDirection === opt.value}
                          onClick={() => setThreeDDirection(opt.value)}
                          className={`px-2.5 py-1 rounded-md border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
                            threeDDirection === opt.value
                              ? "bg-cyan-500/25 border-cyan-300 text-white font-semibold"
                              : "bg-white/[0.05] border-white/15 text-slate-200 hover:border-violet-400/50"
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="space-y-1 text-slate-200">
                    <span>Subtitle style</span>
                    <select value={subtitleStyle} onChange={(e) => setSubtitleStyle(e.target.value as CaptionStyle)} className="studio-input text-xs py-2 bg-[#070918]">
                      <option value="bold_outline">Bold White Outlined</option>
                      <option value="word_highlight">Word Highlight</option>
                      <option value="word_pop">Word-by-Word Pop</option>
                      <option value="action_hook">Yellow Action Hook</option>
                      <option value="cinema">Simple Clean</option>
                      <option value="none">None</option>
                    </select>
                  </label>
                  <label className="space-y-1 text-slate-200">
                    <span>Extra style notes (optional)</span>
                    <input
                      value={creativeDirection}
                      onChange={(e) => setCreativeDirection(e.target.value)}
                      placeholder="e.g. Warm golden sunset lighting"
                      className="studio-input text-xs py-2 bg-[#070918]"
                    />
                  </label>
                </div>

                {initialUser && (
                  <div className="space-y-1.5 pt-2 border-t border-white/10">
                    <label className="flex items-center gap-2 text-slate-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={useExistingCharacters}
                        onChange={(e) => setUseExistingCharacters(e.target.checked)}
                        className="accent-fuchsia-500"
                      />
                      <span>Reuse characters from a saved project</span>
                    </label>
                    {useExistingCharacters && (
                      <select
                        value={sourceCharacterProjectId}
                        onChange={(e) => setSourceCharacterProjectId(e.target.value)}
                        className="studio-input text-xs py-1.5 bg-[#070918]"
                      >
                        {existingProjects.length === 0 && (
                          <option value="">No saved projects with characters yet</option>
                        )}
                        {existingProjects.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.title}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                )}
              </div>
            )}

            {showRefBox && (
              <div className="rounded-xl border border-dashed border-cyan-400/40 bg-[#0c1029] p-4 space-y-3 text-xs shadow-2xl">
                {!refVideo ? (
                  <label className="flex flex-col items-center justify-center py-4 px-4 rounded-lg border border-white/15 bg-[#070918] hover:border-cyan-300 cursor-pointer transition text-center gap-1.5">
                    {refUploading ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin text-cyan-300" aria-hidden="true" />
                        <span className="text-cyan-200">Reading video details &amp; extracting frames…</span>
                      </>
                    ) : (
                      <>
                        <Upload className="w-5 h-5 text-cyan-300" aria-hidden="true" />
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
                        <img key={kf} src={kf} alt={`Reference frame ${i + 1}`} className="w-full aspect-video object-cover rounded-md border border-white/15" />
                      ))}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-slate-300">Strength:</span>
                      {(["low", "medium", "high"] as ReferenceStrength[]).map((st) => (
                        <button
                          key={st}
                          type="button"
                          aria-pressed={refStrength === st}
                          onClick={() => setRefStrength(st)}
                          className={`px-2 py-0.5 rounded-md capitalize border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
                            refStrength === st ? "bg-cyan-500/25 border-cyan-300 text-white" : "bg-white/[0.05] border-white/15 text-slate-300"
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-1">
                      {FOLLOW_LABELS.map(([key, label]) => (
                        <label key={key} className="flex items-center gap-1.5 text-xs text-slate-200 cursor-pointer">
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
                {refError && <div className="text-rose-200">{refError}</div>}
              </div>
            )}

            {error && (
              <div role="alert" className="rounded-lg border border-rose-500/50 bg-rose-950/60 px-4 py-2.5 text-xs text-rose-100 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                {error}
              </div>
            )}

            {stages && (
              <div className="rounded-xl border border-violet-400/35 bg-[#0e122d] p-4 space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-white inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-cyan-300" aria-hidden="true" />
                    Production Plan Ready — Opening Studio…
                  </span>
                  {createdProjectId && (
                    <button type="button" onClick={() => router.push(`/studio/${createdProjectId}`)} className="pp-cta-btn px-3 py-1 rounded-lg font-bold text-white">
                      Open
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* RIGHT: Real Muted Auto-Playing Sample Video + Script-In → Video-Out Proof */}
          <div className="lg:col-span-5 flex flex-col items-center gap-4">
            <div className="w-full max-w-[320px] rounded-2xl overflow-hidden border border-violet-400/40 bg-[#0b0f26] shadow-[0_30px_80px_rgba(2,4,14,0.85)]">
              <div className="relative aspect-[3/4] bg-black">
                <video
                  src={HERO_DEMO_EXAMPLE.videoSrc}
                  poster={HERO_DEMO_EXAMPLE.poster}
                  autoPlay
                  muted
                  loop
                  playsInline
                  aria-label="Sample animated video output preview"
                  className="w-full h-full object-cover"
                />
                <div className="pointer-events-none absolute top-3 left-3 px-2.5 py-1 rounded bg-black/70 border border-white/20 text-xs font-bold text-cyan-200">
                  Real Sample MP4
                </div>
              </div>
              <div className="p-3.5 space-y-2 border-t border-white/10">
                <div className="text-xs font-bold uppercase tracking-wider text-violet-300">
                  Script in → Video out
                </div>
                <p className="text-xs text-slate-200 leading-relaxed">
                  &ldquo;{HERO_DEMO_EXAMPLE.script}&rdquo;
                </p>
                <p className="text-xs text-slate-400">{HERO_DEMO_EXAMPLE.caption}</p>
              </div>
            </div>
          </div>
        </section>

        {/* SIGNED-OUT ACCOUNT CTA (or subtle welcome if signed in) */}
        {!initialUser && (
          <section className="rounded-2xl border border-violet-400/30 bg-[#0c1029]/90 p-6 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2.5 max-w-2xl">
              <h2 className="text-xl sm:text-2xl font-black text-white">
                Sign in to save your projects
              </h2>
              <ul className="flex flex-wrap gap-x-5 gap-y-2 text-xs sm:text-sm text-slate-200">
                {["Saved projects", "MP4 exports", "Full history"].map((benefit) => (
                  <li key={benefit} className="inline-flex items-center gap-1.5">
                    <Check className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                    {benefit}
                  </li>
                ))}
              </ul>
            </div>
            <Link
              href="/login"
              className="pp-cta-btn px-6 py-3 rounded-xl text-sm font-bold text-white inline-flex items-center justify-center gap-2 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
            >
              Make your first film free <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </section>
        )}

        {/* STARTER STORIES (6 Unique Items Grouped by Tab — Zero Repeats With Screening Room) */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-white">Starter Stories</h2>
              <p className="text-xs sm:text-sm text-slate-300">
                6 unique story ideas grouped by topic. Click any card to load it into the script box above.
              </p>
            </div>
            <div className="flex flex-wrap gap-1 rounded-lg bg-[#0d1129] border border-white/15 p-1 text-xs font-semibold" role="group" aria-label="Filter starter stories">
              {(
                [
                  { id: "all", label: "All (6)" },
                  { id: "stories", label: "3D Stories" },
                  { id: "science", label: "Science" },
                  { id: "telugu", label: "Telugu & Kids" },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  aria-pressed={category === t.id}
                  onClick={() => setCategory(t.id)}
                  className={`px-3 py-1 rounded-md transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
                    category === t.id ? "bg-violet-600 text-white" : "text-slate-300 hover:text-white"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredCards.map((card) => {
              const active = selectedStoryId === card.id;
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => applyStory(card, true)}
                  className={`rounded-2xl overflow-hidden border text-left flex items-center gap-3.5 p-3 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
                    active
                      ? "border-cyan-300 bg-cyan-950/30"
                      : "border-white/15 bg-[#0d1129]/85 hover:border-violet-400/70"
                  }`}
                >
                  <Image
                    src={card.image}
                    alt={card.label}
                    width={72}
                    height={72}
                    loading="lazy"
                    className="w-18 h-18 rounded-xl object-cover shrink-0 w-[72px] h-[72px]"
                  />
                  <div className="min-w-0 space-y-1">
                    <div className="text-sm font-bold text-white leading-snug">{card.label}</div>
                    <div className="text-xs font-medium text-cyan-300">{card.tag}</div>
                    <p className="text-xs text-slate-300 line-clamp-1">{card.creative || "Click to load full script"}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* SCREENING ROOM — Real Pre-Rendered MP4 Playback */}
        <section id="screening-room" className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-2xl font-black tracking-tight text-white">Screening Room</h2>
              <p className="text-xs sm:text-sm text-slate-300">
                Real pre-rendered MP4 sample clips served from our library — never generated on page load.
              </p>
            </div>
            {initialUser && (
              <div className="flex items-center gap-1 rounded-lg bg-[#0d1129] border border-white/15 p-1 text-xs font-semibold" role="group" aria-label="Screening room view">
                <button
                  type="button"
                  aria-pressed={roomTab === "featured"}
                  onClick={() => setRoomTab("featured")}
                  className={`px-3.5 py-1.5 rounded-md transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${roomTab === "featured" ? "bg-violet-600 text-white" : "text-slate-300 hover:text-white"}`}
                >
                  Sample Clips
                </button>
                <button
                  type="button"
                  aria-pressed={roomTab === "yours"}
                  onClick={() => setRoomTab("yours")}
                  className={`px-3.5 py-1.5 rounded-md transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${roomTab === "yours" ? "bg-violet-600 text-white" : "text-slate-300 hover:text-white"}`}
                >
                  Your Projects ({recentProjects.length})
                </button>
              </div>
            )}
          </div>

          {!initialUser || roomTab === "featured" ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {SCREENING_REELS.map((reel) => (
                <ScreeningVideoCard
                  key={reel.id}
                  reel={reel}
                  onUseScript={() => {
                    setInput(reel.scriptPreview);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                    textareaRef.current?.focus();
                  }}
                />
              ))}
            </div>
          ) : recentProjects.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/20 bg-[#0b0f26]/70 p-10 text-center space-y-2">
              <p className="text-sm font-semibold text-white">No saved projects yet</p>
              <p className="text-xs text-slate-300">Pick any starter story or paste a script above to make your first film.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {recentProjects.map((p, idx) => {
                const thumb = p.scenes?.find((s) => s.imageUrl)?.imageUrl || fallbackPosters[idx % fallbackPosters.length];
                const totalDur = Math.max(5, Math.round((p.scenes || []).reduce((acc, s) => acc + (s.durationSec || 5), 0)));
                const mm = Math.floor(totalDur / 60);
                const ss = String(totalDur % 60).padStart(2, "0");
                return (
                  <Link
                    key={p.id}
                    href={`/studio/${p.id}`}
                    className="pp-poster-hover relative aspect-[3/4] rounded-2xl overflow-hidden border border-white/15 text-left group block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
                  >
                    <img src={thumb} alt={p.title} loading="lazy" className="absolute inset-0 w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#060816] via-[#060816]/35 to-transparent" />
                    <div className="absolute top-3 left-3 px-2 py-0.5 rounded bg-black/70 border border-white/15 text-xs font-bold text-white">
                      {(p.scenes?.length || 1)} {(p.scenes?.length || 1) === 1 ? "SCENE" : "SCENES"}
                    </div>
                    <div className="absolute top-3 right-3 px-2 py-0.5 rounded bg-fuchsia-700/90 text-xs font-bold text-white">
                      {mm}:{ss}
                    </div>
                    <div className="absolute inset-x-3.5 bottom-3.5 space-y-1">
                      <div className="text-xs font-semibold tracking-wider text-cyan-300 uppercase">
                        {p.animationMode === "2d" ? "2D Cartoon" : p.animationMode === "realistic_explainer" ? "Realistic" : "3D Film"} • {p.aspectRatio}
                      </div>
                      <div className="text-base font-extrabold text-white leading-tight">
                        {cleanShortTitle(p.title, 34)}
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        {/* TELUGU SECTION WITH REAL PRE-GENERATED msedge-tts VOICE SAMPLES */}
        <section id="telugu" className="rounded-2xl border border-violet-400/30 bg-[#0b0f26]/85 p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="text-xs font-bold uppercase tracking-[0.14em] text-cyan-300">
                <span lang="te">తెలుగు</span> &amp; English Voices
              </div>
              <h2 className="text-2xl font-black text-white">
                Hear Telugu (<span lang="te">తెలుగు</span>) Voice Samples
              </h2>
              <p className="text-xs sm:text-sm text-slate-300">
                Pre-generated with <code className="text-cyan-200">msedge-tts</code> so you can preview Telugu and English narration immediately.
              </p>
            </div>
            <Link
              href="/voices"
              className="px-4 py-2 rounded-lg border border-white/20 bg-white/[0.06] hover:bg-violet-600/30 text-xs font-bold text-white inline-flex items-center gap-1.5 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
            >
              <Mic className="w-4 h-4 text-cyan-300" aria-hidden="true" /> Open Voice Studio
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {TELUGU_VOICE_SAMPLES.map((sample) => (
              <div key={sample.id} className="rounded-xl border border-white/15 bg-[#070a1c] p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <Volume2 className="w-4 h-4 text-violet-300 shrink-0" aria-hidden="true" />
                  <div>
                    <div className="text-sm font-bold text-white">{sample.name}</div>
                    <div className="text-xs text-cyan-300">{sample.language}</div>
                  </div>
                </div>
                <p className="text-sm text-slate-100 leading-relaxed" lang={sample.id.startsWith("te-") ? "te" : "en"}>
                  {sample.text}
                </p>
                <p className="text-xs text-slate-400">{sample.translation}</p>
                <audio controls preload="none" src={sample.audioSrc} className="w-full h-9" aria-label={`Listen to ${sample.name}`}>
                  Your browser does not support audio playback.
                </audio>
              </div>
            ))}
          </div>
        </section>

        {/* FREE ₹0 PIPELINE LIMITS EXPLAINED */}
        <section id="free-limits" className="rounded-2xl border border-cyan-400/25 bg-[#0b1026]/85 p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="space-y-1">
              <div className="text-xs font-bold uppercase tracking-[0.14em] text-cyan-300">Transparent Limits</div>
              <h2 className="text-2xl font-black text-white">Free ₹0 Pipeline — What You Get</h2>
              <p className="text-xs sm:text-sm text-slate-300">
                All limits below are enforced on our API routes so generation and MP4 exports stay reliable.
              </p>
            </div>
            <Link
              href="/pricing"
              className="text-xs font-bold text-cyan-300 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 rounded"
            >
              View full Pricing &amp; Limits →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {FREE_TIER_SUMMARY_ROWS.map((row) => (
              <div key={row.label} className="rounded-xl border border-white/15 bg-[#070a1c] p-4 space-y-1">
                <div className="text-xs font-bold text-violet-300">{row.label}</div>
                <div className="text-xs text-slate-200 leading-relaxed">{row.value}</div>
              </div>
            ))}
          </div>
        </section>

        {/* 3-STEP PIPELINE */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { step: "STEP 01", icon: Layers, title: "One Script, Zero Forms", desc: "Describe a world or paste full scenes with dialogues. No separate character builder required." },
            { step: "STEP 02", icon: Sparkles, title: "Unique Cast & Shot Plan", desc: "Every project gets its own visual direction, color palette, camera angles, and character seeds." },
            { step: "STEP 03", icon: Mic, title: "Free Voices & MP4 Export", desc: "English & Telugu MP3 voices, subtitles, and background FFmpeg MP4 export at ₹0." },
          ].map(({ step, icon: Icon, title, desc }) => (
            <div key={step} className="rounded-2xl border border-white/15 bg-[#0b0f26]/85 p-5 flex items-start gap-4">
              <div className="shrink-0 w-10 h-10 rounded-xl bg-white/[0.06] border border-white/15 flex items-center justify-center">
                <Icon className="w-5 h-5 text-cyan-300" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <div className="text-xs font-mono text-violet-300">{step}</div>
                <div className="text-sm font-bold text-white">{title}</div>
                <p className="text-xs text-slate-300 leading-relaxed">{desc}</p>
              </div>
            </div>
          ))}
        </section>
      </main>

      <SiteFooter user={initialUser} />
    </div>
  );
}
