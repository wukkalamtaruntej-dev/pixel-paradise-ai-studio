"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Copy,
  CopyPlus,
  Download,
  Edit3,
  Layers,
  Loader2,
  Mic,
  Pause,
  Play,
  Plus,
  Save,
  ShieldCheck,
  SkipBack,
  SkipForward,
  Sparkles,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { AtmosphereOverlay } from "@/components/AtmosphereOverlay";
import {
  CINEMATIC_PRESETS,
  FX_OPTIONS,
  GRADE_OPTIONS,
  getCameraClass,
  getGradeCssFilter,
} from "@/lib/cinematicPresets";
import { render2DRiggedFrame, sampleSpeechCadence } from "@/lib/rigged2DRenderer";
import type {
  AspectRatio,
  CaptionStyle,
  Project,
  ProjectCharacter,
  Scene,
  VoiceType,
} from "@/types/studio";

function fmt(sec: number) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function AnimationStudioClient({ projectId }: { projectId: string }) {
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playhead, setPlayhead] = useState(0);
  const [voiceOn, setVoiceOn] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showPrompts, setShowPrompts] = useState(false);
  const [showStages, setShowStages] = useState(false);
  const [showPlan, setShowPlan] = useState(false);
  const [genBusy, setGenBusy] = useState<string | null>(null);
  const [editingChar, setEditingChar] = useState<ProjectCharacter | null>(null);
  const [exporting, setExporting] = useState(false);
  const [exportMsg, setExportMsg] = useState("");
  const [exportPct, setExportPct] = useState(0);
  const [exportUrl, setExportUrl] = useState<string | null>(null);
  const [toast, setToast] = useState<{ kind: "info" | "error" | "success"; text: string } | null>(null);
  const [lipLevelUi, setLipLevelUi] = useState(0);
  const [activeJobs, setActiveJobs] = useState<
    Array<{
      id: string;
      sceneId: string;
      kind: "video" | "lipsync";
      provider: string;
      status: "queued" | "processing" | "completed" | "failed";
      createdAt: string;
      durationSec: number;
    }>
  >([]);
  const [nowTs, setNowTs] = useState<number>(() => Date.now());
  const [gpuWorker, setGpuWorker] = useState<{
    isOwner?: boolean;
    configured: boolean;
    reachable?: boolean;
    baseUrl?: string;
    gpuName?: string;
    colabNotebookUrl?: string;
  } | null>(null);
  const [showGpuModal, setShowGpuModal] = useState(false);
  const [gpuUrlInput, setGpuUrlInput] = useState("");
  const [gpuBusy, setGpuBusy] = useState(false);
  const [gpuMsg, setGpuMsg] = useState("");

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mediaCache = useRef<Record<string, HTMLImageElement | HTMLVideoElement>>({});
  const lastSpokenRef = useRef<number>(-1);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const freqBufRef = useRef<Uint8Array<ArrayBuffer> | null>(null);
  const sourceBoundRef = useRef<boolean>(false);
  const lipLevelRef = useRef<number>(0);
  const lastUiLevelTsRef = useRef<number>(0);
  const activePollIdsRef = useRef<Set<string>>(new Set());
  const toastTimerRef = useRef<number | null>(null);

  const flash = useCallback((msg: string, forcedKind?: "info" | "error" | "success") => {
    const inferredKind: "info" | "error" | "success" =
      forcedKind ||
      (/fail|error|offline|limit reached|needs config|blocked|could not|invalid|not found|cancel/i.test(msg)
        ? "error"
        : /done|finished|saved|connected|generated|uploaded|copied|attached/i.test(msg)
          ? "success"
          : "info");
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToast({ kind: inferredKind, text: msg });
    // Keep error notices visible until dismissed; auto-clear short info/success after 6s.
    if (inferredKind !== "error") {
      toastTimerRef.current = window.setTimeout(() => {
        setToast((c) => (c?.text === msg ? null : c));
      }, 6000);
    }
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/projects/${projectId}`, { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      setProject(data.project);
      if (Array.isArray(data.mediaJobs)) {
        const running = data.mediaJobs.filter(
          (j: { status: string }) => j.status === "queued" || j.status === "processing"
        );
        setActiveJobs(running);
      }
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  const loadGpuWorker = useCallback(async () => {
    try {
      const res = await fetch("/api/settings/worker", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      setGpuWorker(data);
      if (data.baseUrl) setGpuUrlInput(data.baseUrl);
    } catch {
      // ignore transient error
    }
  }, []);

  useEffect(() => {
    void load();
    void loadGpuWorker();
  }, [load, loadGpuWorker]);

  useEffect(() => {
    if (activeJobs.length === 0) return;
    const t = window.setInterval(() => setNowTs(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [activeJobs.length]);

  const scenes = project?.scenes || [];
  const characters = project?.projectCharacters || [];
  const activeScene: Scene | undefined = scenes[selectedIdx] || scenes[0];
  const aspect: AspectRatio = project?.aspectRatio || "9:16";
  const captionStyle: CaptionStyle = project?.captionStyle || "bold_outline";
  const totalSec = Math.max(1, scenes.reduce((a, s) => a + (s.durationSec || 5), 0));

  const dims = aspect === "9:16" ? { w: 540, h: 960 } : aspect === "1:1" ? { w: 720, h: 720 } : { w: 960, h: 540 };

  const sceneAt = useCallback(
    (t: number) => {
      let acc = 0;
      for (let i = 0; i < scenes.length; i++) {
        const d = scenes[i].durationSec || 5;
        if (t < acc + d || i === scenes.length - 1) {
          return {
            idx: i,
            scene: scenes[i],
            progress: Math.min(1, Math.max(0, (t - acc) / d)),
          };
        }
        acc += d;
      }
      return { idx: 0, scene: scenes[0], progress: 0 };
    },
    [scenes]
  );

  const ensureAnalyser = useCallback(() => {
    if (typeof window === "undefined") return;
    const el = audioElRef.current;
    if (!el) return;
    try {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new Ctx();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === "suspended") {
        void ctx.resume().catch(() => {});
      }
      if (!sourceBoundRef.current) {
        const src = ctx.createMediaElementSource(el);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        analyser.smoothingTimeConstant = 0.65;
        src.connect(analyser);
        analyser.connect(ctx.destination);
        analyserRef.current = analyser;
        freqBufRef.current = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
        sourceBoundRef.current = true;
      }
    } catch {
      // Ignore if AudioContext is blocked or already attached
    }
  }, []);

  const stopSpeech = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    if (audioElRef.current) {
      audioElRef.current.pause();
      audioElRef.current.currentTime = 0;
    }
    lipLevelRef.current = 0;
    setLipLevelUi(0);
  }, []);

  const speak = useCallback(
    (text: string, audioUrl?: string) => {
      if (!voiceOn || typeof window === "undefined") return;
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
      if (audioUrl && audioElRef.current) {
        ensureAnalyser();
        const el = audioElRef.current;
        if (el.src !== new URL(audioUrl, window.location.origin).href) {
          el.src = audioUrl;
        }
        el.currentTime = 0;
        void el.play().catch(() => {
          // Autoplay blocked — fall back quietly to speechSynthesis cadence
        });
        return;
      }
      if (!("speechSynthesis" in window) || !text.trim()) return;
      const u = new SpeechSynthesisUtterance(text);
      u.lang = /[\u0C00-\u0C7F]/.test(text) ? "te-IN" : "en-US";
      u.rate = 0.96;
      window.speechSynthesis.speak(u);
    },
    [voiceOn, ensureAnalyser]
  );

  // Live 30 FPS 2D Rigged Animation Canvas Loop + Real Audio-Reactive Lip Level
  useEffect(() => {
    let raf = 0;
    let last = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const clock = now / 1000;

      // Sample real Web Audio API amplitude when MP3 is playing; else rhythmic cadence when playing
      const audioEl = audioElRef.current;
      const isMp3Playing = Boolean(audioEl && !audioEl.paused && !audioEl.ended);
      let nextLip = 0;
      if (isMp3Playing && analyserRef.current && freqBufRef.current) {
        analyserRef.current.getByteFrequencyData(freqBufRef.current);
        let sum = 0;
        // Focus on human speech frequency bins (low-to-mid range)
        const count = Math.min(28, freqBufRef.current.length);
        for (let i = 1; i < count; i++) sum += freqBufRef.current[i];
        const avg = count > 1 ? sum / (count - 1) : 0;
        nextLip = Math.min(1, Math.max(0, (avg - 14) / 105));
      } else if (isPlaying) {
        nextLip = sampleSpeechCadence(clock, true);
      }
      lipLevelRef.current = lipLevelRef.current * 0.45 + nextLip * 0.55;

      // Update React UI waveform badge at ~12fps to keep rendering light
      if (now - lastUiLevelTsRef.current > 80) {
        lastUiLevelTsRef.current = now;
        const rounded = Math.round(lipLevelRef.current * 100) / 100;
        setLipLevelUi((prev) => (Math.abs(prev - rounded) > 0.03 ? rounded : prev));
      }

      if (isPlaying && scenes.length) {
        setPlayhead((prev) => {
          const next = prev + dt;
          if (next >= totalSec) {
            setIsPlaying(false);
            stopSpeech();
            return 0;
          }
          const cur = sceneAt(next);
          if (cur.idx !== lastSpokenRef.current) {
            lastSpokenRef.current = cur.idx;
            setSelectedIdx(cur.idx);
            const txt = cur.scene.subtitleText || cur.scene.dialogues.map((d) => d.text).join(" ");
            speak(txt, cur.scene.dialogues?.[0]?.audioUrl);
          }
          return next;
        });
      }

      const canvas = canvasRef.current;
      if (canvas && scenes.length) {
        const ctx = canvas.getContext("2d");
        if (ctx) {
          const cur = sceneAt(playhead);
          const customUrl = cur.scene.lipsyncVideoUrl || cur.scene.videoUrl;
          let mediaEl: HTMLImageElement | HTMLVideoElement | null = null;
          if (customUrl) {
            const cached = mediaCache.current[customUrl];
            if (!cached) {
              const v = document.createElement("video");
              v.src = customUrl;
              v.muted = true;
              v.loop = true;
              v.playsInline = true;
              void v.play().catch(() => {});
              mediaCache.current[customUrl] = v;
              mediaEl = v;
            } else {
              mediaEl = cached;
            }
          }
          render2DRiggedFrame({
            ctx,
            w: canvas.width,
            h: canvas.height,
            scene: cur.scene,
            characters,
            progress: isPlaying ? cur.progress : 0.35 + 0.1 * Math.sin(clock * 0.8),
            clock,
            isPlaying: isPlaying || isMp3Playing,
            captionStyle,
            uploadedMedia: mediaEl,
            lipOpenLevel: isPlaying || isMp3Playing ? lipLevelRef.current : 0,
          });
        }
      }
      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [isPlaying, playhead, scenes, characters, captionStyle, sceneAt, totalSec, speak, stopSpeech]);

  const togglePlay = () => {
    const next = !isPlaying;
    setIsPlaying(next);
    if (next && scenes.length) {
      const cur = sceneAt(playhead);
      lastSpokenRef.current = cur.idx;
      speak(
        cur.scene.subtitleText || cur.scene.dialogues.map((d) => d.text).join(" "),
        cur.scene.dialogues?.[0]?.audioUrl
      );
    } else {
      stopSpeech();
    }
  };

  const jumpToScene = (idx: number) => {
    if (!scenes.length) return;
    const clamped = Math.max(0, Math.min(scenes.length - 1, idx));
    setSelectedIdx(clamped);
    let acc = 0;
    for (let i = 0; i < clamped; i++) acc += scenes[i].durationSec || 5;
    setPlayhead(acc);
    lastSpokenRef.current = clamped;
  };

  const saveAll = async (nextScenes?: Scene[], nextChars?: ProjectCharacter[]) => {
    if (!project) return;
    setSaving(true);
    try {
      const res = await fetch("/api/scenes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: project.id,
          action: "replace_all",
          scenes: nextScenes || project.scenes,
          projectCharacters: nextChars || project.projectCharacters,
        }),
      });
      if (!res.ok) throw new Error("Save failed");
      const data = await res.json();
      setProject(data.project);
      flash("Saved project!");
    } catch {
      flash("Could not save changes.");
    } finally {
      setSaving(false);
    }
  };

  const sceneAction = async (action: "add" | "delete" | "duplicate" | "approve" | "reorder", sceneId?: string, direction?: "left" | "right") => {
    if (!project) return;
    const res = await fetch("/api/scenes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ projectId: project.id, action, sceneId, direction }),
    });
    if (!res.ok) return;
    const data = await res.json();
    setProject(data.project);
    if (action === "add") setSelectedIdx(Math.max(0, data.project.scenes.length - 1));
    if (action === "delete") setSelectedIdx((i) => Math.max(0, i - 1));
    flash(`Scene ${action} done`);
  };

  const updateActive = (patch: Partial<Scene>) => {
    if (!project || !activeScene) return;
    const next = project.scenes.map((s, i) => (i === selectedIdx ? { ...s, ...patch } : s));
    setProject({ ...project, scenes: next });
  };

  const uploadSceneClip = async (file: File) => {
    if (!project || !activeScene) return;
    const fd = new FormData();
    fd.append("file", file);
    fd.append("projectId", project.id);
    fd.append("sceneId", activeScene.id);
    const endpoint = file.type.startsWith("video/") ? "/api/videos/upload" : "/api/images/upload";
    const res = await fetch(endpoint, { method: "POST", body: fd });
    if (!res.ok) {
      flash("Upload failed.");
      return;
    }
    const data = await res.json();
    setProject(data.project);
    flash(`Uploaded ${file.name}`);
  };

  const generateSceneAsset = async (kind: "image" | "video") => {
    if (!project || !activeScene) return;
    setGenBusy(kind);
    try {
      const endpoint = kind === "image" ? "/api/images" : "/api/videos";
      const requestedDur = Math.min(10, Math.max(3, Math.round(activeScene.durationSec || 5)));
      const body =
        kind === "image"
          ? {
              projectId: project.id,
              sceneId: activeScene.id,
              prompt: activeScene.imagePrompt || activeScene.description,
              expression: activeScene.expression || "friendly",
              variations: 1,
              characterIds: activeScene.characterIds || [],
            }
          : {
              projectId: project.id,
              sceneId: activeScene.id,
              prompt: activeScene.animationPrompt || activeScene.description,
              durationSec: requestedDur,
              useSceneImage: Boolean(activeScene.imageUrl),
            };
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (res.status === 503 && data.status === "needs_configuration") {
        if (kind === "video" && gpuWorker?.isOwner) {
          setShowGpuModal(true);
          flash(data.error || "Paste your free Colab trycloudflare.com link to generate 3D videos!", "error");
        } else {
          flash(
            kind === "video"
              ? "Free 3D GPU is currently offline. Upload an MP4 via Clip/Img or ask the owner to connect Colab."
              : `Needs config: set ${(data.envVars || []).join(" & ")} in Render → Environment.`,
            "error"
          );
        }
        return;
      }
      if (!res.ok) throw new Error(data.error || `Failed to generate ${kind}.`);
      if (data.project) setProject(data.project);
      if (kind === "video" && data.job?.id) {
        setActiveJobs((prev) => [data.job, ...prev.filter((j) => j.id !== data.job.id)]);
        flash(
          data.freeGpu
            ? "Sent to your free Colab T4 GPU (Wan 2.2 5B)! Takes ~8–15 min — safe to refresh, it will auto-attach when done."
            : `3D video job queued (${data.job.id}) — checking status automatically...`,
          "info"
        );
        void pollMediaJob(data.job.id, "video", Boolean(data.freeGpu));
      } else {
        flash(data.notice || `Generated 3D scene frame (${data.provider || "image"})!`, "success");
      }
    } catch (err) {
      flash(err instanceof Error ? err.message : "Generation failed.", "error");
    } finally {
      setGenBusy(null);
    }
  };

  const pollMediaJob = useCallback(async (jobId: string, kind: "video" | "lipsync", isFreeGpu = false) => {
    if (activePollIdsRef.current.has(jobId)) return;
    activePollIdsRef.current.add(jobId);
    const label = kind === "lipsync" ? "Lip-sync" : isFreeGpu ? "Free GPU 3D video" : "3D video";
    const maxAttempts = isFreeGpu ? 180 : 60;
    const waitMs = isFreeGpu ? 8000 : 4000;
    try {
      for (let i = 0; i < maxAttempts; i++) {
        if (!activePollIdsRef.current.has(jobId)) return;
        await new Promise((r) => setTimeout(r, waitMs));
        if (!activePollIdsRef.current.has(jobId)) return;
        try {
          const res = await fetch(`/api/videos/${jobId}`, { cache: "no-store" });
          if (!res.ok) continue;
          const d = await res.json();
          const st = d.job?.status;
          if (st === "queued" || st === "processing") {
            setActiveJobs((prev) =>
              prev.map((j) => (j.id === jobId ? { ...j, status: st } : j))
            );
            continue;
          }
          setActiveJobs((prev) => prev.filter((j) => j.id !== jobId));
          if (st === "completed") {
            await load();
            flash(`${label} finished! Attached directly to your scene.`, "success");
            return;
          }
          if (st === "failed") {
            flash(`${label} failed: ${d.job?.errorMessage || "provider error"}`, "error");
            return;
          }
          if (d.pollWarning && !isFreeGpu) {
            flash(`${label} poll warning: ${d.pollWarning}`, "error");
            return;
          }
        } catch {
          // Keep polling on transient network blips
        }
      }
      flash(`${label} job is still processing (${jobId}). Reload in a minute to keep checking.`, "info");
    } finally {
      activePollIdsRef.current.delete(jobId);
    }
  }, [flash, load]);

  const cancelMediaJob = async (jobId: string) => {
    activePollIdsRef.current.delete(jobId);
    setActiveJobs((prev) => prev.filter((j) => j.id !== jobId));
    try {
      const res = await fetch(`/api/videos/${jobId}`, { method: "DELETE" });
      if (res.ok) {
        flash("Canceled pending render job. You can start a new one anytime.", "info");
      }
    } catch {
      flash("Could not cancel job on server — refresh to check status.", "error");
    }
  };

  useEffect(() => {
    for (const job of activeJobs) {
      if ((job.status === "queued" || job.status === "processing") && !activePollIdsRef.current.has(job.id)) {
        void pollMediaJob(job.id, job.kind, job.provider === "comfyui-colab-wan22");
      }
    }
  }, [activeJobs, pollMediaJob]);

  const connectFreeGpu = async () => {
    if (!gpuUrlInput.trim()) return;
    setGpuBusy(true);
    setGpuMsg("");
    try {
      const res = await fetch("/api/settings/worker", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: gpuUrlInput.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setGpuMsg(`❌ ${data.error || "Could not connect to Colab GPU."}`);
        return;
      }
      setGpuWorker(data);
      setGpuMsg(`✅ Connected! ${data.note || "Ready to generate 3D videos."}`);
      flash("Free Colab GPU connected! Click Generate 3D Video now.");
    } catch {
      setGpuMsg("❌ Network error while checking that link.");
    } finally {
      setGpuBusy(false);
    }
  };

  const disconnectFreeGpu = async () => {
    setGpuBusy(true);
    setGpuMsg("");
    try {
      await fetch("/api/settings/worker", { method: "DELETE" });
      setGpuUrlInput("");
      await loadGpuWorker();
      setGpuMsg("Disconnected.");
    } finally {
      setGpuBusy(false);
    }
  };

  const translateAllScenes = async (targetLang: "english" | "telugu" | "english_telugu") => {
    if (!project || genBusy) return;
    setGenBusy("translate");
    try {
      const res = await fetch(`/api/projects/${project.id}/language`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ language: targetLang }),
      });
      const data = await res.json();
      if (!res.ok) {
        flash(data.error || "Could not translate scenes.", "error");
        return;
      }
      if (data.project) setProject(data.project);
      flash(data.notice || "All scenes updated to the selected language!", "success");
    } catch {
      flash("Network error while translating scenes.", "error");
    } finally {
      setGenBusy(null);
    }
  };

  const generateTurnaround = async (charId: string, charName: string) => {
    if (!project || genBusy) return;
    setGenBusy(`turn-${charId}`);
    try {
      const res = await fetch(`/api/projects/${project.id}/characters/${charId}/turnaround`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        flash(data.error || `Could not generate turnaround for ${charName}.`, "error");
        return;
      }
      if (data.project) setProject(data.project);
      flash(data.notice || `Generated turnaround sheet for ${charName}!`, "success");
    } catch {
      flash(`Network error generating turnaround for ${charName}.`, "error");
    } finally {
      setGenBusy(null);
    }
  };

  const generateSceneVoice = async () => {
    if (!project || !activeScene) return;
    const dlg = activeScene.dialogues?.[0];
    if (!dlg || !dlg.text.trim()) {
      flash("Add narration or dialogue text first.");
      return;
    }
    setGenBusy("voice");
    try {
      const res = await fetch("/api/voice/line", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: project.id,
          sceneId: activeScene.id,
          dialogueId: dlg.id,
          speaker: dlg.speaker,
          text: dlg.text,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Voice generation failed.");
      if (data.project) setProject(data.project);
      flash(`Generated free MP3 voice (${data.languageCode}) — mixed into Export MP4!`);
    } catch (err) {
      flash(err instanceof Error ? err.message : "Voice generation failed.");
    } finally {
      setGenBusy(null);
    }
  };

  const requestLipSyncApi = async () => {
    if (!project || !activeScene) return;
    const dlg = activeScene.dialogues?.[0];
    if (!activeScene.videoUrl) {
      flash("Generate or upload a 3D video clip for this scene first, then run Lip-Sync Clip (API).");
      return;
    }
    if (!dlg?.audioUrl) {
      flash("Click Save MP3 (₹0) first so lip-sync has speech audio to match.");
      return;
    }
    setGenBusy("lipsync");
    try {
      const res = await fetch("/api/lipsync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: project.id,
          sceneId: activeScene.id,
          dialogueId: dlg.id,
        }),
      });
      const data = await res.json();
      if (res.status === 503 && data.status === "needs_configuration") {
        flash("Needs config: set LIPSYNC_API_KEY & LIPSYNC_MODEL (e.g. sync/lipsync-2) in Render → Environment.");
        return;
      }
      if (!res.ok) throw new Error(data.error || "Lip-sync job failed.");
      if (data.job?.id) {
        setActiveJobs((prev) => [data.job, ...prev.filter((j) => j.id !== data.job.id)]);
        flash(`Lip-sync job queued (${data.job.id}) — checking status automatically...`, "info");
        void pollMediaJob(data.job.id, "lipsync");
      } else {
        flash("Lip-sync job queued!");
      }
    } catch (err) {
      flash(err instanceof Error ? err.message : "Lip-sync request failed.");
    } finally {
      setGenBusy(null);
    }
  };

  const generateAllFreeAssets = async () => {
    if (!project || !scenes.length || genBusy) return;
    setGenBusy("all");
    let latestProject = project;
    let imgOk = 0;
    let imgFail = 0;
    let lastImgErr = "";
    let voiceOk = 0;
    let usedPollinations = false;
    try {
      for (let i = 0; i < latestProject.scenes.length; i++) {
        const sc = latestProject.scenes[i];
        if (!sc.imageUrl && !sc.videoUrl && !sc.lipsyncVideoUrl) {
          if (usedPollinations && i > 0) {
            flash(`Waiting ~45s free image cooldown before scene ${i + 1}/${latestProject.scenes.length}...`);
            await new Promise((r) => setTimeout(r, 46000));
          }
          flash(`Generating free frame ${i + 1}/${latestProject.scenes.length}...`);
          const res = await fetch("/api/images", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              projectId: latestProject.id,
              sceneId: sc.id,
              prompt: sc.imagePrompt || sc.description,
              expression: sc.expression || "friendly",
              variations: 1,
              characterIds: sc.characterIds || [],
            }),
          });
          const d = await res.json().catch(() => ({}));
          if (res.ok) {
            if (d.project) latestProject = d.project;
            if (d.provider === "pollinations-free") usedPollinations = true;
            imgOk++;
          } else {
            imgFail++;
            lastImgErr = d.error || `HTTP ${res.status}`;
          }
        }
        const dlg = sc.dialogues?.[0];
        if (dlg && dlg.text.trim() && !dlg.audioUrl) {
          flash(`Generating free voice ${i + 1}/${latestProject.scenes.length}...`);
          const vr = await fetch("/api/voice/line", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              projectId: latestProject.id,
              sceneId: sc.id,
              dialogueId: dlg.id,
              speaker: dlg.speaker,
              text: dlg.text,
            }),
          });
          if (vr.ok) {
            const vd = await vr.json();
            if (vd.project) latestProject = vd.project;
            voiceOk++;
          }
        }
        setProject(latestProject);
      }
      if (imgFail > 0 && imgOk === 0) {
        flash(`Generated ${voiceOk} voice(s), but image generation failed: ${lastImgErr}`);
      } else if (imgFail > 0) {
        flash(`Generated ${imgOk} frame(s), ${voiceOk} voice(s) (${imgFail} frame failed: ${lastImgErr}).`);
      } else {
        flash(`Done! Generated ${imgOk} free frame(s) & ${voiceOk} free MP3 voice(s). Click Export MP4!`);
      }
    } catch (err) {
      flash(err instanceof Error ? err.message : "Batch free generation failed.");
    } finally {
      setGenBusy(null);
    }
  };

  const handleExportMp4 = async () => {
    if (!project || exporting || !scenes.length) return;
    const isGenerativeMode =
      project.animationMode === "3d_cinematic" || project.animationMode === "realistic_explainer";
    if (isGenerativeMode) {
      const missingScenes = scenes
        .map((sc, i) => (!sc.imageUrl && !sc.videoUrl && !sc.lipsyncVideoUrl ? i + 1 : null))
        .filter((n): n is number => n !== null);
      if (missingScenes.length) {
        flash(
          `Cannot export 3D MP4 yet: scene(s) ${missingScenes.join(", ")} have no generated or uploaded 3D frame/clip. Configure IMAGE_API_KEY/VIDEO_API_KEY, upload media, or switch to 2D Animation mode.`
        );
        return;
      }
    }

    setExporting(true);
    setExportUrl(null);
    setExportPct(5);
    setExportMsg(isGenerativeMode ? "Preparing real scene media..." : "Rendering 2D animated scene snapshots...");
    try {
      // Save latest edits first
      await fetch("/api/scenes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: project.id,
          action: "replace_all",
          scenes: project.scenes,
          projectCharacters: project.projectCharacters,
        }),
      });

      // Only render 2D rigged canvas clips for 2D Animation projects
      if (!isGenerativeMode) {
        const off = document.createElement("canvas");
        off.width = dims.w;
        off.height = dims.h;
        const octx = off.getContext("2d");
        const canRecord =
          typeof MediaRecorder !== "undefined" &&
          typeof off.captureStream === "function";
        const mimeType = canRecord
          ? ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"].find((t) =>
              MediaRecorder.isTypeSupported(t)
            ) || ""
          : "";

        if (octx) {
          for (let i = 0; i < scenes.length; i++) {
            const sc = scenes[i];
            const isAutoCaptured = Boolean(sc.videoUrl && sc.videoUrl.includes("auto-2d-scene-"));
            if ((sc.videoUrl && !isAutoCaptured) || sc.lipsyncVideoUrl) continue; // preserve real uploaded/generated video clips!

            let uploadedAnimated = false;
            if (canRecord && mimeType) {
              setExportMsg(`Recording animated 2D scene ${i + 1}/${scenes.length} (with lip movement)...`);
              try {
                const durMs = Math.min(Math.max(2500, (sc.durationSec || 4) * 1000), 6000);
                const stream = off.captureStream(20);
                const recorder = new MediaRecorder(stream, {
                  mimeType,
                  videoBitsPerSecond: 1_800_000,
                });
                const chunks: BlobPart[] = [];
                recorder.ondataavailable = (ev) => {
                  if (ev.data && ev.data.size > 0) chunks.push(ev.data);
                };
                const done = new Promise<Blob>((resolve) => {
                  recorder.onstop = () => resolve(new Blob(chunks, { type: "video/webm" }));
                });

                recorder.start();
                const t0 = performance.now();
                await new Promise<void>((resolve) => {
                  const step = (now: number) => {
                    const elapsed = now - t0;
                    const progress = Math.min(1, elapsed / durMs);
                    const clock = elapsed / 1000 + i * 1.1;
                    const hasSpeech = Boolean(
                      sc.narration?.trim() || sc.dialogues?.some((d) => d.text.trim())
                    );
                    render2DRiggedFrame({
                      ctx: octx,
                      w: off.width,
                      h: off.height,
                      scene: sc,
                      characters,
                      progress,
                      clock,
                      isPlaying: hasSpeech,
                      captionStyle: "none",
                      lipOpenLevel: hasSpeech ? sampleSpeechCadence(clock, true) : 0,
                    });
                    if (elapsed < durMs) {
                      window.setTimeout(() => requestAnimationFrame(step), 38);
                    } else {
                      resolve();
                    }
                  };
                  requestAnimationFrame(step);
                });
                recorder.stop();
                stream.getTracks().forEach((t) => t.stop());
                const webmBlob = await done;
                if (webmBlob.size > 1024) {
                  const fd = new FormData();
                  fd.append(
                    "file",
                    new File([webmBlob], `auto-2d-scene-${i + 1}.webm`, { type: "video/webm" })
                  );
                  fd.append("projectId", project.id);
                  fd.append("sceneId", sc.id);
                  const upRes = await fetch("/api/videos/upload", { method: "POST", body: fd });
                  uploadedAnimated = upRes.ok;
                }
              } catch {
                uploadedAnimated = false;
              }
            }

            if (!uploadedAnimated) {
              setExportMsg(`Rendering 2D snapshot ${i + 1}/${scenes.length}...`);
              render2DRiggedFrame({
                ctx: octx,
                w: off.width,
                h: off.height,
                scene: sc,
                characters,
                progress: 0.45,
                clock: 1.2 + i * 0.4,
                isPlaying: true,
                captionStyle: "none",
              });
              const blob = await new Promise<Blob | null>((res) => off.toBlob(res, "image/png"));
              if (blob) {
                const fd = new FormData();
                fd.append("file", new File([blob], `scene-${i + 1}.png`, { type: "image/png" }));
                fd.append("projectId", project.id);
                fd.append("sceneId", sc.id);
                await fetch("/api/images/upload", { method: "POST", body: fd });
              }
            }
            setExportPct(Math.round(5 + ((i + 1) / scenes.length) * 20));
          }
        }
      } else {
        setExportPct(25);
      }

      setExportMsg("Encoding real H.264 + AAC MP4 via FFmpeg...");
      const eRes = await fetch("/api/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: project.id,
          resolution: "720p",
          includeFades: true,
          allowStillFallback: true,
          shorts: { captionStyle },
        }),
      });
      const eData = await eRes.json();
      if (!eRes.ok) throw new Error(eData.error || "Export failed.");

      const jobId = eData.job.id;
      for (let i = 0; i < 60; i++) {
        await new Promise((r) => setTimeout(r, 500));
        const st = await (await fetch(`/api/export/${jobId}`)).json();
        setExportPct(Math.max(25, st.job.progress || 30));
        if (st.job.status === "completed" && st.job.outputUrl) {
          setExportUrl(st.job.outputUrl);
          const a = document.createElement("a");
          a.href = st.job.outputUrl;
          a.download = `${project.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.mp4`;
          a.click();
          flash("MP4 downloaded!");
          return;
        }
        if (st.job.status === "failed") throw new Error(st.job.errorMessage || "Export failed.");
      }
      throw new Error("Export timed out.");
    } catch (err) {
      flash(err instanceof Error ? err.message : "Export failed.");
    } finally {
      setExporting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#070a1a] flex items-center justify-center text-slate-300 text-sm gap-2">
        <Loader2 className="w-5 h-5 animate-spin text-violet-400" /> Loading Animation Studio...
      </div>
    );
  }

  if (!project) {
    return (
      <div className="min-h-screen bg-[#070a1a] flex flex-col items-center justify-center text-slate-300 gap-4 p-6">
        <p>Project not found.</p>
        <Link href="/" className="studio-btn-primary">Create New Video</Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden flex flex-col bg-[#070a1a] text-slate-100">
      <audio ref={audioElRef} preload="auto" crossOrigin="anonymous" className="hidden" />
      {/* Studio Top Bar */}
      <header className="h-14 px-3 sm:px-5 border-b border-[#252b54] bg-[#0b0e23]/95 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <Link href="/" className="text-xs px-2.5 py-1.5 rounded-lg border border-[#2c3364] hover:bg-[#171c3d] text-slate-300 shrink-0">
            ← New
          </Link>
          <input
            value={project.title}
            onChange={(e) => setProject({ ...project, title: e.target.value })}
            className="bg-transparent font-bold text-sm text-white focus:outline-none focus:bg-[#151a3b] px-2 py-1 rounded-lg truncate max-w-[200px] sm:max-w-[300px]"
          />
          <span className="hidden md:inline-block text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 font-semibold">
            {project.engine === "2d_scripted" ? "2D Scripted (₹0 CPU)" : project.engine || "auto"}
          </span>
          <span className="hidden lg:inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-emerald-950/50 border border-emerald-400/30 text-emerald-200 font-semibold">
            <ShieldCheck className="w-3 h-3 text-emerald-300" />
            Family-Safe
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowPlan((v) => !v)}
            className="studio-btn-secondary py-1.5 px-2.5 text-xs hidden sm:inline-flex"
          >
            Plan &amp; QC
          </button>
          <button
            type="button"
            onClick={() => setShowStages((v) => !v)}
            className="studio-btn-secondary py-1.5 px-2.5 text-xs hidden sm:inline-flex"
          >
            Pipeline Status
          </button>
          <button
            type="button"
            onClick={() => void saveAll()}
            disabled={saving}
            className="studio-btn-secondary py-1.5 px-3 text-xs"
          >
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            Save
          </button>
          <button
            type="button"
            onClick={() => void handleExportMp4()}
            disabled={exporting}
            className="studio-btn-primary py-1.5 px-3.5 text-xs"
          >
            {exporting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
            {exporting ? `${exportPct}%` : "Export MP4"}
          </button>
        </div>
      </header>

      {/* Main 3-Column Workspace */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
        {/* LEFT PANEL: Story, Auto-Detected Characters, Scene List */}
        <aside className="w-full lg:w-72 border-b lg:border-b-0 lg:border-r border-[#232952] bg-[#0c1026] p-3.5 overflow-y-auto shrink-0 space-y-4">
          <div className="space-y-1.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Project Summary</div>
            <p className="text-xs text-slate-300 leading-relaxed">{project.script?.summary || project.description}</p>
            <div className="flex flex-wrap gap-1.5 pt-1 text-[10px]">
              <span className="px-2 py-0.5 rounded bg-[#161c40] text-violet-200">{aspect}</span>
              <span className="px-2 py-0.5 rounded bg-[#161c40] text-cyan-200">{(project.visualDirection?.directionKey || project.visualStyle).replace(/_/g, " ")}</span>
              <span className="px-2 py-0.5 rounded bg-[#161c40] text-amber-200">{project.language.replace("_", " + ")}</span>
            </div>

            {(() => {
              const hasTe = scenes.some((s) => /[\u0C00-\u0C7F]/.test(s.subtitleText || s.narration || s.dialogues?.[0]?.text || ""));
              const hasEnOnly = scenes.some((s) => {
                const t = (s.subtitleText || s.narration || s.dialogues?.[0]?.text || "").trim();
                return t.length > 0 && !/[\u0C00-\u0C7F]/.test(t) && /[a-zA-Z]{4,}/.test(t);
              });
              const isMixed = hasTe && hasEnOnly;
              return (
                <div className={`mt-2 rounded-xl border p-2 space-y-1.5 ${isMixed ? "border-amber-400/50 bg-amber-950/25" : "border-[#282f5c] bg-[#111530]"}`}>
                  <div className="text-[10px] font-semibold flex items-center justify-between gap-1 text-slate-200">
                    <span>{isMixed ? "⚠️ Mixed languages detected" : "Unify scene language"}</span>
                    {genBusy === "translate" && <Loader2 className="w-3 h-3 animate-spin text-amber-300" />}
                  </div>
                  {isMixed && (
                    <p className="text-[10px] text-amber-200/90 leading-snug">
                      Some scenes are Telugu and some are English. Tap below to make all scenes match:
                    </p>
                  )}
                  <div className="flex gap-1">
                    <button
                      type="button"
                      disabled={genBusy !== null}
                      onClick={() => void translateAllScenes("telugu")}
                      className="flex-1 text-[10px] font-semibold px-1.5 py-1 rounded-md bg-violet-600/30 hover:bg-violet-600/50 text-violet-100 border border-violet-400/30"
                    >
                      All తెలుగు
                    </button>
                    <button
                      type="button"
                      disabled={genBusy !== null}
                      onClick={() => void translateAllScenes("english")}
                      className="flex-1 text-[10px] font-semibold px-1.5 py-1 rounded-md bg-cyan-600/25 hover:bg-cyan-600/45 text-cyan-100 border border-cyan-400/30"
                    >
                      All English
                    </button>
                    <button
                      type="button"
                      disabled={genBusy !== null}
                      onClick={() => void translateAllScenes("english_telugu")}
                      className="flex-1 text-[10px] font-semibold px-1.5 py-1 rounded-md bg-emerald-600/25 hover:bg-emerald-600/45 text-emerald-100 border border-emerald-400/30"
                    >
                      Both
                    </button>
                  </div>
                </div>
              );
            })()}
          </div>

          <div className="space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Auto-Detected Characters ({characters.length})
            </div>
            <p className="text-[10px] text-slate-500">Extracted from your script — editing is optional.</p>
            <div className="space-y-1.5">
              {characters.map((ch) => (
                <div key={ch.id} className="rounded-xl border border-[#282f5c] bg-[#111530] p-2.5 space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-bold text-white truncate flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: ch.primaryColor || "#8b5cf6" }} />
                        {ch.name}
                      </div>
                      <div className="text-[10px] text-slate-400 truncate">{ch.species} • {ch.voiceType.replace(/_/g, " ")}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setEditingChar(ch)}
                      className="p-1.5 rounded-lg hover:bg-[#1e2550] text-slate-300"
                      title="Optional edit"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  {ch.referenceImageUrl && (
                    <a href={ch.referenceImageUrl} target="_blank" rel="noreferrer" className="block rounded-lg overflow-hidden border border-white/10">
                      <img src={ch.referenceImageUrl} alt={`${ch.name} turnaround sheet`} className="w-full h-16 object-cover" />
                    </a>
                  )}
                  {ch.archetype !== "narrator" && (
                    <button
                      type="button"
                      disabled={genBusy !== null}
                      onClick={() => void generateTurnaround(ch.id, ch.name)}
                      className="w-full flex items-center justify-center gap-1.5 text-[10px] font-semibold px-2 py-1 rounded-lg bg-violet-600/20 hover:bg-violet-600/35 border border-violet-400/30 text-violet-100"
                    >
                      {genBusy === `turn-${ch.id}` ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3 text-cyan-300" />}
                      {ch.referenceImageUrl ? "Refresh Turnaround Sheet" : "Generate Turnaround (₹0)"}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Scenes ({scenes.length})</div>
            <div className="space-y-1">
              {scenes.map((sc, i) => (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => jumpToScene(i)}
                  className={`w-full text-left px-2.5 py-2 rounded-xl border text-xs transition flex items-center justify-between gap-2 ${
                    i === selectedIdx
                      ? "bg-violet-600/30 border-violet-400 text-white"
                      : "bg-[#111530] border-[#252b54] text-slate-300 hover:border-violet-500/40"
                  }`}
                >
                  <span className="truncate">{i + 1}. {sc.title}</span>
                  <div className="flex items-center gap-1 shrink-0">
                    {sc.approved && <Check className="w-3 h-3 text-emerald-400" />}
                    <span className="text-[10px] font-mono text-slate-400">{sc.durationSec}s</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* CENTER PANEL: Live Animated Preview & Playback */}
        <section className="flex-1 min-w-0 flex flex-col justify-between p-3 sm:p-4 gap-3 overflow-hidden">
          <div className="flex-1 flex flex-col items-center justify-center gap-3 min-h-[260px] relative">
            <div className="relative rounded-2xl overflow-hidden border border-[#2f376c] bg-[#050814] shadow-2xl">
              {(project.animationMode === "3d_cinematic" || project.animationMode === "realistic_explainer") &&
              activeScene &&
              !activeScene.videoUrl &&
              !activeScene.lipsyncVideoUrl &&
              !activeScene.imageUrl ? (
                <div
                  className="p-5 sm:p-6 flex flex-col justify-between gap-4 max-h-[54vh] overflow-y-auto"
                  style={{
                    width: aspect === "9:16" ? "min(340px, 82vw)" : aspect === "1:1" ? "min(420px, 88vw)" : "min(640px, 92vw)",
                    background: `linear-gradient(145deg, ${project.visualDirection?.colorPalette?.[0] || "#0b132b"} 0%, #090d24 65%, ${project.visualDirection?.colorPalette?.[1] || "#1e1b4b"} 100%)`,
                  }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/10 text-cyan-200 border border-white/15">
                      {project.visualDirection?.animationMode || "3D"} Shot Plan • {activeScene.shotType || "cinematic shot"}
                    </span>
                    <div className="flex items-center gap-1">
                      {(project.visualDirection?.colorPalette || []).slice(0, 5).map((hex) => (
                        <span key={hex} className="w-3.5 h-3.5 rounded-full border border-white/30" style={{ background: hex }} title={hex} />
                      ))}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-base sm:text-lg font-extrabold text-white">{activeScene.title}</h3>
                    <p className="text-xs text-slate-200 leading-relaxed">{activeScene.action || activeScene.description}</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] pt-1">
                      <div className="rounded-lg bg-black/35 border border-white/10 p-2">
                        <span className="text-slate-400 block">Camera Direction</span>
                        <span className="text-white">{activeScene.cameraDirection}</span>
                      </div>
                      <div className="rounded-lg bg-black/35 border border-white/10 p-2">
                        <span className="text-slate-400 block">Lighting</span>
                        <span className="text-white">{activeScene.lighting || project.visualDirection?.lighting}</span>
                      </div>
                    </div>
                    <div className="rounded-lg bg-black/35 border border-white/10 p-2 text-[11px]">
                      <span className="text-slate-400 block">Environment</span>
                      <span className="text-slate-100">{activeScene.background}</span>
                    </div>
                    {activeScene.continuityNotes && (
                      <div className="text-[10px] text-emerald-200/90 bg-emerald-950/40 border border-emerald-500/25 rounded-lg px-2.5 py-1.5">
                        Continuity: {activeScene.continuityNotes}
                      </div>
                    )}
                    <div className="text-[10px] text-emerald-200/90 bg-emerald-950/35 border border-emerald-500/25 rounded-lg px-2.5 py-1.5">
                      Free ₹0 mode active: generates AI-illustrated frames (Pollinations.ai; small watermark, or Cloudflare FLUX for no watermark) + English/Telugu MP3 voices (Edge TTS). True skeletal 3D motion clips still require VIDEO_API_KEY / COMFYUI_BASE_URL — without them, Export MP4 renders smooth camera-motion video with voice &amp; subtitles.
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={genBusy !== null}
                      onClick={() => void generateAllFreeAssets()}
                      className="studio-btn-primary py-1.5 px-3 text-xs"
                    >
                      {genBusy === "all" ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
                      Auto-Generate All Frames &amp; Voices (₹0)
                    </button>
                    <button
                      type="button"
                      disabled={genBusy !== null}
                      onClick={() => void generateSceneAsset("image")}
                      className="studio-btn-secondary py-1.5 px-3 text-xs"
                    >
                      {genBusy === "image" ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
                      Generate Frame (Free)
                    </button>
                    {(gpuWorker?.isOwner || gpuWorker?.configured) ? (
                      <button
                        type="button"
                        disabled={genBusy !== null}
                        onClick={() => void generateSceneAsset("video")}
                        className="studio-btn-secondary py-1.5 px-3 text-xs"
                      >
                        {genBusy === "video" ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : (
                          <span
                            className={`inline-block w-2 h-2 rounded-full ${gpuWorker?.reachable ? "bg-emerald-400" : "bg-amber-400"}`}
                          />
                        )}
                        Generate 3D Video (Free GPU)
                      </button>
                    ) : (
                      <span className="text-[10px] text-slate-400 self-center px-1">
                        Free 3D GPU offline — use Clip/Img to upload MP4
                      </span>
                    )}
                    {gpuWorker?.isOwner && (
                      <button
                        type="button"
                        onClick={() => setShowGpuModal(true)}
                        className="studio-btn-secondary py-1.5 px-3 text-xs border-emerald-500/40 text-emerald-200"
                      >
                        {gpuWorker.reachable ? "GPU Online ✓" : "Connect Free GPU"}
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={genBusy !== null}
                      onClick={() => void requestLipSyncApi()}
                      className="studio-btn-secondary py-1.5 px-3 text-xs"
                    >
                      {genBusy === "lipsync" ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Mic className="w-3.5 h-3.5 text-cyan-300" />}
                      Lip-Sync Clip (API)
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(activeScene.animationPrompt || activeScene.imagePrompt || "");
                          flash("Copied 3D shot prompt!");
                        } catch {
                          flash("Prompt ready");
                        }
                      }}
                      className="studio-btn-secondary py-1.5 px-3 text-xs"
                    >
                      <Copy className="w-3.5 h-3.5" /> Copy Prompt
                    </button>
                  </div>
                </div>
              ) : (project.animationMode === "3d_cinematic" || project.animationMode === "realistic_explainer") &&
                activeScene &&
                (activeScene.lipsyncVideoUrl || activeScene.videoUrl || activeScene.imageUrl) ? (
                <div
                  className="relative overflow-hidden bg-black flex items-center justify-center"
                  style={{
                    aspectRatio: aspect === "9:16" ? "9 / 16" : aspect === "1:1" ? "1 / 1" : "16 / 9",
                    maxHeight: "54vh",
                    width: aspect === "9:16" ? "min(340px, 82vw)" : aspect === "1:1" ? "min(420px, 88vw)" : "min(680px, 92vw)",
                  }}
                >
                  {activeScene.lipsyncVideoUrl || activeScene.videoUrl ? (
                    <video
                      key={activeScene.lipsyncVideoUrl || activeScene.videoUrl}
                      src={activeScene.lipsyncVideoUrl || activeScene.videoUrl}
                      controls
                      autoPlay={isPlaying}
                      loop
                      playsInline
                      style={{ filter: getGradeCssFilter(activeScene.grade) }}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <img
                      src={activeScene.imageUrl}
                      alt={activeScene.title}
                      onClick={togglePlay}
                      style={{ filter: getGradeCssFilter(activeScene.grade) }}
                      className={`w-full h-full object-cover cursor-pointer ${getCameraClass(activeScene.cameraDirection)}`}
                    />
                  )}
                  <AtmosphereOverlay fx={activeScene.fx} />
                  {(isPlaying || lipLevelUi > 0.04) && (
                    <div className="pointer-events-none absolute top-3 left-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/65 backdrop-blur-sm border border-cyan-400/35 text-[10px] font-bold text-cyan-200">
                      <span className="flex items-end gap-[2px] h-3">
                        {[0.6, 1.0, 0.75, 0.9, 0.5].map((mult, idx) => (
                          <span
                            key={idx}
                            className="w-[3px] rounded-full bg-cyan-300 transition-all duration-75"
                            style={{ height: `${Math.max(3, Math.round(lipLevelUi * 12 * mult))}px` }}
                          />
                        ))}
                      </span>
                      {activeScene.dialogues?.[0]?.audioUrl ? "Voice Active" : "Speaking"}
                    </div>
                  )}
                  {captionStyle !== "none" && (activeScene.subtitleText || activeScene.narration) && (
                    <div className="pointer-events-none absolute inset-x-3 bottom-4 text-center">
                      <span
                        className="inline-block px-3 py-1 rounded-lg bg-black/55 text-white font-extrabold text-sm sm:text-base leading-snug"
                        style={{ textShadow: "0 2px 6px rgba(0,0,0,0.95)" }}
                      >
                        {activeScene.subtitleText || activeScene.narration}
                      </span>
                    </div>
                  )}
                </div>
              ) : (
                <canvas
                  ref={canvasRef}
                  width={dims.w}
                  height={dims.h}
                  onClick={togglePlay}
                  className="block max-w-full max-h-[54vh] cursor-pointer"
                  style={{ aspectRatio: aspect === "9:16" ? "9 / 16" : aspect === "1:1" ? "1 / 1" : "16 / 9" }}
                />
              )}
              {exporting && (
                <div className="absolute inset-0 bg-black/70 backdrop-blur-sm flex flex-col items-center justify-center gap-2 text-white p-4">
                  <Loader2 className="w-7 h-7 animate-spin text-fuchsia-400" />
                  <div className="text-xs font-semibold text-center">{exportMsg} ({exportPct}%)</div>
                  <div className="w-48 h-2 rounded-full bg-white/15 overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-violet-500 to-cyan-400 transition-all" style={{ width: `${exportPct}%` }} />
                  </div>
                </div>
              )}
            </div>

            {exportUrl && (
              <a
                href={exportUrl}
                download
                className="text-xs font-semibold text-emerald-300 bg-emerald-950/50 border border-emerald-500/40 px-3 py-1.5 rounded-full hover:underline"
              >
                Download Latest MP4 Ready ✓
              </a>
            )}

            {/* Playback Bar */}
            <div className="w-full max-w-xl flex items-center gap-3 studio-card px-4 py-2 rounded-full">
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
              <button type="button" onClick={() => { setVoiceOn((v) => !v); if (voiceOn) stopSpeech(); }} className="text-slate-300 hover:text-white" title="Toggle voice preview">
                {voiceOn ? <Volume2 className="w-4 h-4 text-cyan-300" /> : <VolumeX className="w-4 h-4 text-slate-500" />}
              </button>
            </div>
          </div>

          {/* BOTTOM PANEL: Visual Scene Timeline */}
          <div className="studio-card rounded-2xl p-2.5 space-y-2 shrink-0">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs px-1">
              <div className="flex items-center gap-2 font-semibold text-white">
                <Layers className="w-3.5 h-3.5 text-violet-300" />
                Timeline ({scenes.length} scenes • {fmt(totalSec)})
              </div>
              <div className="flex items-center gap-1">
                {activeScene && (
                  <>
                    <button type="button" onClick={() => void sceneAction("reorder", activeScene.id, "left")} className="p-1.5 rounded-lg hover:bg-[#1e244d] text-slate-300" title="Move left"><ChevronLeft className="w-3.5 h-3.5" /></button>
                    <button type="button" onClick={() => void sceneAction("reorder", activeScene.id, "right")} className="p-1.5 rounded-lg hover:bg-[#1e244d] text-slate-300" title="Move right"><ChevronRight className="w-3.5 h-3.5" /></button>
                    <button type="button" onClick={() => void sceneAction("approve", activeScene.id)} className="p-1.5 rounded-lg hover:bg-emerald-950/40 text-emerald-300" title="Approve scene"><Check className="w-3.5 h-3.5" /></button>
                    <button type="button" onClick={() => void sceneAction("duplicate", activeScene.id)} className="p-1.5 rounded-lg hover:bg-[#1e244d] text-slate-300" title="Duplicate"><CopyPlus className="w-3.5 h-3.5" /></button>
                    <button type="button" onClick={() => { if (scenes.length > 1) void sceneAction("delete", activeScene.id); }} className="p-1.5 rounded-lg hover:bg-rose-950/40 text-rose-300" title="Delete"><Trash2 className="w-3.5 h-3.5" /></button>
                  </>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {scenes.map((sc, i) => (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => jumpToScene(i)}
                  className={`shrink-0 w-36 rounded-xl border-2 p-2 text-left transition ${
                    i === selectedIdx ? "border-violet-400 bg-violet-600/20" : "border-[#282f5c] bg-[#0f132c]"
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] text-slate-400">
                    <span>#{i + 1}</span>
                    <span>{sc.durationSec}s</span>
                  </div>
                  <div className="text-[11px] font-semibold text-white truncate mt-0.5">{sc.title}</div>
                  <div className="text-[10px] text-cyan-300 truncate">
                    {sc.diagramInstructions?.length ? `Diagram (${sc.diagramInstructions.length})` : sc.expression}
                  </div>
                </button>
              ))}
              <button
                type="button"
                onClick={() => void sceneAction("add")}
                className="shrink-0 w-24 h-[62px] rounded-xl border-2 border-dashed border-[#363e76] hover:border-violet-400 flex flex-col items-center justify-center text-[11px] text-slate-400 hover:text-white"
              >
                <Plus className="w-4 h-4" /> Add Scene
              </button>
            </div>
          </div>
        </section>

        {/* RIGHT PANEL: Scene Action, Expression, Dialogue, Voice & Optional Advanced Prompts */}
        {activeScene && (
          <aside className="w-full lg:w-80 border-t lg:border-t-0 lg:border-l border-[#232952] bg-[#0c1026] p-3.5 overflow-y-auto shrink-0 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-white flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-fuchsia-300" />
                Scene {selectedIdx + 1} Inspector
              </span>
              <label className="cursor-pointer text-[11px] text-cyan-300 hover:underline inline-flex items-center gap-1">
                <Upload className="w-3 h-3" /> Clip/Img
                <input type="file" accept="video/*,image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void uploadSceneClip(f); e.target.value = ""; }} />
              </label>
            </div>

            <label className="block space-y-1 text-slate-400">
              <span>Scene Action</span>
              <textarea rows={2} value={activeScene.action || activeScene.description} onChange={(e) => updateActive({ action: e.target.value, description: e.target.value })} className="studio-input text-xs" />
            </label>

            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1 text-slate-400">
                <span>Expression</span>
                <select value={activeScene.expression} onChange={(e) => updateActive({ expression: e.target.value })} className="studio-input text-xs py-1.5">
                  <option value="friendly">Friendly</option>
                  <option value="happy">Happy</option>
                  <option value="curious">Curious</option>
                  <option value="surprised">Surprised</option>
                  <option value="confused">Confused</option>
                  <option value="sad">Sad</option>
                  <option value="angry">Angry</option>
                </select>
              </label>
              <label className="space-y-1 text-slate-400">
                <span>Gesture</span>
                <select value={activeScene.gestures?.[0] || "explaining"} onChange={(e) => updateActive({ gestures: [e.target.value] })} className="studio-input text-xs py-1.5">
                  <option value="explaining">Explaining</option>
                  <option value="pointing">Pointing</option>
                  <option value="waving">Waving</option>
                  <option value="walking">Walking</option>
                  <option value="talking">Talking</option>
                </select>
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1 text-slate-400">
                <span>Camera</span>
                <select value={activeScene.cameraDirection} onChange={(e) => updateActive({ cameraDirection: e.target.value })} className="studio-input text-xs py-1.5">
                  <option value="static">Fixed / Static</option>
                  <option value="zoomIn">Slow Push In</option>
                  <option value="zoomOut">Pull Back</option>
                  <option value="panRight">Pan Right</option>
                  <option value="panLeft">Pan Left</option>
                </select>
              </label>
              <label className="space-y-1 text-slate-400">
                <span>Duration: {activeScene.durationSec}s</span>
                <input type="range" min={2.5} max={15} step={0.5} value={activeScene.durationSec} onChange={(e) => updateActive({ durationSec: Number(e.target.value) })} className="w-full accent-violet-500 mt-2" />
              </label>
            </div>

            <div className="space-y-2 rounded-lg border border-[#232952] bg-[#090d1f]/70 p-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-white">1-Click Look Presets</span>
                <span className="text-[10px] text-emerald-300">Live + MP4 (₹0)</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {CINEMATIC_PRESETS.map((preset) => {
                  const isActive =
                    (activeScene.grade || "none") === preset.grade &&
                    (activeScene.fx || "none") === preset.fx &&
                    (activeScene.cameraDirection || "zoomIn") === preset.camera;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      title={preset.description}
                      onClick={() =>
                        updateActive({
                          grade: preset.grade,
                          fx: preset.fx,
                          cameraDirection: preset.camera,
                        })
                      }
                      className={`flex items-center gap-1.5 rounded-md border px-2 py-1.5 text-left text-[10px] font-medium transition ${
                        isActive
                          ? "border-cyan-400/70 bg-cyan-500/15 text-white"
                          : "border-[#252c55] bg-[#101533] text-slate-300 hover:border-violet-400/50 hover:text-white"
                      }`}
                    >
                      <span
                        className="h-3 w-3 shrink-0 rounded-full border border-white/25"
                        style={{ background: preset.swatch }}
                        aria-hidden="true"
                      />
                      <span className="truncate">{preset.label}</span>
                    </button>
                  );
                })}
              </div>
              <div className="grid grid-cols-2 gap-2 pt-0.5">
                <label className="space-y-1 text-slate-400">
                  <span>Color Grade</span>
                  <select
                    value={activeScene.grade || "none"}
                    onChange={(e) => updateActive({ grade: e.target.value })}
                    className="studio-input text-xs py-1.5"
                  >
                    {GRADE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1 text-slate-400">
                  <span>Atmosphere FX</span>
                  <select
                    value={activeScene.fx || "none"}
                    onChange={(e) => updateActive({ fx: e.target.value })}
                    className="studio-input text-xs py-1.5"
                  >
                    {FX_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>

            <label className="block space-y-1 text-slate-400">
              <span>Dialogue / Narration Subtitle</span>
              <textarea
                rows={3}
                value={activeScene.subtitleText || activeScene.dialogues.map((d) => d.text).join(" ")}
                onChange={(e) => {
                  const val = e.target.value;
                  const nextDlgs = activeScene.dialogues.length
                    ? [{ ...activeScene.dialogues[0], text: val }, ...activeScene.dialogues.slice(1)]
                    : [{ id: `dlg-${Date.now()}`, speaker: "NARRATOR", text: val }];
                  updateActive({ subtitleText: val, narration: val, dialogues: nextDlgs });
                }}
                className="studio-input text-xs"
              />
            </label>

            <label className="block space-y-1 text-slate-400">
              <span>Background</span>
              <input value={activeScene.background} onChange={(e) => updateActive({ background: e.target.value })} className="studio-input text-xs" />
            </label>

            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() =>
                  speak(
                    activeScene.subtitleText || activeScene.dialogues.map((d) => d.text).join(" "),
                    activeScene.dialogues?.[0]?.audioUrl
                  )
                }
                className="studio-btn-secondary flex-1 text-xs py-1.5"
              >
                <Mic className="w-3.5 h-3.5" /> Preview
              </button>
              <button
                type="button"
                disabled={genBusy !== null}
                onClick={() => void generateSceneVoice()}
                className="studio-btn-primary flex-1 text-xs py-1.5"
              >
                {genBusy === "voice" ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Mic className="w-3.5 h-3.5" />}
                Save MP3 (₹0)
              </button>
            </div>
            {(project.animationMode === "3d_cinematic" || project.animationMode === "realistic_explainer") && (
              <button
                type="button"
                disabled={genBusy !== null}
                onClick={() => void requestLipSyncApi()}
                className="studio-btn-secondary w-full text-xs py-1.5 justify-center"
              >
                {genBusy === "lipsync" ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5 text-cyan-300" />}
                Lip-Sync Clip (API)
              </button>
            )}
            {activeScene.dialogues?.[0]?.audioUrl && (
              <audio controls src={activeScene.dialogues[0].audioUrl} className="w-full h-8" />
            )}

            {activeScene.diagramInstructions && activeScene.diagramInstructions.length > 0 && (
              <div className="rounded-xl border border-cyan-500/30 bg-cyan-950/20 p-2.5 space-y-1">
                <div className="text-[11px] font-semibold text-cyan-200">Active 2D Diagrams</div>
                <div className="flex flex-wrap gap-1">
                  {activeScene.diagramInstructions.map((d) => (
                    <span key={d.id} className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-100">{d.label}</span>
                  ))}
                </div>
              </div>
            )}

            {/* Hidden-by-default Advanced Prompt Editor */}
            <div className="pt-2 border-t border-[#252b54]">
              <button
                type="button"
                onClick={() => setShowPrompts((v) => !v)}
                className="w-full flex items-center justify-between text-xs font-semibold text-slate-300 hover:text-white py-1"
              >
                <span>Advanced Prompt Editor</span>
                {showPrompts ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>
              {showPrompts && (
                <div className="space-y-2 pt-2">
                  <label className="block space-y-1 text-slate-400">
                    <span>Image Prompt</span>
                    <textarea rows={3} value={activeScene.imagePrompt || ""} onChange={(e) => updateActive({ imagePrompt: e.target.value })} className="studio-input text-[11px]" />
                  </label>
                  <label className="block space-y-1 text-slate-400">
                    <span>Animation Prompt</span>
                    <textarea rows={3} value={activeScene.animationPrompt || ""} onChange={(e) => updateActive({ animationPrompt: e.target.value })} className="studio-input text-[11px]" />
                  </label>
                  <label className="block space-y-1 text-slate-400">
                    <span>Negative Prompt</span>
                    <textarea rows={2} value={activeScene.negativePrompt || ""} onChange={(e) => updateActive({ negativePrompt: e.target.value })} className="studio-input text-[11px]" />
                  </label>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(activeScene.animationPrompt || activeScene.imagePrompt || "");
                        flash("Copied animation prompt!");
                      } catch {
                        flash("Prompt ready");
                      }
                    }}
                    className="studio-btn-secondary w-full text-[11px] py-1.5"
                  >
                    <Copy className="w-3 h-3" /> Copy Animation Prompt
                  </button>
                </div>
              )}
            </div>
          </aside>
        )}
      </div>

      {/* Optional In-Project Character Edit Modal */}
      {editingChar && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="studio-card rounded-2xl p-5 max-w-md w-full space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-white text-sm">Edit Character (Optional)</h3>
              <button type="button" onClick={() => setEditingChar(null)}><X className="w-4 h-4 text-slate-400" /></button>
            </div>
            <label className="block space-y-1 text-slate-400">
              <span>Name</span>
              <input value={editingChar.name} onChange={(e) => setEditingChar({ ...editingChar, name: e.target.value })} className="studio-input text-xs" />
            </label>
            <label className="block space-y-1 text-slate-400">
              <span>Appearance</span>
              <textarea rows={2} value={editingChar.appearance} onChange={(e) => setEditingChar({ ...editingChar, appearance: e.target.value })} className="studio-input text-xs" />
            </label>
            <label className="block space-y-1 text-slate-400">
              <span>Voice Type</span>
              <select value={editingChar.voiceType} onChange={(e) => setEditingChar({ ...editingChar, voiceType: e.target.value as VoiceType })} className="studio-input text-xs">
                <option value="cute_child">Cute Child / Youthful</option>
                <option value="funny_energetic">Funny Energetic</option>
                <option value="friendly_narrator">Friendly Narrator</option>
                <option value="soft_gentle">Soft Gentle</option>
                <option value="deep_funny">Deep Warm Character</option>
              </select>
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditingChar(null)} className="studio-btn-secondary py-1.5 px-3">Cancel</button>
              <button
                type="button"
                onClick={() => {
                  const nextChars = characters.map((c) => (c.id === editingChar.id ? editingChar : c));
                  setProject({ ...project, projectCharacters: nextChars });
                  setEditingChar(null);
                  void saveAll(project.scenes, nextChars);
                }}
                className="studio-btn-primary py-1.5 px-4"
              >
                Save Character
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Honest Pipeline Status Modal */}
      {showStages && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="studio-card rounded-2xl p-5 max-w-2xl w-full max-h-[82vh] overflow-y-auto space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-white text-sm">Real Backend Pipeline Status</h3>
              <button type="button" onClick={() => setShowStages(false)}><X className="w-4 h-4 text-slate-400" /></button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              {(project.pipelineStages || []).map((st) => (
                <div key={st.key} className="rounded-xl border border-[#282f5c] bg-[#0b0f26] p-2.5 space-y-0.5">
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
                  <p className="text-[11px] text-slate-400">{st.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Production Plan & QC Modal */}
      {showPlan && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="studio-card rounded-2xl p-5 max-w-3xl w-full max-h-[85vh] overflow-y-auto space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-white text-sm">
                Production Plan &amp; Quality Control ({project.productionPlanSource === "llm" ? "AI LLM Plan" : "Dynamic Local Plan"})
              </h3>
              <button type="button" onClick={() => setShowPlan(false)}><X className="w-4 h-4 text-slate-400" /></button>
            </div>

            {project.visualDirection && (
              <div className="rounded-xl border border-violet-500/30 bg-[#0b0f26] p-3.5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-violet-200 uppercase tracking-wider text-[10px]">
                    Visual Direction • {project.visualDirection.animationMode} • {project.visualDirection.domain.replace(/_/g, " ")}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {project.visualDirection.colorPalette.map((hex) => (
                      <span key={hex} className="w-4 h-4 rounded-full border border-white/25" style={{ background: hex }} title={hex} />
                    ))}
                  </div>
                </div>
                <p className="text-slate-200 leading-relaxed">{project.visualDirection.style}</p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 text-[11px]">
                  <div><span className="text-slate-400 block">Lighting</span><span className="text-white">{project.visualDirection.lighting}</span></div>
                  <div><span className="text-slate-400 block">Materials</span><span className="text-white">{project.visualDirection.materialDirection}</span></div>
                  <div><span className="text-slate-400 block">Atmosphere</span><span className="text-white">{project.visualDirection.atmosphere}</span></div>
                </div>
              </div>
            )}

            {project.environments && project.environments.length > 0 && (
              <div className="space-y-2">
                <div className="font-bold text-slate-300 uppercase tracking-wider text-[10px]">Custom Environments ({project.environments.length})</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {project.environments.map((env) => (
                    <div key={env.id} className="rounded-xl border border-[#282f5c] bg-[#0b0f26] p-3 space-y-1">
                      <div className="font-bold text-cyan-200">{env.name}</div>
                      <p className="text-[11px] text-slate-300">{env.description}</p>
                      <div className="text-[10px] text-slate-400">{env.timeOfDay} • {env.weather}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-2">
              <div className="font-bold text-slate-300 uppercase tracking-wider text-[10px]">
                Project-Scoped Characters ({characters.length}) {project.useExistingCharacters ? "• Reused by request" : "• Unique to this project"}
              </div>
              {characters.length === 0 ? (
                <div className="rounded-xl border border-[#282f5c] bg-[#0b0f26] p-3 text-slate-400">
                  No on-screen characters designed — pure visual/scientific storytelling.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {characters.map((ch) => (
                    <div key={ch.id} className="rounded-xl border border-[#282f5c] bg-[#0b0f26] p-3 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-white flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 rounded-full" style={{ background: ch.primaryColor || "#8b5cf6" }} />
                          {ch.name}
                        </span>
                        <span className="text-[10px] font-mono text-slate-500">seed:{ch.seed ?? "auto"}</span>
                      </div>
                      <div className="text-[10px] text-violet-300">{ch.species} {ch.ageHint ? `• ${ch.ageHint}` : ""}</div>
                      <p className="text-[11px] text-slate-300">{ch.appearance}</p>
                      {ch.distinguishingFeatures && (
                        <div className="text-[10px] text-amber-200/90">Distinctive: {ch.distinguishingFeatures}</div>
                      )}
                      {ch.movementDirection && (
                        <div className="text-[10px] text-slate-400">Movement: {ch.movementDirection}</div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {project.qcReport && (
              <div className="space-y-2">
                <div className="font-bold text-slate-300 uppercase tracking-wider text-[10px]">
                  Quality Control Report • Overall: {project.qcReport.overall.toUpperCase()}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {project.qcReport.checks.map((ck) => (
                    <div key={ck.key} className="rounded-xl border border-[#282f5c] bg-[#0b0f26] p-2.5 space-y-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-white">{ck.label}</span>
                        <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-semibold ${ck.status === "pass" ? "bg-emerald-500/20 text-emerald-300" : ck.status === "fail" ? "bg-rose-500/20 text-rose-300" : "bg-amber-500/20 text-amber-200"}`}>
                          {ck.status}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400">{ck.detail}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {showGpuModal && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="studio-card rounded-2xl max-w-lg w-full p-5 space-y-3 border border-emerald-500/40">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-bold text-white text-base">⚡ Connect Free 3D Video GPU (Colab)</h3>
                <p className="text-xs text-slate-300 mt-1">
                  Paste the blue <code className="text-emerald-300">trycloudflare.com</code> link from Step 5 of Colab. Then click{" "}
                  <strong>Generate 3D Video (Free GPU)</strong> right here in Studio!
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowGpuModal(false)}
                className="text-slate-400 hover:text-white text-xs px-2 py-1"
              >
                Close
              </button>
            </div>
            <input
              type="url"
              value={gpuUrlInput}
              onChange={(e) => setGpuUrlInput(e.target.value)}
              placeholder="https://something-random.trycloudflare.com"
              className="studio-input text-xs font-mono"
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={gpuBusy || !gpuUrlInput.trim()}
                onClick={() => void connectFreeGpu()}
                className="studio-btn-primary text-xs py-2 px-4"
              >
                {gpuBusy ? "Checking..." : "Test & Connect"}
              </button>
              <a
                href={gpuWorker?.colabNotebookUrl || "https://colab.research.google.com/github/wukkalamtaruntej-dev/pixel-paradise-ai-studio/blob/main/notebooks/pixel_paradise_free_3d_colab.ipynb"}
                target="_blank"
                rel="noreferrer"
                className="studio-btn-secondary text-xs py-2 px-3"
              >
                Open Colab Notebook ↗
              </a>
              {gpuWorker?.configured && (
                <button
                  type="button"
                  disabled={gpuBusy}
                  onClick={() => void disconnectFreeGpu()}
                  className="studio-btn-secondary text-xs py-2 px-3"
                >
                  Disconnect
                </button>
              )}
            </div>
            {gpuMsg && <p className="text-xs text-slate-200">{gpuMsg}</p>}
          </div>
        </div>
      )}

      {activeJobs.length > 0 && (
        <div className="fixed bottom-16 right-5 z-40 max-w-sm w-[calc(100vw-2.5rem)] studio-card rounded-2xl border border-cyan-500/40 bg-[#0d1330]/95 p-3 shadow-2xl space-y-2">
          {activeJobs.map((j) => {
            const elapsedSec = Math.max(0, Math.floor((nowTs - new Date(j.createdAt).getTime()) / 1000));
            const label = j.kind === "lipsync" ? "Lip-sync" : j.provider === "comfyui-colab-wan22" ? "Free GPU 3D video" : "3D video";
            return (
              <div key={j.id} className="flex items-center justify-between gap-3 text-xs">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 font-semibold text-white">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-cyan-300 shrink-0" />
                    <span className="truncate">{label} ({j.status})</span>
                  </div>
                  <div className="text-[10px] text-slate-300 font-mono">
                    Elapsed {fmt(elapsedSec)} • Safe to refresh tab
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void cancelMediaJob(j.id)}
                  className="text-[10px] font-semibold px-2 py-1 rounded-md border border-rose-400/40 text-rose-200 hover:bg-rose-500/20 shrink-0"
                >
                  Cancel
                </button>
              </div>
            );
          })}
        </div>
      )}

      {toast && (
        <div
          role={toast.kind === "error" ? "alert" : "status"}
          className={`fixed bottom-5 right-5 z-50 max-w-md rounded-2xl border px-4 py-2.5 text-xs font-semibold shadow-2xl flex items-start gap-2.5 ${
            toast.kind === "error"
              ? "bg-rose-950/95 border-rose-400/60 text-rose-100"
              : toast.kind === "success"
                ? "bg-emerald-950/95 border-emerald-400/60 text-emerald-100"
                : "bg-[#121636]/95 border-violet-400/50 text-white"
          }`}
        >
          <span className="leading-relaxed">{toast.text}</span>
          <button
            type="button"
            aria-label="Dismiss message"
            onClick={() => setToast(null)}
            className="text-current/70 hover:text-current text-sm leading-none px-1 shrink-0"
          >
            ×
          </button>
        </div>
      )}
    </div>
  );
}
