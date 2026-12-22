"use client";

import { useState } from "react";
import { Play, Square, Volume2 } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { StatusBadge } from "@/components/StatusBadge";
import { VOICE_PRESETS } from "@/lib/voices";

export default function VoicesPage() {
  const [speed, setSpeed] = useState(1.0);
  const [playingId, setPlayingId] = useState<string | null>(null);

  function preview(id: string, text: string, lang: "en-US" | "te-IN") {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    if (playingId === id) {
      setPlayingId(null);
      return;
    }
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang;
    u.rate = speed;
    u.onend = () => setPlayingId(null);
    setPlayingId(id);
    window.speechSynthesis.speak(u);
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white">Voice Library</h1>
            <p className="text-sm text-slate-400 mt-1">
              English &amp; Telugu (<code>te-IN</code>) character voice presets mapped to Google Cloud Chirp 3 HD voices.
            </p>
          </div>

          <label className="studio-card px-4 py-2 rounded-xl flex items-center gap-3 text-xs text-slate-300">
            <Volume2 className="w-4 h-4 text-violet-300" />
            <span>Preview speed</span>
            <input type="range" min="0.7" max="1.4" step="0.05" value={speed} onChange={(e) => setSpeed(Number(e.target.value))} className="accent-violet-500 w-24" />
            <span className="font-mono w-9">{speed.toFixed(2)}x</span>
          </label>
        </div>

        <div className="rounded-xl border border-cyan-500/30 bg-cyan-950/25 p-4 text-xs text-cyan-100 leading-relaxed">
          Free live previews use your device&apos;s built-in SpeechSynthesis engine. For downloadable MP3 voice tracks inside projects, configure <code>TTS_API_KEY</code> in <strong>.env.local</strong>. We never clone real people&apos;s voices without authorization.
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {VOICE_PRESETS.map((v) => (
            <div key={v.type} className="studio-card rounded-2xl p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="font-bold text-white">{v.label}</h2>
                  <p className="text-xs text-slate-400 mt-0.5">{v.description}</p>
                </div>
                <StatusBadge variant="info" label={v.type} />
              </div>

              <div className="text-[11px] font-mono text-slate-400 flex flex-wrap gap-3">
                <span>EN: {v.googleEnVoice}</span>
                <span>TE: {v.googleTeVoice}</span>
              </div>

              <div className="space-y-2 pt-2 border-t border-[#232952]">
                <div className="flex items-center justify-between gap-2 bg-[#0a0d24] rounded-xl p-2.5">
                  <p className="text-xs text-slate-300 line-clamp-2">&ldquo;{v.sampleEn}&rdquo;</p>
                  <button
                    type="button"
                    onClick={() => preview(`${v.type}-en`, v.sampleEn, "en-US")}
                    className="studio-btn-secondary px-2.5 py-1.5 text-xs shrink-0"
                  >
                    {playingId === `${v.type}-en` ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    EN
                  </button>
                </div>
                <div className="flex items-center justify-between gap-2 bg-[#0a0d24] rounded-xl p-2.5">
                  <p className="text-xs text-slate-300 line-clamp-2">&ldquo;{v.sampleTe}&rdquo;</p>
                  <button
                    type="button"
                    onClick={() => preview(`${v.type}-te`, v.sampleTe, "te-IN")}
                    className="studio-btn-secondary px-2.5 py-1.5 text-xs shrink-0"
                  >
                    {playingId === `${v.type}-te` ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    TE
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
