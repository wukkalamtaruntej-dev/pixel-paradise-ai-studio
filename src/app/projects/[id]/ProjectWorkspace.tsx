"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Download,
  Film,
  Image as ImageIcon,
  Mic,
  Music2,
  Play,
  Plus,
  RefreshCw,
  Save,
  Sparkles,
  Trash2,
  Upload,
  Video,
  Wand2,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { ProviderNotice, StatusBadge } from "@/components/StatusBadge";
import type {
  AudioTrack,
  Character,
  ExportJob,
  LanguageCode,
  MediaJob,
  Project,
  Scene,
  VisualStyle,
  VoiceType,
} from "@/types/studio";

type TabKey = "story" | "scenes" | "voices" | "mix" | "export";

export function ProjectWorkspace({ projectId }: { projectId: string }) {
  const [project, setProject] = useState<Project | null>(null);
  const [characters, setCharacters] = useState<Character[]>([]);
  const [tracks, setTracks] = useState<AudioTrack[]>([]);
  const [mediaJobs, setMediaJobs] = useState<MediaJob[]>([]);
  const [exportJobs, setExportJobs] = useState<ExportJob[]>([]);
  const [tab, setTab] = useState<TabKey>("story");
  const [selectedSceneIdx, setSelectedSceneIdx] = useState(0);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<{ message: string; envVars?: string[] } | null>(null);
  const [toast, setToast] = useState("");
  const [busy, setBusy] = useState(false);

  // Story form state
  const [audience, setAudience] = useState("General / YouTube");
  const [durationSec, setDurationSec] = useState(45);
  const [genre, setGenre] = useState("Adventure");
  const [moral, setMoral] = useState("");
  const [rawScript, setRawScript] = useState("");
  const [selectedCharIds, setSelectedCharIds] = useState<string[]>([]);

  // Export options
  const [resolution, setResolution] = useState<"720p" | "1080p">("720p");
  const [includeFades, setIncludeFades] = useState(true);
  const [allowStillFallback, setAllowStillFallback] = useState(true);
  const [activeExportId, setActiveExportId] = useState<string | null>(null);

  const flash = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2800);
  };

  const loadAll = useCallback(async () => {
    const [pRes, cRes, lRes] = await Promise.all([
      fetch(`/api/projects/${projectId}`),
      fetch("/api/characters"),
      fetch("/api/library"),
    ]);
    if (!pRes.ok) {
      setLoading(false);
      return;
    }
    const pData = await pRes.json();
    const cData = await cRes.json();
    const lData = await lRes.json();
    const proj: Project = pData.project;
    setProject(proj);
    setMediaJobs(pData.mediaJobs || []);
    setExportJobs(pData.exportJobs || []);
    setCharacters(cData.characters || []);
    setTracks(lData.tracks || []);
    setAudience(proj.script?.audience || "General / YouTube");
    setDurationSec(proj.script?.durationSec || 45);
    setGenre(proj.script?.genre || "Adventure");
    setMoral(proj.script?.moral || "");
    setRawScript(proj.script?.rawText || "");
    setSelectedCharIds(proj.characterIds || []);
    const runningExp = (pData.exportJobs || []).find(
      (j: ExportJob) => j.status === "queued" || j.status === "running"
    );
    if (runningExp) setActiveExportId(runningExp.id);
    setLoading(false);
  }, [projectId]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  // Poll active export job
  useEffect(() => {
    if (!activeExportId) return;
    const timer = setInterval(async () => {
      const res = await fetch(`/api/export/${activeExportId}`);
      if (!res.ok) return;
      const data = await res.json();
      const job: ExportJob = data.job;
      setExportJobs((prev) => [job, ...prev.filter((x) => x.id !== job.id)]);
      if (job.status === "completed" || job.status === "failed") {
        setActiveExportId(null);
        flash(job.status === "completed" ? "MP4 Export Complete!" : "Export failed.");
      }
    }, 1500);
    return () => clearInterval(timer);
  }, [activeExportId]);

  if (loading) {
    return (
      <AppShell>
        <div className="studio-card rounded-2xl h-96 animate-pulse" />
      </AppShell>
    );
  }
  if (!project) {
    return (
      <AppShell>
        <div className="studio-card rounded-2xl p-8 space-y-3">
          <div className="text-lg font-bold text-white">Project not found</div>
          <Link href="/dashboard" className="studio-btn-secondary">Back to Dashboard</Link>
        </div>
      </AppShell>
    );
  }

  const activeScene: Scene | undefined = project.scenes[selectedSceneIdx] || project.scenes[0];

  async function runStory(mode: "local_split" | "ai") {
    if (!project) return;
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch("/api/story", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: project.id,
          mode,
          title: project.title,
          audience,
          durationSec,
          language: project.language,
          genre,
          moral,
          characterIds: selectedCharIds,
          rawScript,
        }),
      });
      const data = await res.json();
      if (res.status === 503 && data.status === "needs_configuration") {
        setNotice({ message: data.error, envVars: data.envVars });
        return;
      }
      if (!res.ok) throw new Error(data.error || "Story action failed.");
      setProject(data.project);
      setSelectedSceneIdx(0);
      setTab("scenes");
      flash(
        mode === "local_split"
          ? `Split script into ${data.project.scenes.length} scene(s)!`
          : `AI generated ${data.project.scenes.length} scene(s)!`
      );
    } catch (err) {
      setNotice({ message: err instanceof Error ? err.message : "Failed." });
    } finally {
      setBusy(false);
    }
  }

  async function updateProjectMeta(patch: Partial<Project>) {
    if (!project) return;
    const res = await fetch(`/api/projects/${project.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    const data = await res.json();
    if (res.ok) setProject(data.project);
  }

  async function mutateScenes(body: Record<string, unknown>, msg?: string) {
    if (!project) return;
    const res = await fetch("/api/scenes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ projectId: project.id, ...body }),
    });
    const data = await res.json();
    if (res.ok) {
      setProject(data.project);
      if (msg) flash(msg);
    }
  }

  async function uploadSceneImage(sceneId: string, file: File) {
    if (!project) return;
    const fd = new FormData();
    fd.append("file", file);
    fd.append("projectId", project.id);
    fd.append("sceneId", sceneId);
    const res = await fetch("/api/images/upload", { method: "POST", body: fd });
    const data = await res.json();
    if (res.ok) {
      setProject(data.project);
      flash("Scene image uploaded.");
    }
  }

  async function generateImage(scene: Scene) {
    if (!project) return;
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch("/api/images", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: project.id,
          sceneId: scene.id,
          prompt: `${scene.description}. ${scene.background}`,
          expression: scene.expression,
          variations: 1,
          characterIds: scene.characterIds,
        }),
      });
      const data = await res.json();
      if (res.status === 503 && data.status === "needs_configuration") {
        setNotice({ message: data.error, envVars: data.envVars });
        return;
      }
      if (!res.ok) throw new Error(data.error || "Image generation failed.");
      setProject(data.project);
      flash("AI scene image generated!");
    } catch (err) {
      setNotice({ message: err instanceof Error ? err.message : "Image failed." });
    } finally {
      setBusy(false);
    }
  }

  async function uploadSceneVideo(sceneId: string, file: File) {
    if (!project) return;
    const fd = new FormData();
    fd.append("file", file);
    fd.append("projectId", project.id);
    fd.append("sceneId", sceneId);
    const res = await fetch("/api/videos/upload", { method: "POST", body: fd });
    const data = await res.json();
    if (res.ok) {
      setProject(data.project);
      flash("Video clip imported.");
    }
  }

  async function generateVideo(scene: Scene) {
    if (!project) return;
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch("/api/videos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: project.id,
          sceneId: scene.id,
          prompt: `${scene.description}. ${scene.background}`,
          durationSec: 5,
          useSceneImage: Boolean(scene.imageUrl),
        }),
      });
      const data = await res.json();
      if (res.status === 503 && data.status === "needs_configuration") {
        setNotice({ message: data.error, envVars: data.envVars });
        return;
      }
      if (!res.ok) throw new Error(data.error || "Video job failed.");
      setMediaJobs((prev) => [data.job, ...prev]);
      flash("Async video job submitted!");
    } catch (err) {
      setNotice({ message: err instanceof Error ? err.message : "Video job failed." });
    } finally {
      setBusy(false);
    }
  }

  async function saveVoiceSetting(speaker: string, voiceType: VoiceType, speed: number) {
    if (!project) return;
    const res = await fetch("/api/voice/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ projectId: project.id, speaker, voiceType, speed, pitch: 0 }),
    });
    const data = await res.json();
    if (res.ok) setProject(data.project);
  }

  function browserSpeak(text: string) {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = /[\u0C00-\u0C7F]/.test(text) ? "te-IN" : "en-US";
    window.speechSynthesis.speak(u);
  }

  async function synthesizeLine(sceneId: string, dialogueId: string, speaker: string, text: string) {
    if (!project) return;
    setNotice(null);
    const res = await fetch("/api/voice/line", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ projectId: project.id, sceneId, dialogueId, speaker, text }),
    });
    const data = await res.json();
    if (res.status === 503 && data.status === "needs_configuration") {
      setNotice({ message: data.error, envVars: data.envVars });
      return;
    }
    if (res.ok) {
      setProject(data.project);
      flash("Voice MP3 generated!");
    }
  }

  async function triggerLipSync(sceneId: string, dialogueId: string) {
    if (!project) return;
    setNotice(null);
    const res = await fetch("/api/lipsync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ projectId: project.id, sceneId, dialogueId }),
    });
    const data = await res.json();
    if (res.status === 503 && data.status === "needs_configuration") {
      setNotice({ message: data.error, envVars: data.envVars });
      return;
    }
    if (!res.ok) {
      setNotice({ message: data.error || "Lip-sync job failed." });
      return;
    }
    setMediaJobs((prev) => [data.job, ...prev]);
    flash("Lip-sync job submitted!");
  }

  async function startExport() {
    if (!project) return;
    setNotice(null);
    const res = await fetch("/api/export", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        projectId: project.id,
        resolution,
        includeFades,
        allowStillFallback,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setNotice({ message: data.error || "Export failed to start." });
      return;
    }
    setExportJobs((prev) => [data.job, ...prev]);
    setActiveExportId(data.job.id);
    flash("FFmpeg MP4 export started...");
  }

  const speakers = Array.from(
    new Set(project.scenes.flatMap((s) => s.dialogues.map((d) => d.speaker)).concat(["NARRATOR"]))
  );
  const totalSec = project.scenes.reduce((s, sc) => s + Number(sc.durationSec || 0), 0);

  return (
    <AppShell>
      <div className="space-y-5">
        {/* Top Project Bar */}
        <div className="flex flex-col gap-4 pb-4 border-b border-[#252b54]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 min-w-0">
            <div className="space-y-1 min-w-0">
              <Link href="/dashboard" className="text-xs text-slate-400 hover:text-white inline-flex items-center gap-1">
                <ArrowLeft className="w-3.5 h-3.5" /> Back to My Projects
              </Link>
              <h1 className="text-xl sm:text-2xl font-extrabold text-white truncate">{project.title}</h1>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 shrink-0">
              <span>{project.scenes.length} scene(s)</span>
              <span>·</span>
              <span>{totalSec.toFixed(1)}s total</span>
              <select
                value={project.aspectRatio}
                onChange={(e) => updateProjectMeta({ aspectRatio: e.target.value as "16:9" | "9:16" })}
                className="bg-[#121633] border border-[#2c3364] rounded-lg px-2.5 py-1 text-slate-200"
              >
                <option value="16:9">16:9 YouTube</option>
                <option value="9:16">9:16 Shorts</option>
              </select>
              <select
                value={project.visualStyle}
                onChange={(e) => updateProjectMeta({ visualStyle: e.target.value as VisualStyle })}
                className="bg-[#121633] border border-[#2c3364] rounded-lg px-2.5 py-1 text-slate-200"
              >
                <option value="photorealistic">Realistic 35mm</option>
                <option value="3d_cartoon">3D Cartoon</option>
                <option value="2d_storybook">2D Storybook</option>
                <option value="anime_cinematic">Anime Film</option>
              </select>
            </div>
          </div>

          {/* Workflow Tabs */}
          <div className="flex gap-2 overflow-x-auto pb-1 whitespace-nowrap">
            {(
              [
                { id: "story", label: "1. Story", icon: Wand2 },
                { id: "scenes", label: "2. Scenes & Media", icon: ImageIcon },
                { id: "voices", label: "3. Voices & Lip-Sync", icon: Mic },
                { id: "mix", label: "4. Audio Mix", icon: Music2 },
                { id: "export", label: "5. Export MP4", icon: Film },
              ] as const
            ).map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition ${
                  tab === id
                    ? "bg-violet-600/30 border-violet-400/60 text-white"
                    : "bg-[#111530] border-[#252b54] text-slate-300 hover:text-white"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {label}
              </button>
            ))}
          </div>
        </div>

        {notice && (
          <ProviderNotice
            message={notice.message}
            envVars={notice.envVars}
            onDismiss={() => setNotice(null)}
          />
        )}
        {toast && (
          <div className="fixed bottom-5 right-5 z-50 rounded-xl bg-emerald-600 text-white px-4 py-2.5 text-xs font-semibold shadow-2xl">
            {toast}
          </div>
        )}

        {/* TAB 1: STORY CREATOR */}
        {tab === "story" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-5 studio-card rounded-2xl p-5 space-y-4">
              <h2 className="font-bold text-white">Story Settings</h2>
              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="text-xs text-slate-300">Language</span>
                  <select
                    value={project.language}
                    onChange={(e) => updateProjectMeta({ language: e.target.value as LanguageCode })}
                    className="studio-input"
                  >
                    <option value="english">English</option>
                    <option value="telugu">Telugu</option>
                    <option value="english_telugu">English + Telugu</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-xs text-slate-300">Duration (sec)</span>
                  <input type="number" min={15} max={300} value={durationSec} onChange={(e) => setDurationSec(Number(e.target.value))} className="studio-input" />
                </label>
                <label className="space-y-1">
                  <span className="text-xs text-slate-300">Audience</span>
                  <input value={audience} onChange={(e) => setAudience(e.target.value)} className="studio-input" />
                </label>
                <label className="space-y-1">
                  <span className="text-xs text-slate-300">Genre</span>
                  <input value={genre} onChange={(e) => setGenre(e.target.value)} className="studio-input" />
                </label>
              </div>
              <label className="block space-y-1">
                <span className="text-xs text-slate-300">Moral / Message (optional)</span>
                <input value={moral} onChange={(e) => setMoral(e.target.value)} className="studio-input" placeholder="e.g. Kindness makes every journey brighter" />
              </label>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-300">Cast Characters (Character Bible)</span>
                  <Link href="/characters" className="text-xs text-violet-300 hover:underline">Manage</Link>
                </div>
                <div className="flex flex-wrap gap-2">
                  {characters.map((c) => {
                    const active = selectedCharIds.includes(c.id);
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() =>
                          setSelectedCharIds((prev) =>
                            active ? prev.filter((x) => x !== c.id) : [...prev, c.id]
                          )
                        }
                        className={`px-3 py-1.5 rounded-full text-xs border transition ${
                          active
                            ? "bg-violet-600/35 border-violet-400 text-white"
                            : "bg-[#0a0d24] border-[#2c3364] text-slate-300"
                        }`}
                      >
                        {c.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 studio-card rounded-2xl p-5 space-y-4">
              <h2 className="font-bold text-white">Paste Your Script (or Generate with AI)</h2>
              <textarea
                value={rawScript}
                onChange={(e) => setRawScript(e.target.value)}
                rows={10}
                placeholder={`Example:\n\nLEO: Wow! What a beautiful morning!\n\nELLIE: Good morning, Leo! Where are you going?\n\nBLUE BIRD: పైకి చూడు! నేను జలపాతం చూశాను!`}
                className="studio-input font-mono text-xs sm:text-sm leading-relaxed"
              />
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => runStory("local_split")}
                  className="studio-btn-primary flex-1"
                >
                  <Sparkles className="w-4 h-4" />
                  Build Scenes from My Script (₹0 Local)
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => runStory("ai")}
                  className="studio-btn-secondary"
                >
                  <Wand2 className="w-4 h-4 text-fuchsia-300" />
                  Generate New Script with AI
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: SCENES & MEDIA */}
        {tab === "scenes" && (
          <div className="space-y-5">
            {/* Timeline Strip */}
            <div className="studio-card rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-white text-sm">Visual Timeline</h2>
                <button type="button" onClick={() => mutateScenes({ action: "add" }, "Added new scene")} className="studio-btn-secondary text-xs py-1.5">
                  <Plus className="w-3.5 h-3.5" /> Add Scene
                </button>
              </div>
              <div className="flex gap-3 overflow-x-auto pb-2">
                {project.scenes.map((sc, idx) => (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => setSelectedSceneIdx(idx)}
                    className={`shrink-0 w-44 rounded-xl overflow-hidden text-left border transition ${
                      idx === selectedSceneIdx
                        ? "border-violet-400 ring-2 ring-violet-500/40"
                        : "border-[#2a3160] hover:border-slate-500"
                    }`}
                  >
                    <div className="aspect-[16/9] bg-[#0a0d24] relative overflow-hidden">
                      {sc.imageUrl && <img src={sc.imageUrl} alt={sc.title} className="w-full h-full object-cover" />}
                      <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/75 text-[11px] font-mono text-white">
                        {idx + 1} · {sc.durationSec}s
                      </span>
                      {sc.videoUrl && (
                        <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-emerald-600/90 text-[10px] font-semibold text-white">
                          CLIP
                        </span>
                      )}
                    </div>
                    <div className="p-2 bg-[#0c1029]">
                      <div className="text-xs font-semibold text-white truncate">{sc.title}</div>
                      <div className="text-[11px] text-slate-400 truncate">{sc.dialogues.length} line(s)</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {activeScene && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* Media Preview */}
                <div className="lg:col-span-6 studio-card rounded-2xl p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-white">{activeScene.title}</h3>
                    <div className="flex gap-1">
                      <button type="button" onClick={() => { mutateScenes({ action: "reorder", sceneId: activeScene.id, direction: "left" }); setSelectedSceneIdx(Math.max(0, selectedSceneIdx - 1)); }} className="studio-btn-secondary p-1.5" title="Move left"><ArrowLeft className="w-3.5 h-3.5" /></button>
                      <button type="button" onClick={() => { mutateScenes({ action: "reorder", sceneId: activeScene.id, direction: "right" }); setSelectedSceneIdx(Math.min(project.scenes.length - 1, selectedSceneIdx + 1)); }} className="studio-btn-secondary p-1.5" title="Move right"><ArrowRight className="w-3.5 h-3.5" /></button>
                      <button type="button" onClick={() => { mutateScenes({ action: "delete", sceneId: activeScene.id }, "Scene deleted"); setSelectedSceneIdx(0); }} className="studio-btn-secondary p-1.5 text-rose-300" title="Delete scene"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  </div>

                  <div className="aspect-[16/9] rounded-xl overflow-hidden bg-[#0a0d24] border border-[#2c3364]">
                    {activeScene.lipsyncVideoUrl || activeScene.videoUrl ? (
                      <video controls src={activeScene.lipsyncVideoUrl || activeScene.videoUrl} className="w-full h-full object-cover" />
                    ) : activeScene.imageUrl ? (
                      <img src={activeScene.imageUrl} alt={activeScene.title} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-xs text-slate-500">No media yet</div>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <label className="studio-btn-secondary cursor-pointer text-xs">
                      <Upload className="w-3.5 h-3.5" /> Upload Image (₹0)
                      <input type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void uploadSceneImage(activeScene.id, f); }} />
                    </label>
                    <button type="button" disabled={busy} onClick={() => generateImage(activeScene)} className="studio-btn-secondary text-xs">
                      <ImageIcon className="w-3.5 h-3.5 text-fuchsia-300" /> AI Image (API)
                    </button>
                    <label className="studio-btn-secondary cursor-pointer text-xs">
                      <Upload className="w-3.5 h-3.5" /> Import MP4/WebM (₹0)
                      <input type="file" accept="video/mp4,video/webm" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void uploadSceneVideo(activeScene.id, f); }} />
                    </label>
                    <button type="button" disabled={busy} onClick={() => generateVideo(activeScene)} className="studio-btn-primary text-xs">
                      <Video className="w-3.5 h-3.5" /> Animate Scene (API)
                    </button>
                  </div>

                  {mediaJobs.filter((j) => j.sceneId === activeScene.id).length > 0 && (
                    <div className="space-y-1.5 pt-2 border-t border-[#252b54]">
                      {mediaJobs.filter((j) => j.sceneId === activeScene.id).slice(0, 3).map((j) => (
                        <div key={j.id} className="flex items-center justify-between text-xs bg-[#0a0d24] rounded-lg px-3 py-2">
                          <span className="capitalize text-slate-300">{j.kind} job ({j.provider})</span>
                          <StatusBadge variant={j.status === "completed" ? "ok" : j.status === "failed" ? "error" : "warn"} label={j.status} />
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Scene Details Editor */}
                <div className="lg:col-span-6 studio-card rounded-2xl p-5 space-y-3">
                  <h3 className="font-bold text-white">Scene Details &amp; Dialogue</h3>
                  <div className="grid grid-cols-2 gap-3">
                    <label className="space-y-1">
                      <span className="text-xs text-slate-400">Title</span>
                      <input value={activeScene.title} onChange={(e) => { const copy = [...project.scenes]; copy[selectedSceneIdx].title = e.target.value; setProject({ ...project, scenes: copy }); }} className="studio-input" />
                    </label>
                    <label className="space-y-1">
                      <span className="text-xs text-slate-400">Duration (sec)</span>
                      <input type="number" min={2} max={20} step={0.5} value={activeScene.durationSec} onChange={(e) => { const copy = [...project.scenes]; copy[selectedSceneIdx].durationSec = Number(e.target.value); setProject({ ...project, scenes: copy }); }} className="studio-input" />
                    </label>
                  </div>
                  <label className="block space-y-1">
                    <span className="text-xs text-slate-400">Visual Description</span>
                    <textarea rows={2} value={activeScene.description} onChange={(e) => { const copy = [...project.scenes]; copy[selectedSceneIdx].description = e.target.value; setProject({ ...project, scenes: copy }); }} className="studio-input" />
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <label className="space-y-1">
                      <span className="text-xs text-slate-400">Camera Direction</span>
                      <input value={activeScene.cameraDirection} onChange={(e) => { const copy = [...project.scenes]; copy[selectedSceneIdx].cameraDirection = e.target.value; setProject({ ...project, scenes: copy }); }} className="studio-input" />
                    </label>
                    <label className="space-y-1">
                      <span className="text-xs text-slate-400">Expression</span>
                      <select value={activeScene.expression} onChange={(e) => { const copy = [...project.scenes]; copy[selectedSceneIdx].expression = e.target.value; setProject({ ...project, scenes: copy }); }} className="studio-input">
                        <option value="friendly">Friendly</option>
                        <option value="excited">Excited</option>
                        <option value="calm">Calm</option>
                        <option value="curious">Curious</option>
                        <option value="gentle">Gentle</option>
                      </select>
                    </label>
                  </div>

                  <div className="space-y-2 pt-2 border-t border-[#252b54]">
                    <span className="text-xs font-semibold text-slate-300">Dialogue Lines</span>
                    {activeScene.dialogues.map((d, dIdx) => (
                      <div key={d.id} className="flex gap-2">
                        <input
                          value={d.speaker}
                          onChange={(e) => {
                            const copy = [...project.scenes];
                            copy[selectedSceneIdx].dialogues[dIdx].speaker = e.target.value.toUpperCase();
                            setProject({ ...project, scenes: copy });
                          }}
                          className="studio-input !w-32 shrink-0 font-mono text-xs"
                        />
                        <input
                          value={d.text}
                          onChange={(e) => {
                            const copy = [...project.scenes];
                            copy[selectedSceneIdx].dialogues[dIdx].text = e.target.value;
                            setProject({ ...project, scenes: copy });
                          }}
                          className="studio-input flex-1 text-xs"
                        />
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => mutateScenes({ action: "update_one", sceneId: activeScene.id, scene: activeScene }, "Scene saved!")}
                    className="studio-btn-primary w-full"
                  >
                    <Save className="w-4 h-4" /> Save Scene Changes
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: VOICES & LIP-SYNC */}
        {tab === "voices" && (
          <div className="space-y-5">
            <div className="studio-card rounded-2xl p-5 space-y-4">
              <h2 className="font-bold text-white">Speaker Voice Assignments</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {speakers.map((sp) => {
                  const vs = project.voiceSettings.find((v) => v.speaker === sp) || {
                    speaker: sp,
                    voiceType: "friendly_narrator" as VoiceType,
                    speed: 1.0,
                    pitch: 0,
                  };
                  return (
                    <div key={sp} className="rounded-xl bg-[#0a0d24] border border-[#2c3364] p-3.5 space-y-2">
                      <div className="font-mono text-xs font-bold text-violet-300">{sp}</div>
                      <select
                        value={vs.voiceType}
                        onChange={(e) => saveVoiceSetting(sp, e.target.value as VoiceType, vs.speed)}
                        className="studio-input text-xs"
                      >
                        <option value="cute_child">Cute Children&apos;s</option>
                        <option value="funny_energetic">Funny Energetic</option>
                        <option value="friendly_narrator">Friendly Narrator</option>
                        <option value="deep_funny">Deep Funny</option>
                        <option value="soft_gentle">Soft Gentle</option>
                      </select>
                      <label className="flex items-center gap-2 text-xs text-slate-400">
                        <span>Speed</span>
                        <input
                          type="range"
                          min={0.7}
                          max={1.35}
                          step={0.05}
                          value={vs.speed}
                          onChange={(e) => saveVoiceSetting(sp, vs.voiceType, Number(e.target.value))}
                          className="accent-violet-500 flex-1"
                        />
                        <span className="font-mono w-8">{vs.speed.toFixed(2)}</span>
                      </label>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="space-y-3">
              {project.scenes.map((sc) => (
                <div key={sc.id} className="studio-card rounded-2xl p-4 space-y-3">
                  <div className="font-bold text-sm text-white">{sc.title}</div>
                  {sc.dialogues.map((d) => (
                    <div key={d.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#0a0d24] rounded-xl p-3">
                      <div className="min-w-0">
                        <span className="font-mono text-xs font-bold text-fuchsia-300 mr-2">{d.speaker}</span>
                        <span className="text-xs sm:text-sm text-slate-200">{d.text}</span>
                        {d.audioUrl && <audio controls src={d.audioUrl} className="mt-2 h-8 w-full max-w-xs" />}
                      </div>
                      <div className="flex flex-wrap gap-1.5 shrink-0">
                        <button type="button" onClick={() => browserSpeak(d.text)} className="studio-btn-secondary px-2.5 py-1.5 text-xs">
                          <Play className="w-3 h-3" /> Preview (₹0)
                        </button>
                        <button type="button" onClick={() => synthesizeLine(sc.id, d.id, d.speaker, d.text)} className="studio-btn-secondary px-2.5 py-1.5 text-xs">
                          <Mic className="w-3 h-3 text-cyan-300" /> Generate MP3
                        </button>
                        <button type="button" onClick={() => triggerLipSync(sc.id, d.id)} className="studio-btn-secondary px-2.5 py-1.5 text-xs">
                          <RefreshCw className="w-3 h-3 text-amber-300" /> Lip-Sync
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: AUDIO MIX */}
        {tab === "mix" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-xs sm:text-sm text-slate-400">
                Assign licensed music &amp; SFX from your library to each scene. Tracks loop and fade smoothly in FFmpeg export.
              </p>
              <Link href="/library" className="studio-btn-secondary text-xs shrink-0">Open Audio Library</Link>
            </div>

            {project.scenes.map((sc, idx) => (
              <div key={sc.id} className="studio-card rounded-2xl p-4 grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                <div className="md:col-span-3">
                  <div className="font-bold text-sm text-white">{sc.title}</div>
                  <div className="text-xs text-slate-400">{sc.sfxSuggestion}</div>
                </div>
                <div className="md:col-span-4 space-y-1">
                  <span className="text-xs text-slate-400">Background Music</span>
                  <select
                    value={sc.musicTrackId || ""}
                    onChange={(e) => {
                      const copy = [...project.scenes];
                      copy[idx].musicTrackId = e.target.value || undefined;
                      setProject({ ...project, scenes: copy });
                    }}
                    className="studio-input text-xs"
                  >
                    <option value="">None</option>
                    {tracks.map((t) => <option key={t.id} value={t.id}>{t.title} ({t.category.replace("_", " ")})</option>)}
                  </select>
                </div>
                <div className="md:col-span-3 space-y-1">
                  <span className="text-xs text-slate-400">SFX Track</span>
                  <select
                    value={sc.sfxTrackId || ""}
                    onChange={(e) => {
                      const copy = [...project.scenes];
                      copy[idx].sfxTrackId = e.target.value || undefined;
                      setProject({ ...project, scenes: copy });
                    }}
                    className="studio-input text-xs"
                  >
                    <option value="">None</option>
                    {tracks.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
                  </select>
                </div>
                <div className="md:col-span-2 flex justify-end">
                  <button
                    type="button"
                    onClick={() => mutateScenes({ action: "update_one", sceneId: sc.id, scene: sc }, "Audio mix saved!")}
                    className="studio-btn-primary text-xs w-full md:w-auto"
                  >
                    Save Mix
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TAB 5: FFMPEG EXPORT */}
        {tab === "export" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-5 studio-card rounded-2xl p-5 space-y-4">
              <h2 className="font-bold text-white">Export Finished MP4 (FFmpeg)</h2>
              <div className="space-y-3 text-xs">
                <label className="block space-y-1 text-slate-300">
                  <span>Resolution</span>
                  <select value={resolution} onChange={(e) => setResolution(e.target.value as "720p" | "1080p")} className="studio-input">
                    <option value="720p">720p HD (Fast)</option>
                    <option value="1080p">1080p Full HD</option>
                  </select>
                </label>
                <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
                  <input type="checkbox" checked={includeFades} onChange={(e) => setIncludeFades(e.target.checked)} className="accent-violet-500" />
                  Smooth fade-in / fade-out transitions
                </label>
                <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
                  <input type="checkbox" checked={allowStillFallback} onChange={(e) => setAllowStillFallback(e.target.checked)} className="accent-violet-500" />
                  Animate still scene images with subtle Ken Burns zoom when a video clip is missing
                </label>
              </div>
              <button type="button" onClick={startExport} disabled={Boolean(activeExportId)} className="studio-btn-primary w-full">
                <Film className="w-4 h-4" />
                {activeExportId ? "Exporting MP4..." : `Export ${resolution} ${project.aspectRatio} MP4`}
              </button>
              <p className="text-xs text-slate-400 leading-relaxed">
                Uses local server-side FFmpeg (H.264 + AAC, ₹0 encoding cost) combining your clips, dialogue audio, music, SFX, and fades.
              </p>
            </div>

            <div className="lg:col-span-7 studio-card rounded-2xl p-5 space-y-4">
              <h2 className="font-bold text-white">Export History &amp; Preview</h2>
              {exportJobs.length === 0 ? (
                <p className="text-xs text-slate-400">No exports yet. Click Export MP4 to render your video.</p>
              ) : (
                <div className="space-y-4">
                  {exportJobs.map((j) => (
                    <div key={j.id} className="rounded-xl bg-[#0a0d24] border border-[#2c3364] p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="text-xs text-slate-300 font-mono">
                          {j.resolution} · {j.aspectRatio} · {j.id}
                        </div>
                        <StatusBadge
                          variant={j.status === "completed" ? "ok" : j.status === "failed" ? "error" : "warn"}
                          label={j.status === "running" ? `${j.progress}%` : j.status}
                        />
                      </div>
                      {(j.status === "queued" || j.status === "running") && (
                        <div className="w-full h-2 rounded-full bg-[#1a2048] overflow-hidden">
                          <div className="h-full bg-gradient-to-r from-violet-500 to-fuchsia-500 transition-all" style={{ width: `${j.progress}%` }} />
                        </div>
                      )}
                      {j.errorMessage && <div className="text-xs text-rose-300">{j.errorMessage}</div>}
                      {j.status === "completed" && j.outputUrl && (
                        <div className="space-y-2.5">
                          <video
                            controls
                            preload="metadata"
                            poster={project.scenes[0]?.imageUrl}
                            src={j.outputUrl}
                            className="w-full rounded-lg max-h-72 bg-black"
                          />
                          <a href={j.outputUrl} download={`${project.title.replace(/\s+/g, "-")}.mp4`} className="studio-btn-primary text-xs">
                            <Download className="w-4 h-4" /> Download MP4
                          </a>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
