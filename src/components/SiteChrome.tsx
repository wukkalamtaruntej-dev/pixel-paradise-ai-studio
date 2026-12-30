"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Clapperboard, Menu, X } from "lucide-react";
import { FOOTER_INFO_LINKS, getVisibleNavItems } from "@/lib/nav";

export interface PublicUserSummary {
  id: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  isOwner?: boolean;
}

export function SiteHeader({ user }: { user: PublicUserSummary | null }) {
  const pathname = usePathname();
  const [mobileMenu, setMobileMenu] = useState(false);
  const navItems = getVisibleNavItems({
    isSignedIn: Boolean(user),
    isOwner: Boolean(user?.isOwner),
  });

  return (
    <>
      <header className="sticky top-0 z-40 h-16 px-4 sm:px-8 flex items-center justify-between bg-[#060816]/90 backdrop-blur-xl border-b border-white/10">
        <Link
          href="/"
          className="flex items-center gap-2.5 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 rounded-lg"
        >
          <span
            className="w-9 h-9 rounded-xl flex items-center justify-center shadow-lg shrink-0"
            style={{ background: "linear-gradient(135deg,#6d28d9,#c026d3,#06b6d4)" }}
          >
            <Clapperboard className="w-4 h-4 text-white" aria-hidden="true" />
          </span>
          <span className="flex flex-col leading-none">
            <span className="text-sm font-black tracking-[0.14em] text-white">PIXEL PARADISE</span>
            <span className="text-[11px] font-medium text-violet-200 tracking-[0.06em] mt-0.5">
              AI Animation Studio
            </span>
          </span>
        </Link>

        <nav aria-label="Primary" className="hidden md:flex items-center gap-1 rounded-xl border border-white/15 bg-[#0d1129]/85 p-1 text-xs font-semibold text-slate-200">
          {navItems.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`px-3.5 py-1.5 rounded-lg transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
                  active
                    ? "bg-violet-600/80 text-white"
                    : item.ownerOnly
                      ? "text-amber-200 hover:bg-amber-500/15"
                      : "hover:text-white hover:bg-white/10"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden md:flex items-center gap-2">
          {user ? (
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-lg text-xs font-semibold text-white border border-violet-400/40 bg-violet-950/50 hover:bg-violet-900/60 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
            >
              {user.avatarUrl ? (
                <img src={user.avatarUrl} alt="" width={24} height={24} className="w-6 h-6 rounded-full object-cover" />
              ) : (
                <span className="w-6 h-6 rounded-full bg-violet-600/70 text-white text-xs font-bold flex items-center justify-center uppercase">
                  {user.name.slice(0, 1)}
                </span>
              )}
              <span className="max-w-[120px] truncate">{user.name}</span>
            </Link>
          ) : (
            <Link
              href="/login"
              className="px-4 py-1.5 rounded-lg text-xs font-bold bg-white text-[#080a1c] hover:bg-cyan-200 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
            >
              Sign in
            </Link>
          )}
        </div>

        <button
          type="button"
          aria-label={mobileMenu ? "Close menu" : "Open menu"}
          aria-expanded={mobileMenu}
          aria-controls="mobile-nav-drawer"
          onClick={() => setMobileMenu((v) => !v)}
          className="md:hidden w-10 h-10 rounded-lg border border-white/20 bg-[#101533] flex items-center justify-center text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
        >
          {mobileMenu ? <X className="w-5 h-5" aria-hidden="true" /> : <Menu className="w-5 h-5" aria-hidden="true" />}
        </button>
      </header>

      {mobileMenu && (
        <div
          id="mobile-nav-drawer"
          className="md:hidden fixed inset-x-3 top-[70px] z-50 rounded-xl border border-violet-400/35 bg-[#090d22] p-3 space-y-1 shadow-2xl"
        >
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileMenu(false)}
              className="block px-3 py-2.5 rounded-lg text-sm font-medium text-slate-100 hover:bg-violet-500/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
            >
              {item.label}
            </Link>
          ))}
          <div className="pt-2 mt-2 border-t border-white/10">
            <Link
              href={user ? "/dashboard" : "/login"}
              onClick={() => setMobileMenu(false)}
              className="block px-3 py-2.5 rounded-lg text-sm font-bold text-center bg-violet-600 text-white hover:bg-violet-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
            >
              {user ? `Projects (${user.name})` : "Sign in to save your projects"}
            </Link>
          </div>
        </div>
      )}
    </>
  );
}

export function SiteFooter({ user }: { user: PublicUserSummary | null }) {
  const navItems = getVisibleNavItems({
    isSignedIn: Boolean(user),
    isOwner: Boolean(user?.isOwner),
  });

  return (
    <footer className="border-t border-white/10 bg-[#050712] px-4 sm:px-8 py-10">
      <div className="max-w-7xl mx-auto flex flex-col gap-6 text-xs text-slate-300">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 text-center sm:text-left">
            <span className="font-black tracking-[0.12em] text-white">PIXEL PARADISE</span>
            <span className="text-slate-500" aria-hidden="true">•</span>
            <span>Create Stories. Bring Characters to Life.</span>
          </div>
          <nav aria-label="Footer navigation" className="flex flex-wrap items-center justify-center gap-5">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="hover:text-white transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 rounded"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-white/10 text-slate-400">
          <div className="flex flex-wrap items-center justify-center gap-4">
            {FOOTER_INFO_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="hover:text-white transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 rounded"
              >
                {item.label}
              </Link>
            ))}
          </div>
          <div>Family-safe AI animation studio • English &amp; తెలుగు</div>
        </div>
      </div>
    </footer>
  );
}
