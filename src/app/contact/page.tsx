import type { Metadata } from "next";
import Link from "next/link";
import { Mail, MessageSquare } from "lucide-react";
import { StaticPageShell } from "@/components/StaticPageShell";

export const metadata: Metadata = {
  title: "Contact",
  description: "Get help, report a bug, or share feedback with the Pixel Paradise AI Studio team.",
};

export default function ContactPage() {
  return (
    <StaticPageShell
      eyebrow="Contact"
      title="Questions, Bugs or Story Ideas?"
      intro="Reach out for help with Telugu fonts, exports, account sign-in, or feature requests."
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <section className="rounded-2xl border border-white/10 bg-[#0b0f26]/85 p-6 space-y-2">
          <Mail className="w-5 h-5 text-cyan-300" aria-hidden="true" />
          <h2 className="text-base font-bold text-white">Email Support</h2>
          <p className="text-slate-300">
            Send project IDs or screenshots so we can reproduce issues quickly.
          </p>
          <a
            href="mailto:wukkalamtaruntej@gmail.com?subject=Pixel%20Paradise%20Support"
            className="inline-block pt-1 text-cyan-300 font-semibold hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 rounded"
          >
            wukkalamtaruntej@gmail.com
          </a>
        </section>

        <section className="rounded-2xl border border-white/10 bg-[#0b0f26]/85 p-6 space-y-2">
          <MessageSquare className="w-5 h-5 text-violet-300" aria-hidden="true" />
          <h2 className="text-base font-bold text-white">Self-Service Help</h2>
          <p className="text-slate-300">
            Check answers about ₹0 daily limits, Telugu voices, and MP4 exports first.
          </p>
          <Link
            href="/faq"
            className="inline-block pt-1 text-violet-300 font-semibold hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 rounded"
          >
            Read the FAQ →
          </Link>
        </section>
      </div>
    </StaticPageShell>
  );
}
