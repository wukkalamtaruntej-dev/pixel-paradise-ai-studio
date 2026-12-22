"use client";

import { useEffect, useState } from "react";
import { Plus, Sparkles, Trash2, Upload, UserCircle2, Edit3, Check, X } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { StatusBadge } from "@/components/StatusBadge";
import type { Character, VoiceType } from "@/types/studio";

const EMPTY_FORM = {
  name: "",
  characterType: "Animal",
  description: "",
  appearance: "",
  colorsClothes: "",
  personality: "",
  voiceType: "cute_child" as VoiceType,
  negativePrompt: "distorted face, extra limbs, inconsistent colors, blurry, watermark",
};

export default function CharactersPage() {
  const [characters, setCharacters] = useState<Character[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  async function load() {
    setLoading(true);
    const res = await fetch("/api/characters");
    const data = await res.json();
    setCharacters(data.characters || []);
    setLoading(false);
  }

  useEffect(() => { void load(); }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg("");
    try {
      const res = await fetch(
        editingId ? `/api/characters/${editingId}` : "/api/characters",
        {
          method: editingId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        }
      );
      if (res.ok) {
        setForm(EMPTY_FORM);
        setEditingId(null);
        setMsg(editingId ? "Character updated in Character Bible." : "Character saved to Character Bible.");
        await load();
      }
    } finally {
      setSaving(false);
    }
  }

  async function seedStarters() {
    const res = await fetch("/api/characters/seed", { method: "POST" });
    const data = await res.json();
    setCharacters(data.characters || []);
    setMsg(data.added > 0 ? `Added ${data.added} starter character(s).` : "Leo, Ellie & Blue Bird are already saved.");
  }

  async function handleDelete(id: string) {
    await fetch(`/api/characters/${id}`, { method: "DELETE" });
    setCharacters((prev) => prev.filter((c) => c.id !== id));
  }

  async function uploadReference(id: string, file: File) {
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch(`/api/characters/${id}/reference`, { method: "POST", body: fd });
    const data = await res.json();
    if (res.ok) {
      setCharacters((prev) => prev.map((c) => (c.id === id ? data.character : c)));
      setMsg("Reference image saved for consistency.");
    }
  }

  function startEdit(c: Character) {
    setEditingId(c.id);
    setForm({
      name: c.name,
      characterType: c.characterType,
      description: c.description,
      appearance: c.appearance,
      colorsClothes: c.colorsClothes,
      personality: c.personality,
      voiceType: c.voiceType,
      negativePrompt: c.negativePrompt,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white">Character Creator &amp; Bible</h1>
            <p className="text-sm text-slate-400 mt-1">
              Save consistent appearance, clothes, voice, negative prompt, and reference images so characters look identical in every scene.
            </p>
          </div>
          <button type="button" onClick={seedStarters} className="studio-btn-secondary shrink-0">
            <Sparkles className="w-4 h-4 text-amber-300" />
            Add Leo, Ellie &amp; Blue Bird
          </button>
        </div>

        {msg && (
          <div className="rounded-xl border border-emerald-500/35 bg-emerald-950/30 px-4 py-2.5 text-xs text-emerald-200 flex items-center justify-between">
            <span>{msg}</span>
            <button onClick={() => setMsg("")} className="text-emerald-300">Dismiss</button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Form */}
          <form onSubmit={handleSubmit} className="lg:col-span-5 studio-card rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-white flex items-center gap-2">
                <Plus className="w-4 h-4 text-violet-300" />
                {editingId ? "Edit Character" : "New Character"}
              </h2>
              {editingId && (
                <button
                  type="button"
                  onClick={() => { setEditingId(null); setForm(EMPTY_FORM); }}
                  className="text-xs text-slate-400 hover:text-white flex items-center gap-1"
                >
                  <X className="w-3.5 h-3.5" /> Cancel
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="text-xs text-slate-300">Name</span>
                <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="studio-input" placeholder="e.g. Leo" required />
              </label>
              <label className="space-y-1">
                <span className="text-xs text-slate-300">Type</span>
                <input value={form.characterType} onChange={(e) => setForm({ ...form, characterType: e.target.value })} className="studio-input" placeholder="Baby Lion, Human..." />
              </label>
            </div>

            <label className="block space-y-1">
              <span className="text-xs text-slate-300">Description</span>
              <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} className="studio-input" placeholder="Visual summary used across prompts..." />
            </label>

            <label className="block space-y-1">
              <span className="text-xs text-slate-300">Appearance &amp; Proportions</span>
              <input value={form.appearance} onChange={(e) => setForm({ ...form, appearance: e.target.value })} className="studio-input" placeholder="Big expressive eyes, rounded ears..." />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="text-xs text-slate-300">Colors &amp; Clothes</span>
                <input value={form.colorsClothes} onChange={(e) => setForm({ ...form, colorsClothes: e.target.value })} className="studio-input" placeholder="Golden fur, teal bandana" />
              </label>
              <label className="space-y-1">
                <span className="text-xs text-slate-300">Voice Type</span>
                <select value={form.voiceType} onChange={(e) => setForm({ ...form, voiceType: e.target.value as VoiceType })} className="studio-input">
                  <option value="cute_child">Cute Children&apos;s</option>
                  <option value="funny_energetic">Funny Energetic</option>
                  <option value="friendly_narrator">Friendly Narrator</option>
                  <option value="deep_funny">Deep Funny</option>
                  <option value="soft_gentle">Soft Gentle</option>
                </select>
              </label>
            </div>

            <label className="block space-y-1">
              <span className="text-xs text-slate-300">Personality</span>
              <input value={form.personality} onChange={(e) => setForm({ ...form, personality: e.target.value })} className="studio-input" placeholder="Brave, kind, curious..." />
            </label>

            <label className="block space-y-1">
              <span className="text-xs text-slate-300">Negative Prompt (avoid)</span>
              <textarea value={form.negativePrompt} onChange={(e) => setForm({ ...form, negativePrompt: e.target.value })} rows={2} className="studio-input text-xs font-mono" />
            </label>

            <button type="submit" disabled={saving} className="studio-btn-primary w-full">
              <Check className="w-4 h-4" />
              {saving ? "Saving..." : editingId ? "Save Changes" : "Save Character to Bible"}
            </button>
          </form>

          {/* Saved List */}
          <div className="lg:col-span-7 space-y-4">
            {loading ? (
              <div className="studio-card rounded-2xl h-48 animate-pulse" />
            ) : (
              characters.map((c) => (
                <div key={c.id} className="studio-card rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row gap-4">
                  <div className="w-24 h-24 rounded-xl bg-[#0a0d24] border border-[#2c3364] overflow-hidden shrink-0 flex items-center justify-center relative">
                    {c.referenceImageUrl ? (
                      <img src={c.referenceImageUrl} alt={c.name} className="w-full h-full object-cover" />
                    ) : (
                      <UserCircle2 className="w-10 h-10 text-violet-400/60" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold text-white">{c.name}</h3>
                        <StatusBadge variant="info" label={c.characterType} />
                        <span className="text-[11px] font-mono text-slate-500">{c.id}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <label className="studio-btn-secondary px-2.5 py-1 text-xs cursor-pointer">
                          <Upload className="w-3.5 h-3.5" /> Ref Image
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) void uploadReference(c.id, f);
                              e.target.value = "";
                            }}
                          />
                        </label>
                        <button type="button" onClick={() => startEdit(c)} className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-[#1a2048]" title="Edit">
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button type="button" onClick={() => handleDelete(c.id)} className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-950/30" title="Delete">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <p className="text-xs text-slate-300 leading-relaxed">{c.description}</p>
                    <div className="text-xs text-slate-400 flex flex-wrap gap-x-4 gap-y-1 pt-1">
                      <span><strong className="text-slate-300">Colors:</strong> {c.colorsClothes || "—"}</span>
                      <span><strong className="text-slate-300">Voice:</strong> {c.voiceType.replace("_", " ")}</span>
                      <span><strong className="text-slate-300">Personality:</strong> {c.personality || "—"}</span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
