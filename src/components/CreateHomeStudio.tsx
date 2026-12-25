"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clapperboard,
  Clock,
  Cpu,
  FileText,
  Film,
  Loader2,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
} from "lucide-react";
import { AppShell } from "./AppShell";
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

const EXAMPLES: Array<{
  label: string;
  mode: CreationMode;
  animMode: AnimationMode;
  direction: ThreeDDirection;
  creative?: string;
  style: VisualStyle;
  lang: LanguageCode;
  aspect: AspectRatio;
  text: string;
}> = [
  {
    label: "Space Documentary",
    mode: "description",
    animMode: "3d_cinematic",
    direction: "realistic_3d",
    creative: "Dramatic space documentary with orbital lighting",
    style: "auto",
    lang: "english",
    aspect: "16:9",
    text: `Title: First Footsteps on Europa

Scene 1:
Wide establishing shot of an icy moon curving beneath a glowing sunlit planet in deep space.
Narrator: Beneath miles of frozen crust lies one of the solar system's deepest hidden oceans.

Scene 2:
An astronaut lowers a compact glowing probe drone toward a sunlit canyon fissure.
Narrator: Every sensor scans the ice for warmth, minerals, and signs of chemistry.`,
  },
  {
    label: "Dinosaurs",
    mode: "description",
    animMode: "3d_cinematic",
    direction: "adventure_3d",
    creative: "Semi-realistic prehistoric adventure through misty fern valleys",
    style: "auto",
    lang: "english",
    aspect: "16:9",
    text: `Title: Dawn of the Fern Valley

Scene 1:
A young sauropod dinosaur walks carefully through towering Cretaceous tree ferns as golden mist rises.
Narrator: Millions of years ago, giant herds shaped ancient river valleys.

Scene 2:
A feathered gliding creature dives down from a volcanic ridge to warn of a distant rumbling peak.`,
  },
  {
    label: "Human Body (No Chars)",
    mode: "description",
    animMode: "realistic_explainer",
    direction: "scientific_3d",
    creative: "Scientific visualization without talking characters",
    style: "auto",
    lang: "english",
    aspect: "9:16",
    text: `Title: How Oxygen Travels in Blood

Scene 1:
Inside a translucent glowing artery, red blood cells glide smoothly through pulsing plasma currents.
Narrator: With every heartbeat, billions of red blood cells deliver fresh oxygen to your body.

Scene 2:
Zoom into a luminous neural synapse network firing rapid electric pulses.`,
  },
  {
    label: "Trees (3D)",
    mode: "script",
    animMode: "3d_cinematic",
    direction: "stylized_3d",
    creative: "Lush volumetric sunlit forest with underground root cutaway",
    style: "auto",
    lang: "english",
    aspect: "9:16",
    text: `Title: The Secret Life of Trees

Scene 1:
A wise ancient banyan tree stands in a sunlit forest grove.
Narrator: Have you ever wondered how trees pull water all the way to their highest leaves?

Scene 2:
Show a detailed underground cutaway revealing roots absorbing glowing water droplets upward through xylem pathways.`,
  },
  {
    label: "Friendship Story",
    mode: "description",
    animMode: "3d_cinematic",
    direction: "kids_3d",
    creative: "Warm uplifting stylized 3D story about teamwork",
    style: "auto",
    lang: "english",
    aspect: "16:9",
    text: `Two inventive classmates meet on a sunny hillside park to build a paper rocket. When the wind snaps a wing, they combine ideas, repair it together, and watch it soar across the golden sky. Moral: Teamwork turns small ideas into big victories.`,
  },
  {
    label: "Secret Life of Trees (2D)",
    mode: "script",
    animMode: "2d",
    direction: "auto",
    style: "2d_educational",
    lang: "english",
    aspect: "9:16",
    text: `Title: The Secret Life of Trees

Scene 1:
A large cartoon tree with expressive eyes stands in a sunny forest.
Narrator: Have you ever wondered how trees transport water and nutrients?

Scene 2:
A curious student asks a friendly scientist a question.
Student: How does everything move all the way to the top leaves?
Scientist: Let me show you!

Scene 3:
Show an animated cross-section cutaway of the roots underground and trunk with coloured arrows moving upward.
Narrator: Inside every tree are tiny pathways called xylem that carry water up from the roots!`,
  },
  {
    label: "Telugu Cartoon",
    mode: "script",
    animMode: "3d_cinematic",
    direction: "auto",
    style: "auto",
    lang: "english_telugu",
    aspect: "9:16",
    text: `Title: చెట్ల రహస్యం
Scene 1:
A friendly tree stands in a sunny emerald forest.
Narrator: చెట్లు నీటిని వేర్ల నుండి ఆకులకు ఎలా పంపిస్తాయో మీకు తెలుసా?

Scene 2:
Show an underground cross-section of roots absorbing glowing water droplets upward.`,
  },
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

export function CreateHomeStudio() {
  const router = useRouter();
  const [mode, setMode] = useState<CreationMode>("description");
  const [animationMode, setAnimationMode] = useState<AnimationMode>("3d_cinematic");
  const [threeDDirection, setThreeDDirection] = useState<ThreeDDirection>("auto");
  const [creativeDirection, setCreativeDirection] = useState("");
  const [useExistingCharacters, setUseExistingCharacters] = useState(false);
  const [sourceCharacterProjectId, setSourceCharacterProjectId] = useState("");
  const [existingProjects, setExistingProjects] = useState<Project[]>([]);

  const [input, setInput] = useState("");
  const [visualStyle, setVisualStyle] = useState<VisualStyle>("auto");
  const [language, setLanguage] = useState<LanguageCode>("english");
  const [targetDurationSec, setTargetDurationSec] = useState<number>(0);
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>("16:9");
  const [quality, setQuality] = useState<QualityPreset>("hd");
  const [subtitleStyle, setSubtitleStyle] = useState<CaptionStyle>("bold_outline");
  const [engine, setEngine] = useState<AnimationEngine>("auto");
  const [showRefBox, setShowRefBox] = useState(false);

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

  // Load projects ONLY when user toggles "Use existing project characters" ON
  useEffect(() => {
    if (!useExistingCharacters) return;
    fetch("/api/projects")
      .then((r) => r.json())
      .then((d) => {
        const list = ((d.projects || []) as Project[]).filter(
          (p) => (p.projectCharacters || []).some((c) => c.archetype !== "narrator")
        );
        setExistingProjects(list);
        if (!sourceCharacterProjectId && list[0]) setSourceCharacterProjectId(list[0].id);
      })
      .catch(() => {});
  }, [useExistingCharacters, sourceCharacterProjectId]);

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
  };

  const handleGenerate = async () => {
    setError("");
    if (input.trim().length < 5) {
      setError("Please enter a topic or paste your script first.");
      return;
    }
    setCreating(true);
    try {
      const res = await fetch("/api/cartoon/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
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
      if (!res.ok) throw new Error(data.error || "Could not create project.");
      setStages(data.pipelineStages || []);
      setCreatedProjectId(data.project.id);
      window.setTimeout(() => {
        router.push(`/studio/${data.project.id}`);
      }, 900);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setCreating(false);
    }
  };

  return (
    <AppShell>
      <div className="max-w-5xl mx-auto space-y-6 pb-8">
        {/* Hero Header */}
        <section className="text-center space-y-2 pt-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-violet-600/20 border border-violet-400/35 text-xs font-semibold text-violet-200">
            <Clapperboard className="w-3.5 h-3.5 text-fuchsia-300" />
            Dynamic 3D Script-to-Animation Engine • Unique visuals &amp; characters per project
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white">
            Create anything with{" "}
            <span className="bg-gradient-to-r from-violet-400 via-fuchsia-400 to-cyan-300 bg-clip-text text-transparent">
              AI animation.
            </span>
          </h1>
          <p className="text-sm sm:text-base text-slate-300 max-w-2xl mx-auto">
            Every new script builds its own fresh visual direction, environments, camera shots, and original characters — never the same recycled look twice.
          </p>
        </section>

        {/* Main Generation Panel */}
        <div className="studio-card rounded-3xl p-4 sm:p-6 space-y-5 border border-violet-500/25 shadow-2xl">
          {/* ANIMATION MODE */}
          <div className="space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Animation Mode</div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {(
                [
                  { id: "2d", label: "2D Animation", sub: "Educational & Talking Rig (₹0 CPU)" },
                  { id: "3d_cinematic", label: "3D Cinematic Animation", sub: "Unique 3D geometry, PBR & camera" },
                  { id: "realistic_explainer", label: "Realistic Explainer", sub: "Scientific & documentary visuals" },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setAnimationMode(m.id);
                    setEngine(m.id === "2d" ? "2d_scripted" : "generative_ai");
                  }}
                  className={`px-3.5 py-2.5 rounded-2xl border text-left transition ${
                    animationMode === m.id
                      ? "bg-gradient-to-r from-violet-600/40 to-fuchsia-600/25 border-violet-400 text-white shadow-lg shadow-violet-950/40"
                      : "bg-[#10142e]/90 border-[#282f5c] text-slate-300 hover:border-violet-400/50"
                  }`}
                >
                  <div className="text-xs sm:text-sm font-bold">{m.label}</div>
                  <div className="text-[10px] text-slate-400">{m.sub}</div>
                </button>
              ))}
            </div>
          </div>

          {/* VISUAL DIRECTION (3D Selector with AUTO default) */}
          {animationMode !== "2d" && (
            <div className="space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Visual Direction
              </div>
              <div className="flex flex-wrap gap-1.5">
                {THREE_D_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setThreeDDirection(opt.value)}
                    className={`px-3 py-1.5 rounded-full text-xs border transition ${
                      threeDDirection === opt.value
                        ? "bg-cyan-500/25 border-cyan-400 text-cyan-100 font-semibold"
                        : "bg-[#111530] border-[#2c3364] text-slate-300 hover:border-cyan-400/50"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Input Mode Tabs + Diverse Examples */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Script or Topic</div>
              <div className="flex gap-1 text-[11px]">
                {(
                  [
                    { id: "script", label: "Direct Script", icon: FileText },
                    { id: "description", label: "Topic / Idea", icon: Wand2 },
                    { id: "reference", label: "Reference Video", icon: Film },
                  ] as const
                ).map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setMode(id);
                      if (id === "reference") setShowRefBox(true);
                    }}
                    className={`px-2.5 py-1 rounded-full border inline-flex items-center gap-1 transition ${
                      mode === id
                        ? "bg-violet-600/35 border-violet-400 text-white font-semibold"
                        : "bg-[#111530] border-[#282f5c] text-slate-400 hover:text-white"
                    }`}
                  >
                    <Icon className="w-3 h-3" /> {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {EXAMPLES.map((ex) => (
                <button
                  key={ex.label}
                  type="button"
                  onClick={() => {
                    setInput(ex.text);
                    setMode(ex.mode);
                    setAnimationMode(ex.animMode);
                    setThreeDDirection(ex.direction);
                    setCreativeDirection(ex.creative || "");
                    setVisualStyle(ex.style);
                    setLanguage(ex.lang);
                    setAspectRatio(ex.aspect);
                    setEngine(ex.animMode === "2d" ? "2d_scripted" : "generative_ai");
                  }}
                  className="px-2.5 py-1 rounded-full text-xs border border-[#2c3364] bg-[#131838] text-slate-200 hover:border-violet-400 hover:bg-violet-600/20 transition"
                >
                  {ex.label}
                </button>
              ))}
            </div>

            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              rows={7}
              placeholder="Enter any topic or paste your complete script (space, dinosaurs, human body, trees, ancient history, friendship...) — every new project gets its own unique visual identity!"
              className="studio-input text-sm sm:text-base leading-relaxed rounded-2xl p-4"
            />
          </div>

          {/* Optional Creative Direction + Character Isolation Toggle */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <label className="space-y-1 text-slate-300">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Optional Creative Direction
              </span>
              <input
                value={creativeDirection}
                onChange={(e) => setCreativeDirection(e.target.value)}
                placeholder="e.g. Cinematic 3D underwater adventure, Scientific visualization without talking characters..."
                className="studio-input text-xs py-2.5"
              />
            </label>
            <div className="space-y-1.5 rounded-2xl border border-[#282f5c] bg-[#0b0f26]/80 px-3.5 py-2.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Character Generation
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={useExistingCharacters}
                  onChange={(e) => setUseExistingCharacters(e.target.checked)}
                  className="accent-violet-500"
                />
                <span>Use existing project characters</span>
              </label>
              {!useExistingCharacters ? (
                <div className="text-[11px] text-emerald-300/90">
                  Automatic unique characters per project (isolated from past videos).
                </div>
              ) : (
                <select
                  value={sourceCharacterProjectId}
                  onChange={(e) => setSourceCharacterProjectId(e.target.value)}
                  className="studio-input text-xs py-1.5 mt-1"
                >
                  {existingProjects.length === 0 && (
                    <option value="">No prior projects with saved characters yet</option>
                  )}
                  {existingProjects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title} ({(p.projectCharacters || []).filter((c) => c.archetype !== "narrator").length} chars)
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          {/* Optional Reference Video Upload */}
          <div className="rounded-2xl border border-dashed border-[#343c72] bg-[#0b0f26]/80 p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Upload className="w-4 h-4 text-cyan-300" />
                <span className="text-xs sm:text-sm font-semibold text-white">Optional Reference Video</span>
                <span className="text-[11px] text-slate-400">(MP4, MOV, WEBM • Private)</span>
              </div>
              <div className="flex items-center gap-2">
                {refVideo && (
                  <button type="button" onClick={() => void handleDeleteRef()} className="text-xs text-rose-300 hover:underline inline-flex items-center gap-1">
                    <Trash2 className="w-3.5 h-3.5" /> Remove
                  </button>
                )}
                <button type="button" onClick={() => setShowRefBox((v) => !v)} className="text-xs text-violet-300 hover:underline">
                  {showRefBox || refVideo ? "Hide" : "Add reference video"}
                </button>
              </div>
            </div>

            {(showRefBox || refVideo) && (
              <div className="space-y-3 pt-1">
                {!refVideo ? (
                  <label className="flex flex-col items-center justify-center py-4 px-4 rounded-xl border border-[#2d3566] bg-[#10142e] hover:border-cyan-400/60 cursor-pointer transition text-center gap-1.5">
                    {refUploading ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin text-cyan-300" />
                        <span className="text-xs text-cyan-200">Analyzing with FFprobe &amp; extracting keyframes...</span>
                      </>
                    ) : (
                      <>
                        <Upload className="w-5 h-5 text-cyan-300" />
                        <span className="text-xs font-semibold text-white">Upload optional reference video</span>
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
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-3 text-xs">
                    <div className="md:col-span-5 space-y-1.5">
                      <video src={refVideo.url} controls className="w-full max-h-44 rounded-xl bg-black border border-[#2c3364]" />
                      <div className="text-[11px] text-slate-300 flex flex-wrap gap-1.5">
                        <span className="px-2 py-0.5 rounded bg-[#161b3d]">{refVideo.width}×{refVideo.height}</span>
                        <span className="px-2 py-0.5 rounded bg-[#161b3d]">{refVideo.durationSec}s</span>
                        <span className="px-2 py-0.5 rounded bg-[#161b3d]">{refVideo.fps} FPS</span>
                      </div>
                    </div>
                    <div className="md:col-span-7 space-y-2">
                      <div className="grid grid-cols-4 gap-1.5">
                        {refVideo.keyframes.map((kf, i) => (
                          <img key={kf} src={kf} alt={`Keyframe ${i + 1}`} className="w-full aspect-video object-cover rounded-lg border border-[#2c3364]" />
                        ))}
                      </div>
                      <p className="text-[11px] text-amber-200/90 bg-amber-950/35 border border-amber-500/30 rounded-lg px-2.5 py-1.5">
                        {refVideo.visionNote}
                      </p>
                      <div className="flex items-center gap-1.5">
                        <span className="text-slate-400">Strength:</span>
                        {(["low", "medium", "high"] as ReferenceStrength[]).map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => setRefStrength(st)}
                            className={`px-2 py-0.5 rounded-full capitalize border ${
                              refStrength === st ? "bg-cyan-500/25 border-cyan-400 text-cyan-100" : "bg-[#111530] border-[#2c3364] text-slate-400"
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
                              className="accent-violet-500"
                            />
                            {label}
                          </label>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
                {refError && <div className="text-xs text-rose-300">{refError}</div>}
              </div>
            )}
          </div>

          {/* Compact Optional Settings */}
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              <SlidersHorizontal className="w-3.5 h-3.5" /> Settings
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
              <label className="space-y-1 text-slate-300">
                <span>Language</span>
                <select value={language} onChange={(e) => setLanguage(e.target.value as LanguageCode)} className="studio-input text-xs py-2">
                  <option value="english">English</option>
                  <option value="telugu">Telugu</option>
                  <option value="english_telugu">English + Telugu</option>
                  <option value="other">Other</option>
                </select>
              </label>
              <label className="space-y-1 text-slate-300">
                <span>Aspect Ratio</span>
                <select value={aspectRatio} onChange={(e) => setAspectRatio(e.target.value as AspectRatio)} className="studio-input text-xs py-2">
                  <option value="16:9">16:9 YouTube</option>
                  <option value="9:16">9:16 YouTube Shorts</option>
                  <option value="1:1">1:1 Square</option>
                </select>
              </label>
              <label className="space-y-1 text-slate-300">
                <span>Duration</span>
                <select value={targetDurationSec} onChange={(e) => setTargetDurationSec(Number(e.target.value))} className="studio-input text-xs py-2">
                  <option value={0}>Auto from script</option>
                  <option value={15}>15 seconds</option>
                  <option value={30}>30 seconds</option>
                  <option value={60}>60 seconds</option>
                  <option value={90}>90 seconds</option>
                  <option value={120}>2 minutes</option>
                </select>
              </label>
              <label className="space-y-1 text-slate-300">
                <span>Subtitle Style</span>
                <select value={subtitleStyle} onChange={(e) => setSubtitleStyle(e.target.value as CaptionStyle)} className="studio-input text-xs py-2">
                  <option value="bold_outline">Bold White Outlined</option>
                  <option value="word_highlight">Word Highlight</option>
                  <option value="word_pop">Word-by-Word Pop</option>
                  <option value="action_hook">Yellow Keyword Action</option>
                  <option value="cinema">Simple Clean</option>
                  <option value="none">None</option>
                </select>
              </label>
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-950/40 px-4 py-2.5 text-xs text-rose-200 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              {error}
            </div>
          )}

          {/* Big Primary Generate Button */}
          <button
            type="button"
            disabled={creating}
            onClick={() => void handleGenerate()}
            className="studio-btn-primary w-full py-4 text-base font-extrabold tracking-wide rounded-2xl"
          >
            {creating ? <Loader2 className="w-5 h-5 animate-spin" /> : <Sparkles className="w-5 h-5" />}
            {creating ? "Creating Unique Production Plan..." : "Generate Video"}
          </button>

          <div className="flex flex-wrap items-center justify-center gap-3 text-[11px] text-slate-400">
            <span className="inline-flex items-center gap-1">
              <Cpu className="w-3.5 h-3.5 text-emerald-400" />
              Dynamic production planning, 2D Engine &amp; FFmpeg MP4 run locally (₹0).
            </span>
            <span>•</span>
            <span>True 3D rendered video clips require <code className="text-slate-300">IMAGE_*</code> / <code className="text-slate-300">VIDEO_*</code> API keys or a ComfyUI GPU endpoint.</span>
          </div>
        </div>

        {/* Real Backend Pipeline Tracker */}
        {stages && (
          <div className="studio-card rounded-2xl p-5 space-y-3 border border-emerald-500/30">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                Real Backend Production Status
              </h2>
              {createdProjectId && (
                <button type="button" onClick={() => router.push(`/studio/${createdProjectId}`)} className="studio-btn-primary py-1.5 px-3 text-xs">
                  Open Studio
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {stages.map((st) => (
                <div key={st.key} className="rounded-xl border border-[#282f5c] bg-[#0b0f26] px-3 py-2 text-xs space-y-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-white">{st.label}</span>
                    <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-semibold ${st.status === "completed" ? "bg-emerald-500/20 text-emerald-300" : st.status === "needs_configuration" ? "bg-amber-500/20 text-amber-200" : "bg-slate-500/20 text-slate-300"}`}>
                      {st.status === "needs_configuration" ? "Needs API/GPU" : st.status}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-snug">{st.detail}</p>
                </div>
              ))}
            </div>
            <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" /> Opening Animation Studio automatically...
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
