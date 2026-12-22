"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, Sparkles } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { StatusBadge } from "@/components/StatusBadge";
import type { AspectRatio, LanguageCode, VisualStyle } from "@/types/studio";

const TEMPLATES = [
  {
    title: "Cinematic Coastal Travel Reel",
    style: "photorealistic" as VisualStyle,
    aspect: "9:16" as AspectRatio,
    language: "english" as LanguageCode,
    thumb: "/demo/coral-pier.jpg",
    desc: "Vertical photorealistic YouTube Short / Reel script across golden-hour lagoon, waterfall, and harbor lanterns.",
    script: `NARRATOR: Most travelers miss this quiet pier at golden hour.\n\nNARRATOR: Follow the trail past swaying palms to an emerald waterfall wrapped in warm mist.\n\nNARRATOR: Stay past sunset, and paper lanterns light up the water like stars.`,
  },
  {
    title: "Leo's First Jungle Adventure",
    style: "3d_cartoon" as VisualStyle,
    aspect: "16:9" as AspectRatio,
    language: "english_telugu" as LanguageCode,
    thumb: "/demo/jade-cascade.jpg",
    desc: "Classic 3D cartoon episode for YouTube starring Leo, Ellie & Blue Bird in English + Telugu.",
    script: `LEO: Wow! What a beautiful morning!\n\nELLIE: Good morning, Leo! Where are you going?\n\nBLUE BIRD: పైకి చూడు! నేను జలపాతం చూశాను!`,
  },
  {
    title: "Stormy Lighthouse Mystery",
    style: "photorealistic" as VisualStyle,
    aspect: "16:9" as AspectRatio,
    language: "english" as LanguageCode,
    thumb: "/demo/tide-lighthouse.jpg",
    desc: "Dramatic blue-hour documentary short featuring crashing ocean waves and sweeping beacon light.",
    script: `NARRATOR: Every storm tests the edge of the world, where dark cliffs meet the roaring tide.\n\nNARRATOR: High above the sea spray, one steady golden light keeps watch through the night.`,
  },
  {
    title: "Kyoto Sakura Morning",
    style: "photorealistic" as VisualStyle,
    aspect: "16:9" as AspectRatio,
    language: "english" as LanguageCode,
    thumb: "/demo/sakura-shrine.jpg",
    desc: "Calm meditative visual story with drifting cherry blossom petals and misty lake reflections.",
    script: `NARRATOR: At first light, morning mist moves silently past the vermilion torii gate.\n\nNARRATOR: Cherry blossom petals float across the still water toward the mountain peak.`,
  },
];

export default function TemplatesPage() {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);

  async function useTemplate(t: (typeof TEMPLATES)[number]) {
    setBusy(t.title);
    try {
      const pRes = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: t.title,
          description: t.desc,
          language: t.language,
          aspectRatio: t.aspect,
          visualStyle: t.style,
        }),
      });
      const pData = await pRes.json();
      await fetch("/api/story", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: pData.project.id,
          mode: "local_split",
          title: t.title,
          rawScript: t.script,
          language: t.language,
          durationSec: 20,
          audience: "YouTube",
          genre: "Story",
          moral: "",
          characterIds: [],
        }),
      });
      router.push(`/projects/${pData.project.id}`);
    } finally {
      setBusy(null);
    }
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white">Video Templates</h1>
          <p className="text-sm text-slate-400 mt-1">
            Launch a ready-made photorealistic or 3D cartoon storyboard in one click and customize every scene.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {TEMPLATES.map((t) => (
            <div key={t.title} className="studio-card rounded-2xl overflow-hidden flex flex-col">
              <div className="aspect-[16/9] relative overflow-hidden bg-[#0a0d24]">
                <img src={t.thumb} alt={t.title} className="w-full h-full object-cover" />
                <div className="absolute top-3 left-3 flex gap-1.5">
                  <StatusBadge variant="info" label={t.style.replace("_", " ")} />
                  <StatusBadge variant="ok" label={t.aspect} />
                </div>
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div>
                  <h2 className="font-bold text-white text-lg">{t.title}</h2>
                  <p className="text-xs sm:text-sm text-slate-400 mt-1">{t.desc}</p>
                </div>
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={() => useTemplate(t)}
                  className="studio-btn-primary w-full"
                >
                  <Sparkles className="w-4 h-4" />
                  {busy === t.title ? "Creating project..." : "Use This Template"}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
