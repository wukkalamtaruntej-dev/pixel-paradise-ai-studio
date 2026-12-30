import type { Metadata } from "next";
import { ShieldCheck } from "lucide-react";
import { StaticPageShell } from "@/components/StaticPageShell";

export const metadata: Metadata = {
  title: "About",
  description:
    "Learn why we built Pixel Paradise AI Studio — a free, family-safe animation tool for English and Telugu storytellers.",
};

export default function AboutPage() {
  return (
    <StaticPageShell
      eyebrow="About"
      title="Built for Simple, Family-Safe Storytelling"
      intro="Pixel Paradise turns a plain script or idea into an animated video with English or Telugu voices and a downloadable MP4 — without forcing beginners to wrestle with complex editing software."
    >
      <section className="rounded-2xl border border-white/10 bg-[#0b0f26]/85 p-6 space-y-3">
        <h2 className="text-lg font-bold text-white">Our Principles</h2>
        <ul className="list-disc list-inside space-y-2 text-slate-300">
          <li><strong className="text-white">Honest proof:</strong> Sample videos are pre-rendered real files—never fake placeholders.</li>
          <li><strong className="text-white">Free-first design:</strong> Clear ₹0 limits with no surprise credit card charges.</li>
          <li><strong className="text-white">Built for English &amp; తెలుగు:</strong> Dedicated Telugu voice options and Unicode subtitle rendering.</li>
          <li><strong className="text-white">Private by default:</strong> Row-level security ensures each creator reads only their own projects.</li>
        </ul>
      </section>

      <section className="rounded-2xl border border-emerald-400/25 bg-emerald-950/20 p-6 space-y-2">
        <h2 className="text-base font-bold text-white flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-emerald-300" aria-hidden="true" />
          Family-Safe Filter
        </h2>
        <p className="text-emerald-100/90">
          All prompts pass server-side safety screening to block nudity and explicit adult content, attach safe-attire modifiers on visual generation, and enforce strict provider safety thresholds.
        </p>
      </section>
    </StaticPageShell>
  );
}
