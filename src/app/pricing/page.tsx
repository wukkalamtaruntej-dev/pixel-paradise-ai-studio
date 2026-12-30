import type { Metadata } from "next";
import Link from "next/link";
import { Check, ShieldCheck } from "lucide-react";
import { StaticPageShell } from "@/components/StaticPageShell";
import { FREE_TIER_SUMMARY_ROWS } from "@/lib/limits";

export const metadata: Metadata = {
  title: "Pricing & Free ₹0 Limits",
  description:
    "Clear breakdown of Pixel Paradise Free ₹0 Mode limits: video length, daily generations, watermark policy, export quality, and what happens at the limit.",
};

export default function PricingPage() {
  return (
    <StaticPageShell
      eyebrow="Pricing & Limits"
      title="Free ₹0 Mode — Clear Limits, No Surprises"
      intro="Pixel Paradise is free to use today. Below are the exact limits enforced on our API routes so everyone gets reliable exports and voice generation."
    >
      <section className="rounded-2xl border border-violet-400/35 bg-[#0c1029]/90 p-6 space-y-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-white/10 pb-4">
          <div>
            <h2 className="text-xl font-bold text-white">Free ₹0 Plan</h2>
            <p className="text-xs text-slate-300 mt-1">Active today for all creators</p>
          </div>
          <div className="text-3xl font-black text-cyan-300">
            ₹0 <span className="text-xs font-normal text-slate-300">/ month</span>
          </div>
        </div>

        <dl className="divide-y divide-white/10">
          {FREE_TIER_SUMMARY_ROWS.map((row) => (
            <div key={row.label} className="py-3 flex flex-col sm:flex-row sm:justify-between gap-1">
              <dt className="font-semibold text-white">{row.label}</dt>
              <dd className="text-slate-300 sm:text-right">{row.value}</dd>
            </div>
          ))}
        </dl>

        <div className="pt-2">
          <Link
            href="/login"
            className="pp-cta-btn inline-flex items-center justify-center px-6 py-3 rounded-xl text-sm font-bold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
          >
            Make your first film free
          </Link>
        </div>
      </section>

      <section className="rounded-2xl border border-white/10 bg-[#0b0f26]/80 p-6 space-y-3">
        <h2 className="text-lg font-bold text-white">What a Free Account Gives You</h2>
        <ul className="space-y-2 text-slate-200">
          {[
            "Saved projects tied securely to your Supabase account",
            "Downloadable MP4 exports with background progress tracking",
            "Full history of scripts, voices, and generated scenes",
          ].map((item) => (
            <li key={item} className="flex items-start gap-2">
              <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-2xl border border-emerald-400/25 bg-emerald-950/20 p-5 flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-emerald-300 shrink-0 mt-0.5" aria-hidden="true" />
        <p className="text-xs sm:text-sm text-emerald-100">
          <strong>Family-safe filter always on:</strong> Every script, image, video, and voice request passes through server-side content filtering before generation. It cannot be turned off.
        </p>
      </section>
    </StaticPageShell>
  );
}
