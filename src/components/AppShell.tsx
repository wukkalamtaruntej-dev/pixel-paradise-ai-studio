"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Clapperboard,
  Crown,
  Film,
  LayoutGrid,
  LogIn,
  LogOut,
  Menu,
  Mic,
  Music2,
  Settings,
  Sparkles,
  X,
} from "lucide-react";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutGrid, ownerOnly: false },
  { href: "/", label: "Create Video", icon: Sparkles, ownerOnly: false },
  { href: "/studio", label: "Animation Studio", icon: Film, ownerOnly: false },
  { href: "/voices", label: "Voice & Audio", icon: Mic, ownerOnly: false },
  { href: "/library", label: "Video Editor & SFX", icon: Music2, ownerOnly: false },
  { href: "/settings", label: "Owner Admin & API", icon: Settings, ownerOnly: true },
];

interface AuthUserSummary {
  id: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  provider: string;
  role?: "owner" | "user" | "guest";
  isOwner?: boolean;
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [authUser, setAuthUser] = useState<AuthUserSummary | null>(null);

  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setAuthUser(d.user || null))
      .catch(() => setAuthUser(null));
  }, [pathname]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setAuthUser(null);
    router.push("/login");
    router.refresh();
  }

  const navContent = (
    <div className="flex flex-col h-full">
      <Link
        href="/dashboard"
        className="flex items-center gap-3 px-4 py-5 border-b border-[#1f254a] group"
        onClick={() => setMobileOpen(false)}
      >
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center shadow-lg shrink-0 pp-brand-glow transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6"
          style={{ background: "linear-gradient(135deg,#7c3aed,#ec4899,#06b6d4)" }}
        >
          <Clapperboard className="w-5 h-5 text-white" />
        </div>
        <div className="min-w-0">
          <div className="font-bold text-sm tracking-wide text-white truncate">
            PIXEL PARADISE
          </div>
          <div className="text-[11px] text-violet-300/90 truncate">AI Studio</div>
        </div>
      </Link>

      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {NAV_ITEMS.filter((item) => !item.ownerOnly || Boolean(authUser?.isOwner)).map(({ href, label, icon: Icon, ownerOnly }) => {
          const active =
            pathname === href ||
            (href === "/dashboard" && pathname.startsWith("/projects"));
          return (
            <Link
              key={href}
              href={href}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 hover:translate-x-1 active:scale-95 ${
                active
                  ? "bg-gradient-to-r from-violet-600/35 to-fuchsia-600/20 text-white border border-violet-500/40 shadow-sm shadow-violet-900/50"
                  : "text-slate-300 hover:bg-[#171c3d] hover:text-white border border-transparent"
              }`}
            >
              <Icon className={`w-4 h-4 ${ownerOnly ? "text-amber-300" : active ? "text-violet-300" : "text-slate-400"}`} />
              <span className="flex-1 truncate">{label}</span>
              {ownerOnly && (
                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-amber-200">
                  OWNER
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="p-3 space-y-2 border-t border-[#1f254a]">
        {authUser ? (
          <div className="rounded-xl border border-violet-500/25 bg-[#121633] p-3 space-y-2">
            <div className="flex items-center gap-2.5 min-w-0">
              {authUser.avatarUrl ? (
                <img src={authUser.avatarUrl} alt="" className="w-8 h-8 rounded-full object-cover shrink-0" />
              ) : (
                <div className="w-8 h-8 rounded-full bg-violet-600/40 text-violet-200 text-xs font-bold flex items-center justify-center shrink-0 uppercase">
                  {authUser.name.slice(0, 1)}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <div className="text-xs font-semibold text-white truncate">{authUser.name}</div>
                  {authUser.isOwner && (
                    <span className="inline-flex items-center gap-0.5 text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-amber-200 shrink-0">
                      <Crown className="w-2.5 h-2.5" /> OWNER
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-slate-400 truncate">{authUser.email}</div>
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-medium text-slate-300 border border-[#2c3364] hover:bg-[#1b2149] hover:text-white transition"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        ) : (
          <div className="rounded-xl border border-cyan-500/25 bg-cyan-950/25 p-3 text-xs space-y-2">
            <div className="flex items-center gap-1.5 font-semibold text-cyan-300">
              <Sparkles className="w-3.5 h-3.5" />
              ₹0 Local Studio Mode
            </div>
            <p className="text-slate-300/85 leading-snug">
              Sign in with Google, GitHub, Email or Magic Link when Supabase is configured.
            </p>
            <Link
              href="/login"
              onClick={() => setMobileOpen(false)}
              className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-semibold text-white bg-violet-600/60 hover:bg-violet-500/80 border border-violet-400/40 transition"
            >
              <LogIn className="w-3.5 h-3.5" />
              Sign In / Accounts
            </Link>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#07091a] text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-[#1f254a] bg-[#0b0e23] sticky top-0 h-screen">
        {navContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 bg-[#0b0e23] border-r border-[#1f254a] h-full shadow-2xl">
            {navContent}
          </div>
          <button
            type="button"
            aria-label="Close navigation"
            className="flex-1 bg-black/60 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="lg:hidden sticky top-0 z-30 h-14 px-4 flex items-center justify-between border-b border-[#1f254a] bg-[#0b0e23]/95 backdrop-blur-md">
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="p-2 rounded-lg border border-[#2c3364] text-slate-200"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <span className="font-bold text-sm tracking-wide text-white">
            PIXEL PARADISE AI
          </span>
          <div className="w-9" />
        </header>

        <main key={pathname} className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto animate-fade-in">
          {children}
        </main>
      </div>
    </div>
  );
}
