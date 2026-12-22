"use client";

import { useEffect, useState } from "react";
import { Music2, Trash2, Upload } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { StatusBadge } from "@/components/StatusBadge";
import type { AudioCategory, AudioTrack } from "@/types/studio";

const CATEGORIES: Array<{ value: AudioCategory; label: string }> = [
  { value: "jungle_ambience", label: "Jungle Ambience" },
  { value: "birds_chirping", label: "Birds Chirping" },
  { value: "footsteps", label: "Footsteps" },
  { value: "funny_sounds", label: "Funny Sounds" },
  { value: "magical_effects", label: "Magical Effects" },
  { value: "happy_music", label: "Happy Music" },
  { value: "sad_music", label: "Sad Music" },
  { value: "suspense_music", label: "Suspense Music" },
];

export default function LibraryPage() {
  const [tracks, setTracks] = useState<AudioTrack[]>([]);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<AudioCategory>("happy_music");
  const [source, setSource] = useState("");
  const [license, setLicense] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  async function load() {
    const res = await fetch("/api/library");
    const data = await res.json();
    setTracks(data.tracks || []);
  }
  useEffect(() => { void load(); }, []);

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!file) { setError("Select an MP3/WAV/OGG file first."); return; }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("title", title);
      fd.append("category", category);
      fd.append("source", source);
      fd.append("license", license);
      const res = await fetch("/api/library", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");
      setTitle(""); setSource(""); setLicense(""); setFile(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete(id: string) {
    await fetch(`/api/library?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    setTracks((prev) => prev.filter((t) => t.id !== id));
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white">Music &amp; Sound Effects Library</h1>
          <p className="text-sm text-slate-400 mt-1">
            Upload properly licensed tracks (e.g. Pixabay, YouTube Audio Library) and record the source &amp; licence for safe monetization.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form onSubmit={handleUpload} className="lg:col-span-5 studio-card rounded-2xl p-5 space-y-3">
            <h2 className="font-bold text-white flex items-center gap-2">
              <Upload className="w-4 h-4 text-violet-300" /> Add Licensed Audio Track
            </h2>
            {error && <div className="text-xs text-rose-200 bg-rose-950/35 border border-rose-500/35 rounded-lg p-2.5">{error}</div>}
            <label className="block space-y-1">
              <span className="text-xs text-slate-300">Track Title</span>
              <input value={title} onChange={(e) => setTitle(e.target.value)} className="studio-input" placeholder="Morning Jungle Birds" required />
            </label>
            <label className="block space-y-1">
              <span className="text-xs text-slate-300">Category</span>
              <select value={category} onChange={(e) => setCategory(e.target.value as AudioCategory)} className="studio-input">
                {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
            </label>
            <label className="block space-y-1">
              <span className="text-xs text-slate-300">Source URL / Creator</span>
              <input value={source} onChange={(e) => setSource(e.target.value)} className="studio-input" placeholder="Pixabay / YouTube Audio Library" required />
            </label>
            <label className="block space-y-1">
              <span className="text-xs text-slate-300">Licence Details</span>
              <input value={license} onChange={(e) => setLicense(e.target.value)} className="studio-input" placeholder="Free for commercial use, no attribution" required />
            </label>
            <label className="block space-y-1">
              <span className="text-xs text-slate-300">Audio File (MP3, WAV, OGG)</span>
              <input type="file" accept="audio/*" onChange={(e) => setFile(e.target.files?.[0] || null)} className="w-full text-xs text-slate-300 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-violet-600/30 file:text-violet-100" required />
            </label>
            <button type="submit" disabled={uploading} className="studio-btn-primary w-full">
              {uploading ? "Uploading..." : "Save to Library"}
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {tracks.length === 0 ? (
              <div className="studio-card rounded-2xl p-10 text-center space-y-2">
                <Music2 className="w-10 h-10 text-slate-500 mx-auto" />
                <div className="font-semibold text-white">No audio tracks added yet</div>
                <p className="text-xs text-slate-400">
                  No unlicensed audio is bundled. Upload your own tracks on the left to mix them into any scene during FFmpeg export.
                </p>
              </div>
            ) : (
              tracks.map((t) => (
                <div key={t.id} className="studio-card rounded-2xl p-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-semibold text-white text-sm">{t.title}</div>
                      <div className="text-xs text-slate-400 mt-0.5">
                        Source: {t.source} · Licence: {t.license}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge variant="info" label={t.category.replace("_", " ")} />
                      <button type="button" onClick={() => handleDelete(t.id)} className="p-1 text-slate-400 hover:text-rose-400">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <audio controls src={t.url} className="w-full h-9" />
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
