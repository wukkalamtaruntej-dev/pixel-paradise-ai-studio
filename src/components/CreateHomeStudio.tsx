"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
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
  AspectRatio,
  CaptionStyle,
  CreationMode,
  LanguageCode,
  PipelineStage,
  QualityPreset,
  ReferenceFollowOptions,
  ReferenceStrength,
  ReferenceVideoInfo,
  VisualStyle,
} from "@/types/studio";

const STYLE_OPTIONS: Array<{ value: VisualStyle; label: string }> = [
  { value: "auto", label: "Auto-detect Style" },
  { value: "2d_educational", label: "2D Educational Cartoon" },
  { value: "2d_explainer", label: "2D Explainer Animation" },
  { value: "2d_storytelling", label: "2D Character Storytelling" },
  { value: "2d_funny", label: "2D Funny Cartoon" },
  { value: "2d_flat", label: "2D Flat Illustration" },
  { value: "3d_kids", label: "3D Children's Cartoon" },
  { value: "3d_animal", label: "3D Animal Adventure" },
  { value: "stickman", label: "Stickman Animation" },
  { value: "whiteboard", label: "Whiteboard Animation" },
  { value: "infographic", label: "Infographic Animation" },
  { value: "diagram", label: "Animated Educational Diagram" },
  { value: "storybook", label: "Storybook Animation" },
  { value: "cinematic", label: "Cinematic Animation" },
  { value: "custom", label: "Custom Style" },
];

const EXAMPLES: Array<{
  label: string;
  mode: CreationMode;
  style: VisualStyle;
  lang: LanguageCode;
  aspect: AspectRatio;
  text: string;
}> = [
  {
    label: "Secret Life of Trees",
    mode: "script",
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
    label: "Animal Adventure",
    mode: "description",
    style: "3d_animal",
    lang: "english",
    aspect: "16:9",
    text: `A cute baby lion named Leo with golden fur and a teal scarf meets a small blue bird with big eyes in a magical forest. They find a lost rabbit and help her find her mother. Leo has a friendly young voice, the bird has a cheerful voice and the rabbit has a soft voice. Create a colourful 3D cartoon with smooth movements, facial expressions, dialogues, narration and a moral about helping others.`,
  },
  {
    label: "Educational Cartoon",
    mode: "description",
    style: "2d_educational",
    lang: "english",
    aspect: "9:16",
    text: `A student asks a scientist how trees transport water. Explain the process using simple 2D cartoon characters, thought bubbles and an animated cross-section diagram with roots underground and upward arrows.`,
  },
  {
    label: "Friendship Story",
    mode: "description",
    style: "2d_storytelling",
    lang: "english",
    aspect: "16:9",
    text: `Two shy classmates discover they both love building paper rockets. Together they share ideas, fix a mistake, and celebrate when their rocket flies across the sunny school park. Moral: Great things happen when friends work together.`,
  },
  {
    label: "Moral Story",
    mode: "description",
    style: "storybook",
    lang: "english",
    aspect: "9:16",
    text: `A cheerful blue bird shares her berries with a tired little rabbit during a windy afternoon. Later the rabbit helps the bird find warm shelter under a friendly talking tree. Moral: Kindness always returns to you.`,
  },
  {
    label: "Talking Animals",
    mode: "script",
    style: "2d_funny",
    lang: "english",
    aspect: "9:16",
    text: `Title: Morning in the Meadow
Scene 1:
Leo the baby lion stretches happily in a sunny meadow.
Leo: Good morning, everyone! Who is ready for an adventure?

Scene 2:
Blue Bird zooms in waving cheerfully.
Blue Bird: Me! I found a sparkling waterfall near the giant tree!`,
  },
  {
    label: "Telugu Cartoon",
    mode: "script",
    style: "2d_educational",
    lang: "english_telugu",
    aspect: "9:16",
    text: `Title: చెట్ల రహస్యం (Secret of Trees)
Scene 1:
A friendly talking tree with big expressive eyes smiles in a green forest.
Narrator: చెట్లు నీటిని వేర్ల నుండి ఆకులకు ఎలా పంపిస్తాయో మీకు తెలుసా?

Scene 2:
Show an animated cross-section of tree roots and upward arrows.
Student: ఇదంతా ఎంత అద్భుతంగా ఉంది!
Scientist: నీరు వేర్ల ద్వారా పైకి వెళుతుంది!`,
  },
  {
    label: "Bedtime Story",
    mode: "description",
    style: "storybook",
    lang: "english",
    aspect: "16:9",
    text: `Under a calm starry night sky, a gentle mother rabbit tells her curious baby rabbit how the glowing moon watches over the sleeping forest and friendly talking trees. Soft gentle voice, slow soothing camera, warm bedtime mood.`,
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
  const [mode, setMode] = useState<CreationMode>("script");
  const [input, setInput] = useState(EXAMPLES[0].text);
  const [visualStyle, setVisualStyle] = useState<VisualStyle>("2d_educational");
  const [customStyleNote, setCustomStyleNote] = useState("");
  const [language, setLanguage] = useState<LanguageCode>("english");
  const [targetDurationSec, setTargetDurationSec] = useState<number>(0);
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>("9:16");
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
      setError("Please paste a script or describe your video first.");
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
          visualStyle,
          customStyleNote,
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
      // Open straight into the 4-panel Animation Studio after a brief moment so user sees real backend stages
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
            No separate character creator needed • Script, Description &amp; Reference Video
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white">
            Create anything with{" "}
            <span className="bg-gradient-to-r from-violet-400 via-fuchsia-400 to-cyan-300 bg-clip-text text-transparent">
              AI animation.
            </span>
          </h1>
          <p className="text-sm sm:text-base text-slate-300 max-w-2xl mx-auto">
            Paste a full script or type one simple idea. We automatically detect characters, dialogue, expressions, diagrams, subtitles and camera moves — ready in your Animation Studio.
          </p>
        </section>

        {/* 3 Primary Creation Mode Tabs */}
        <div className="flex flex-wrap justify-center gap-2">
          {(
            [
              { id: "script", label: "Direct Script", sub: "Keeps your exact dialogue", icon: FileText },
              { id: "description", label: "Description", sub: "One idea → full storyboard", icon: Wand2 },
              { id: "reference", label: "Reference Video", sub: "Match style & pacing", icon: Film },
            ] as const
          ).map(({ id, label, sub, icon: Icon }) => {
            const active = mode === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setMode(id);
                  if (id === "reference") setShowRefBox(true);
                }}
                className={`px-4 py-2.5 rounded-2xl border text-left transition flex items-center gap-2.5 ${
                  active
                    ? "bg-gradient-to-r from-violet-600/40 to-fuchsia-600/25 border-violet-400 text-white shadow-lg shadow-violet-950/50"
                    : "bg-[#10142e]/90 border-[#282f5c] text-slate-300 hover:border-violet-400/50"
                }`}
              >
                <Icon className={`w-4 h-4 ${active ? "text-fuchsia-300" : "text-slate-400"}`} />
                <div>
                  <div className="text-xs sm:text-sm font-bold leading-tight">{label}</div>
                  <div className="text-[10px] text-slate-400">{sub}</div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Main Single-Box Studio Card */}
        <div className="studio-card rounded-3xl p-4 sm:p-6 space-y-5 border border-violet-500/25 shadow-2xl">
          {/* Example Prompt Chips */}
          <div className="space-y-2">
            <div className="text-xs font-semibold text-slate-400">Try a ready example:</div>
            <div className="flex flex-wrap gap-1.5">
              {EXAMPLES.map((ex) => (
                <button
                  key={ex.label}
                  type="button"
                  onClick={() => {
                    setInput(ex.text);
                    setMode(ex.mode);
                    setVisualStyle(ex.style);
                    setLanguage(ex.lang);
                    setAspectRatio(ex.aspect);
                  }}
                  className="px-3 py-1 rounded-full text-xs border border-[#2c3364] bg-[#131838] text-slate-200 hover:border-violet-400 hover:bg-violet-600/20 transition"
                >
                  {ex.label}
                </button>
              ))}
            </div>
          </div>

          {/* ONE Large Script / Description Textarea */}
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={8}
            placeholder="Paste your complete script or describe your idea, characters, actions, dialogues, scenes and animation here..."
            className="studio-input text-sm sm:text-base leading-relaxed rounded-2xl p-4"
          />

          {/* Optional Reference Video Upload Box */}
          <div className="rounded-2xl border border-dashed border-[#343c72] bg-[#0b0f26]/80 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Upload className="w-4 h-4 text-cyan-300" />
                <span className="text-xs sm:text-sm font-semibold text-white">
                  Optional Reference Video
                </span>
                <span className="text-[11px] text-slate-400">(MP4, MOV, WEBM • Private)</span>
              </div>
              <div className="flex items-center gap-2">
                {refVideo && (
                  <button
                    type="button"
                    onClick={() => void handleDeleteRef()}
                    className="text-xs text-rose-300 hover:underline inline-flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Remove
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowRefBox((v) => !v)}
                  className="text-xs text-violet-300 hover:underline"
                >
                  {showRefBox || refVideo ? "Hide" : "Add reference video"}
                </button>
              </div>
            </div>

            {(showRefBox || refVideo) && (
              <div className="space-y-3 pt-1">
                {!refVideo ? (
                  <label className="flex flex-col items-center justify-center py-5 px-4 rounded-xl border border-[#2d3566] bg-[#10142e] hover:border-cyan-400/60 cursor-pointer transition text-center gap-1.5">
                    {refUploading ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin text-cyan-300" />
                        <span className="text-xs text-cyan-200">Analyzing with FFprobe &amp; extracting keyframes...</span>
                      </>
                    ) : (
                      <>
                        <Upload className="w-5 h-5 text-cyan-300" />
                        <span className="text-xs sm:text-sm font-semibold text-white">Click to upload reference video</span>
                        <span className="text-[11px] text-slate-400">Kept private • Extracted locally with FFmpeg/FFprobe</span>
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
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                    <div className="md:col-span-5 space-y-2">
                      <video
                        src={refVideo.url}
                        controls
                        className="w-full max-h-52 rounded-xl bg-black border border-[#2c3364]"
                      />
                      <div className="text-[11px] text-slate-300 flex flex-wrap gap-2">
                        <span className="px-2 py-0.5 rounded bg-[#161b3d]">{refVideo.width}×{refVideo.height}</span>
                        <span className="px-2 py-0.5 rounded bg-[#161b3d]">{refVideo.durationSec}s</span>
                        <span className="px-2 py-0.5 rounded bg-[#161b3d]">{refVideo.fps} FPS</span>
                        <span className="px-2 py-0.5 rounded bg-[#161b3d] uppercase">{refVideo.codec}</span>
                      </div>
                    </div>
                    <div className="md:col-span-7 space-y-3 text-xs">
                      <div className="grid grid-cols-4 gap-1.5">
                        {refVideo.keyframes.map((kf, i) => (
                          <img key={kf} src={kf} alt={`Keyframe ${i + 1}`} className="w-full aspect-video object-cover rounded-lg border border-[#2c3364]" />
                        ))}
                      </div>
                      <p className="text-[11px] text-amber-200/90 bg-amber-950/35 border border-amber-500/30 rounded-lg px-2.5 py-2">
                        {refVideo.visionNote}
                      </p>
                      <div className="flex items-center gap-2">
                        <span className="text-slate-400">Reference Strength:</span>
                        {(["low", "medium", "high"] as ReferenceStrength[]).map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => setRefStrength(st)}
                            className={`px-2.5 py-1 rounded-full capitalize border transition ${
                              refStrength === st
                                ? "bg-cyan-500/25 border-cyan-400 text-cyan-100 font-semibold"
                                : "bg-[#111530] border-[#2c3364] text-slate-400"
                            }`}
                          >
                            {st}
                          </button>
                        ))}
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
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

          {/* Simple Optional Settings Grid */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-400">
              <SlidersHorizontal className="w-3.5 h-3.5" /> Optional Settings
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
              <label className="space-y-1 text-slate-300">
                <span>Animation Style</span>
                <select value={visualStyle} onChange={(e) => setVisualStyle(e.target.value as VisualStyle)} className="studio-input text-xs py-2">
                  {STYLE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </label>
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
                  <option value="9:16">9:16 YouTube Shorts</option>
                  <option value="16:9">16:9 YouTube</option>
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
              <label className="space-y-1 text-slate-300">
                <span>Quality</span>
                <select value={quality} onChange={(e) => setQuality(e.target.value as QualityPreset)} className="studio-input text-xs py-2">
                  <option value="standard">Standard (720p)</option>
                  <option value="hd">HD (720p / 1080p)</option>
                  <option value="cinema">Cinema (1080p)</option>
                </select>
              </label>
              <label className="space-y-1 text-slate-300 col-span-2">
                <span>Animation Engine</span>
                <select value={engine} onChange={(e) => setEngine(e.target.value as AnimationEngine)} className="studio-input text-xs py-2">
                  <option value="auto">Auto (2D Scripted for Educational, AI for 3D/Cinema)</option>
                  <option value="2d_scripted">2D Scripted Rigged Engine (₹0 CPU — works locally)</option>
                  <option value="generative_ai">Generative AI Engine (requires GPU/API key)</option>
                  <option value="hybrid">Hybrid (2D Diagrams + AI Clips)</option>
                </select>
              </label>
            </div>
            {visualStyle === "custom" && (
              <input
                value={customStyleNote}
                onChange={(e) => setCustomStyleNote(e.target.value)}
                placeholder="Describe your custom animation style..."
                className="studio-input text-xs"
              />
            )}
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
            {creating ? "Building Your Storyboard & Characters..." : "GENERATE MY VIDEO"}
          </button>

          {/* Honest CPU vs GPU Notice */}
          <div className="flex flex-wrap items-center justify-center gap-3 text-[11px] text-slate-400">
            <span className="inline-flex items-center gap-1">
              <Cpu className="w-3.5 h-3.5 text-emerald-400" />
              2D Educational Engine, Diagrams &amp; FFmpeg MP4 run locally on CPU (₹0).
            </span>
            <span>•</span>
            <span>3D/Generative video &amp; Vision require external APIs or a GPU (Render free tier has no GPU).</span>
          </div>
        </div>

        {/* Real Backend Pipeline Stage Tracker */}
        {stages && (
          <div className="studio-card rounded-2xl p-5 space-y-3 border border-emerald-500/30">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                Real Backend Pipeline Status
              </h2>
              {createdProjectId && (
                <button
                  type="button"
                  onClick={() => router.push(`/studio/${createdProjectId}`)}
                  className="studio-btn-primary py-1.5 px-3 text-xs"
                >
                  Open Animation Studio
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {stages.map((st) => (
                <div key={st.key} className="rounded-xl border border-[#282f5c] bg-[#0b0f26] px-3 py-2 text-xs space-y-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-white">{st.label}</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded-full font-semibold ${
                        st.status === "completed"
                          ? "bg-emerald-500/20 text-emerald-300"
                          : st.status === "needs_configuration"
                            ? "bg-amber-500/20 text-amber-200"
                            : "bg-slate-500/20 text-slate-300"
                      }`}
                    >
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
