"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  Clock,
  Film,
  Plus,
  Sparkles,
  Trash2,
  Users,
  Video,
  X,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { StatusBadge } from "@/components/StatusBadge";
import type { AspectRatio, LanguageCode, Project, VisualStyle } from "@/types/studio";

export default function DashboardPage() {
  const router = useRouter();
  const [projects, setProjects] = useState<Project[]>([]);
  const [charCount, setCharCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [openModal, setOpenModal] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [language, setLanguage] = useState<LanguageCode>("english");
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>("16:9");
  const [visualStyle, setVisualStyle] = useState<VisualStyle>("photorealistic");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    try {
      const [pRes, cRes] = await Promise.all([
        fetch("/api/projects"),
        fetch("/api/characters"),
      ]);
      const pData = await pRes.json();
      const cData = await cRes.json();
      setProjects(pData.projects || []);
      setCharCount((cData.characters || []).length);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (title.trim().length < 2) {
      setError("Enter a project title (at least 2 characters).");
      return;
    }
    setCreating(true);
    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, description, language, aspectRatio, visualStyle }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not create project.");
      setOpenModal(false);
      router.push(`/projects/${data.project.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create project.");
    } finally {
      setCreating(false);
    }
  }

  async function handleDelete(id: string, name: string) {
    if (!confirm(`Delete project "${name}"?`)) return;
    await fetch(`/api/projects/${id}`, { method: "DELETE" });
    setProjects((prev) => prev.filter((p) => p.id !== id));
  }

  const totalScenes = projects.reduce((sum, p) => sum + p.scenes.length, 0);

  return (
    <AppShell>
      <div className="space-y-8">
        {/* Hero Banner */}
        <section className="relative overflow-hidden rounded-3xl border border-violet-500/30 p-6 sm:p-8 bg-gradient-to-br from-[#161a40] via-[#121536] to-[#0b132b]">
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2.5 max-w-2xl">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-fuchsia-300">
                <Sparkles className="w-3.5 h-3.5" />
                Create Stories. Bring Characters to Life.
              </div>
              <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white">
                Pixel Paradise AI Studio
              </h1>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                Turn any English or Telugu script into photorealistic 35mm videos or 3D cartoon episodes with Character Bible consistency, AI voiceover, lip-sync adapters, licensed audio mixing, and real FFmpeg MP4 export.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpenModal(true)}
              className="studio-btn-primary px-6 py-3.5 text-sm sm:text-base shrink-0"
            >
              <Plus className="w-5 h-5" />
              Create New Video
            </button>
          </div>
          <div
            className="pointer-events-none absolute -right-16 -top-16 w-72 h-72 rounded-full opacity-25 blur-3xl"
            style={{ background: "radial-gradient(circle, #ec4899, transparent 70%)" }}
          />
        </section>

        {/* Quick Stats */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: "Total Projects", value: projects.length, icon: Film, color: "text-violet-300" },
            { label: "Total Scenes", value: totalScenes, icon: Video, color: "text-cyan-300" },
            { label: "Saved Characters", value: charCount, icon: Users, color: "text-pink-300" },
            { label: "Active Mode", value: "₹0 Local", icon: Clock, color: "text-amber-300" },
          ].map((stat) => (
            <div key={stat.label} className="studio-card rounded-2xl p-4 sm:p-5 flex items-center justify-between hover:-translate-y-1 group cursor-default">
              <div>
                <div className="text-xs text-slate-400">{stat.label}</div>
                <div className="text-2xl font-bold text-white mt-1 tabular-nums">{stat.value}</div>
              </div>
              <stat.icon className={`w-6 h-6 ${stat.color} opacity-85 transition-transform duration-300 group-hover:scale-125 group-hover:rotate-6`} />
            </div>
          ))}
        </section>

        {/* Projects List */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-white">My Projects</h2>
            <Link href="/templates" className="text-xs font-semibold text-violet-300 hover:text-violet-200 flex items-center gap-1">
              Browse templates <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {[1, 2, 3].map((i) => (
                <div key={i} className="studio-card rounded-2xl h-64 animate-pulse" />
              ))}
            </div>
          ) : projects.length === 0 ? (
            <div className="studio-card rounded-2xl p-10 text-center space-y-3">
              <Film className="w-10 h-10 text-slate-500 mx-auto" />
              <div className="text-white font-semibold">No projects yet</div>
              <p className="text-sm text-slate-400">
                Click Create New Video to start writing your first realistic or cartoon episode.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {projects.map((p) => {
                const thumb = p.scenes[0]?.imageUrl || "/demo/coral-pier.jpg";
                const dur = p.scenes.reduce((s, sc) => s + Number(sc.durationSec || 0), 0);
                return (
                  <article
                    key={p.id}
                    className="studio-card rounded-2xl overflow-hidden flex flex-col group hover:border-violet-400/50 hover:-translate-y-1.5 transition-all duration-300"
                  >
                    <Link href={`/projects/${p.id}`} className="relative aspect-[16/9] bg-[#0a0d24] overflow-hidden block">
                      <img
                        src={thumb}
                        alt={p.title}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <div className="absolute top-2.5 left-2.5 flex gap-1.5">
                        <StatusBadge
                          variant={p.status === "exported" ? "ok" : "info"}
                          label={p.visualStyle.replace("_", " ")}
                        />
                      </div>
                      <span className="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded bg-black/70 text-xs font-mono text-white">
                        {p.aspectRatio} · {dur.toFixed(0)}s
                      </span>
                    </Link>

                    <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                      <div>
                        <Link href={`/projects/${p.id}`} className="font-bold text-white group-hover:text-violet-300 transition-colors line-clamp-1">
                          {p.title}
                        </Link>
                        <p className="text-xs text-slate-400 mt-1 line-clamp-2">
                          {p.description || `${p.scenes.length} scene(s) · ${p.language.replace("_", " + ")}`}
                        </p>
                      </div>

                      <div className="flex items-center justify-between pt-3 border-t border-[#232952]">
                        <Link
                          href={`/projects/${p.id}`}
                          className="text-xs font-semibold text-violet-300 hover:text-white inline-flex items-center gap-1"
                        >
                          Open Studio <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleDelete(p.id, p.title)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-950/30 transition"
                          title="Delete project"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Create New Video Modal */}
      {openModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <form
            onSubmit={handleCreate}
            className="studio-card w-full max-w-lg rounded-2xl p-6 space-y-4 shadow-2xl animate-fade-in"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#252b54]">
              <h3 className="text-lg font-bold text-white">Create New Video</h3>
              <button
                type="button"
                onClick={() => setOpenModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="rounded-lg border border-rose-500/40 bg-rose-950/35 px-3 py-2 text-xs text-rose-200">
                {error}
              </div>
            )}

            <label className="block space-y-1">
              <span className="text-xs font-medium text-slate-300">Video Title</span>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Leo's First Jungle Adventure"
                className="studio-input"
                required
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-slate-300">Short Description</span>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={2}
                placeholder="Optional note about this episode..."
                className="studio-input"
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="space-y-1">
                <span className="text-xs font-medium text-slate-300">Language</span>
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value as LanguageCode)}
                  className="studio-input"
                >
                  <option value="english">English</option>
                  <option value="telugu">Telugu</option>
                  <option value="english_telugu">English + Telugu</option>
                </select>
              </label>

              <label className="space-y-1">
                <span className="text-xs font-medium text-slate-300">Format</span>
                <select
                  value={aspectRatio}
                  onChange={(e) => setAspectRatio(e.target.value as AspectRatio)}
                  className="studio-input"
                >
                  <option value="16:9">16:9 YouTube</option>
                  <option value="9:16">9:16 Shorts</option>
                </select>
              </label>

              <label className="space-y-1">
                <span className="text-xs font-medium text-slate-300">Visual Style</span>
                <select
                  value={visualStyle}
                  onChange={(e) => setVisualStyle(e.target.value as VisualStyle)}
                  className="studio-input"
                >
                  <option value="photorealistic">Realistic 35mm</option>
                  <option value="3d_cartoon">3D Cartoon</option>
                  <option value="2d_storybook">2D Storybook</option>
                  <option value="anime_cinematic">Anime Film</option>
                </select>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#252b54]">
              <button
                type="button"
                onClick={() => setOpenModal(false)}
                className="studio-btn-secondary"
              >
                Cancel
              </button>
              <button type="submit" disabled={creating} className="studio-btn-primary">
                {creating ? "Creating..." : "Create & Open Studio"}
              </button>
            </div>
          </form>
        </div>
      )}
    </AppShell>
  );
}
