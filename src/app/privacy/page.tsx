import type { Metadata } from "next";
import { ShieldCheck } from "lucide-react";
import { StaticPageShell } from "@/components/StaticPageShell";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How Pixel Paradise AI Studio stores projects, handles Supabase authentication, and protects creator privacy.",
};

export default function PrivacyPage() {
  return (
    <StaticPageShell
      eyebrow="Legal"
      title="Privacy Policy"
      intro="Your scripts, characters, voices, and exports stay private to your account."
    >
      <section className="rounded-2xl border border-white/10 bg-[#0b0f26]/85 p-6 space-y-3">
        <h2 className="text-lg font-bold text-white">Data We Store</h2>
        <p className="text-slate-300">
          When you sign in via Supabase Auth, we store your account ID, email/display name, saved projects, scripts, scene media, and export job records. Supabase Row-Level Security (RLS) restricts every record so each signed-in user can only read and edit their own data.
        </p>
      </section>
      <section className="rounded-2xl border border-white/10 bg-[#0b0f26]/85 p-6 space-y-3">
        <h2 className="text-lg font-bold text-white">Keys &amp; Third-Party Providers</h2>
        <p className="text-slate-300">
          Supabase service-role keys and AI API keys stay strictly on the server and are never exposed to the browser. When you request AI generation or voice synthesis, only the prompt text needed for that step is sent to the configured provider.
        </p>
      </section>
      <section className="rounded-2xl border border-emerald-400/25 bg-emerald-950/20 p-6 space-y-2">
        <h2 className="text-base font-bold text-white flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-emerald-300" aria-hidden="true" />
          Family-Safe Filter
        </h2>
        <p className="text-emerald-100/90">
          Prompts are screened automatically in memory on our server to block nudity and unsafe adult content. We do not sell personal data or train models on your private projects.
        </p>
      </section>
    </StaticPageShell>
  );
}
