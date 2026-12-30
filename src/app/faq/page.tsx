import type { Metadata } from "next";
import { ShieldCheck } from "lucide-react";
import { StaticPageShell } from "@/components/StaticPageShell";

export const metadata: Metadata = {
  title: "FAQ",
  description:
    "Common questions about Pixel Paradise AI Studio, Free ₹0 limits, Telugu voices, MP4 exports, and how our family-safe filter works.",
};

const ITEMS = [
  {
    q: "Is Pixel Paradise really free (₹0)?",
    a: "Yes. Script splitting, 2D animation previews, English and Telugu voice synthesis via Edge TTS, and 720p FFmpeg MP4 exports work at ₹0 within daily fair-use limits.",
  },
  {
    q: "Do I have to sign in to try the prompt box?",
    a: "You can explore samples, listen to Telugu and English voice previews, and browse all public pages signed out. Sign in when you want to save projects, keep export history, or manage your files.",
  },
  {
    q: "What happens when I hit a daily limit?",
    a: "Generation endpoints return a clear limit message and pause new generations until midnight UTC. You can still edit existing projects, preview timelines, and download finished MP4s.",
  },
  {
    q: "How does Telugu voice generation work?",
    a: "We use Microsoft Edge Neural TTS (msedge-tts) with dedicated Telugu voices (Mohan & Shruti) plus Unicode Noto fonts inside our Docker image so Telugu subtitles render cleanly in exported MP4 videos.",
  },
  {
    q: "Are exported videos watermarked?",
    a: "Pixel Paradise never stamps a watermark onto your exported MP4. If you fall back to free Pollinations images without Cloudflare FLUX configured, that third-party image service may include a small corner mark.",
  },
];

export default function FaqPage() {
  return (
    <StaticPageShell
      eyebrow="Help"
      title="Frequently Asked Questions"
      intro="Straight answers about free limits, Telugu support, exports, and safety."
    >
      <div className="space-y-4">
        {ITEMS.map((item) => (
          <section key={item.q} className="rounded-2xl border border-white/10 bg-[#0b0f26]/85 p-5 space-y-2">
            <h2 className="text-base font-bold text-white">{item.q}</h2>
            <p className="text-slate-300">{item.a}</p>
          </section>
        ))}
      </div>

      <section className="rounded-2xl border border-emerald-400/25 bg-emerald-950/20 p-6 space-y-2">
        <h2 className="text-base font-bold text-white flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-emerald-300" aria-hidden="true" />
          How Our Family-Safe Filter Works
        </h2>
        <p className="text-emerald-100/90">
          Every script, image, video, and voice prompt is checked server-side before reaching any AI provider. Requests containing nudity, explicit adult themes, or unsafe wording are blocked automatically, safe negative prompts are appended to image and video requests, and cloud providers like Gemini run with strict low-threshold safety blocks enabled.
        </p>
      </section>
    </StaticPageShell>
  );
}
