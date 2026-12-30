import type { Metadata } from "next";
import { ShieldCheck } from "lucide-react";
import { StaticPageShell } from "@/components/StaticPageShell";

export const metadata: Metadata = {
  title: "Terms of Use",
  description: "Simple terms of use for Pixel Paradise AI Studio, including free-tier fair use and family-safe content rules.",
};

export default function TermsPage() {
  return (
    <StaticPageShell
      eyebrow="Legal"
      title="Terms of Use"
      intro="By using Pixel Paradise AI Studio, you agree to keep all creations family-safe, respect free-tier fair-use limits, and avoid infringing third-party copyrights."
    >
      <section className="rounded-2xl border border-white/10 bg-[#0b0f26]/85 p-6 space-y-3">
        <h2 className="text-lg font-bold text-white">Acceptable Content</h2>
        <p className="text-slate-300">
          Pixel Paradise is strictly family-safe. Uploading or generating nudity, explicit adult material, harassment, or harmful content for children is prohibited.
        </p>
      </section>
      <section className="rounded-2xl border border-white/10 bg-[#0b0f26]/85 p-6 space-y-3">
        <h2 className="text-lg font-bold text-white">Free ₹0 Mode &amp; Availability</h2>
        <p className="text-slate-300">
          Free-tier daily quotas and video duration limits are enforced server-side and may be adjusted to keep the service stable. Service uptime on free hosting may include brief cold-start wake times.
        </p>
      </section>
      <section className="rounded-2xl border border-emerald-400/25 bg-emerald-950/20 p-6 space-y-2">
        <h2 className="text-base font-bold text-white flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-emerald-300" aria-hidden="true" />
          Automated Family-Safe Filter
        </h2>
        <p className="text-emerald-100/90">
          All generation endpoints enforce automated keyword blocking, safe-attire prompt safeguards, and provider safety thresholds. Always review finished videos manually before publishing.
        </p>
      </section>
    </StaticPageShell>
  );
}
