"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clapperboard,
  Eye,
  EyeOff,
  KeyRound,
  Mail,
  Sparkles,
} from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

type AuthMode = "signin" | "signup" | "magic" | "forgot";

function GoogleIcon() {
  return (
    <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M12 10.2v3.9h5.5c-.24 1.27-.96 2.34-2.04 3.06l3.3 2.56c1.92-1.77 3.04-4.38 3.04-7.47 0-.72-.06-1.42-.19-2.05H12z"
      />
      <path
        fill="#34A853"
        d="M12 22c2.76 0 5.08-.91 6.77-2.48l-3.3-2.56c-.91.61-2.08.98-3.47.98-2.67 0-4.93-1.8-5.74-4.22H2.85v2.65C4.53 19.72 8 22 12 22z"
      />
      <path
        fill="#4A90E2"
        d="M6.26 13.72A5.99 5.99 0 0 1 5.95 12c0-.6.11-1.18.31-1.72V7.63H2.85A9.99 9.99 0 0 0 2 12c0 1.61.39 3.14 1.07 4.37l3.19-2.65z"
      />
      <path
        fill="#FBBC05"
        d="M12 6.06c1.5 0 2.85.52 3.91 1.53l2.93-2.93C17.07 3.01 14.76 2 12 2 8 2 4.53 4.28 2.85 7.63l3.41 2.65c.81-2.42 3.07-4.22 5.74-4.22z"
      />
    </svg>
  );
}

function GitHubIcon() {
  return (
    <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 2C6.48 2 2 6.58 2 12.23c0 4.52 2.87 8.35 6.84 9.7.5.1.68-.22.68-.49 0-.24-.01-.88-.01-1.72-2.78.62-3.37-1.37-3.37-1.37-.45-1.18-1.11-1.5-1.11-1.5-.91-.64.07-.62.07-.62 1 .07 1.53 1.06 1.53 1.06.9 1.56 2.35 1.11 2.92.85.09-.66.35-1.11.63-1.37-2.22-.26-4.56-1.14-4.56-5.06 0-1.12.39-2.03 1.03-2.75-.1-.26-.45-1.3.1-2.71 0 0 .84-.28 2.75 1.05a9.35 9.35 0 0 1 5 0c1.91-1.33 2.75-1.05 2.75-1.05.55 1.41.2 2.45.1 2.71.64.72 1.03 1.63 1.03 2.75 0 3.93-2.34 4.8-4.57 5.05.36.32.68.94.68 1.9 0 1.37-.01 2.48-.01 2.81 0 .27.18.6.69.49A10.22 10.22 0 0 0 22 12.23C22 6.58 17.52 2 12 2z" />
    </svg>
  );
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawNext = searchParams.get("next") || "/dashboard";
  const nextPath =
    rawNext.startsWith("/") && !rawNext.startsWith("//") && !rawNext.startsWith("/login")
      ? rawNext
      : "/dashboard";
  const urlError = searchParams.get("error") || "";

  const [mode, setMode] = useState<AuthMode>("signin");
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [publicConfig, setPublicConfig] = useState<{ url: string; anonKey: string } | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(urlError);
  const [success, setSuccess] = useState("");

  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        setConfigured(Boolean(d.configured));
        if (d.publicConfig?.url && d.publicConfig?.anonKey) {
          setPublicConfig(d.publicConfig);
        }
        if (d.user) window.location.replace(nextPath);
      })
      .catch(() => setConfigured(false));
  }, [nextPath]);

  function enterDemoMode() {
    document.cookie = "pp_demo_mode=1; path=/; max-age=86400; SameSite=Lax";
    router.push(nextPath.startsWith("/") ? nextPath : "/dashboard");
  }

  function requireSupabase() {
    const supabase = createSupabaseBrowserClient(publicConfig?.url, publicConfig?.anonKey);
    if (!supabase) {
      setError(
        "Login isn't connected on this server yet — click \"Open Studio (No Login Needed)\" right above to start making videos immediately! To turn on Google/Email login, add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in Render → Environment."
      );
      return null;
    }
    return supabase;
  }

  async function handleOAuth(provider: "google" | "github") {
    setError("");
    setSuccess("");
    const supabase = requireSupabase();
    if (!supabase) return;
    setBusy(true);
    try {
      const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`;
      const { error: err } = await supabase.auth.signInWithOAuth({
        provider,
        options: { redirectTo },
      });
      if (err) throw err;
    } catch (err) {
      setError(err instanceof Error ? err.message : `Could not sign in with ${provider}.`);
      setBusy(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSuccess("");
    const supabase = requireSupabase();
    if (!supabase) return;

    if (!email.trim()) {
      setError("Please enter your email address.");
      return;
    }
    setBusy(true);
    try {
      const callbackUrl = `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`;

      if (mode === "signin") {
        if (!password) throw new Error("Please enter your password.");
        const { error: err } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (err) throw err;
        document.cookie = "pp_demo_mode=; path=/; max-age=0";
        window.location.assign(nextPath);
      } else if (mode === "signup") {
        if (password.length < 6) {
          throw new Error("Password must be at least 6 characters.");
        }
        const { data, error: err } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: callbackUrl,
            data: { full_name: fullName.trim() || undefined },
          },
        });
        if (err) throw err;
        if (data.session) {
          document.cookie = "pp_demo_mode=; path=/; max-age=0";
          window.location.assign(nextPath);
        } else {
          setSuccess("Account created! Check your email inbox to confirm your address before signing in.");
        }
      } else if (mode === "magic") {
        const { error: err } = await supabase.auth.signInWithOtp({
          email: email.trim(),
          options: { emailRedirectTo: callbackUrl },
        });
        if (err) throw err;
        setSuccess("Magic sign-in link sent! Open your email inbox and click the link to enter the studio.");
      } else if (mode === "forgot") {
        const { error: err } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (err) throw err;
        setSuccess("Password reset link sent! Check your email to choose a new password.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#07091a] flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 rounded-3xl overflow-hidden border border-[#252b54] shadow-2xl bg-[#0e1229]">
        {/* Left Visual Brand Panel */}
        <div className="hidden lg:flex lg:col-span-5 relative flex-col justify-between p-8 overflow-hidden bg-[#0b1024]">
          <img
            src="/demo/coral-pier.jpg"
            alt=""
            className="absolute inset-0 w-full h-full object-cover opacity-55"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(160deg, rgba(15,12,41,0.86) 0%, rgba(18,16,52,0.58) 55%, rgba(7,9,26,0.92) 100%)",
            }}
          />

          <div className="relative z-10 flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center shadow-lg"
              style={{ background: "linear-gradient(135deg,#7c3aed,#ec4899,#06b6d4)" }}
            >
              <Clapperboard className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="font-bold text-sm tracking-wide text-white">PIXEL PARADISE</div>
              <div className="text-xs text-violet-200/90">AI Video Studio</div>
            </div>
          </div>

          <div className="relative z-10 space-y-3">
            <h2 className="text-2xl font-extrabold text-white leading-tight">
              Create Stories. Bring Characters to Life.
            </h2>
            <p className="text-xs sm:text-sm text-slate-200/90 leading-relaxed">
              Sign in to sync your video projects, English &amp; Telugu voices, and FFmpeg exports securely with Supabase Auth.
            </p>
            <div className="flex flex-wrap gap-2 pt-2 text-xs text-violet-100/90">
              <span className="px-2.5 py-1 rounded-full bg-black/40 border border-white/15">Google OAuth</span>
              <span className="px-2.5 py-1 rounded-full bg-black/40 border border-white/15">GitHub OAuth</span>
              <span className="px-2.5 py-1 rounded-full bg-black/40 border border-white/15">Email &amp; Password</span>
              <span className="px-2.5 py-1 rounded-full bg-black/40 border border-white/15">Magic Link</span>
            </div>
          </div>
        </div>

        {/* Right Auth Form Panel */}
        <div className="lg:col-span-7 p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h1 className="text-2xl font-extrabold text-white">
                {mode === "signin" && "Welcome back"}
                {mode === "signup" && "Create your account"}
                {mode === "magic" && "Passwordless Magic Link"}
                {mode === "forgot" && "Reset your password"}
              </h1>
              <p className="text-xs sm:text-sm text-slate-400 mt-1">
                {mode === "signin" && "Choose any sign-in method to open your studio."}
                {mode === "signup" && "Start building realistic & 3D cartoon videos."}
                {mode === "magic" && "We'll email you a one-click sign-in link."}
                {mode === "forgot" && "Enter your email to receive a password recovery link."}
              </p>
            </div>
          </div>

          {configured === false && (
            <div
              role="alert"
              className="rounded-xl border border-amber-500/40 bg-amber-950/35 px-3.5 py-3 text-xs text-amber-100 space-y-2.5"
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-amber-300 mt-0.5 shrink-0" />
                <div className="space-y-1">
                  <div className="font-semibold text-amber-200">Sign-in isn&apos;t connected yet — no login required!</div>
                  <p className="leading-relaxed text-amber-100/90">
                    You can use the full studio right now without signing in. To enable Google, GitHub, and Email login on Render, add{" "}
                    <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
                    <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> in{" "}
                    <strong>Render → Environment</strong> and redeploy.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={enterDemoMode}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold text-[#050814] bg-gradient-to-r from-cyan-300 to-violet-300 hover:opacity-95 transition"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Open Studio (No Login Needed)
              </button>
            </div>
          )}

          {error && (
            <div role="alert" className="rounded-xl border border-rose-500/40 bg-rose-950/35 px-3.5 py-2.5 text-xs text-rose-200">
              {error}
            </div>
          )}
          {success && (
            <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/35 px-3.5 py-2.5 text-xs text-emerald-200 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-300 mt-0.5 shrink-0" />
              <span>{success}</span>
            </div>
          )}

          {/* OAuth Buttons */}
          {mode !== "forgot" && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleOAuth("google")}
                  className="studio-btn-secondary w-full py-2.5 text-xs sm:text-sm"
                >
                  <GoogleIcon />
                  Continue with Google
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleOAuth("github")}
                  className="studio-btn-secondary w-full py-2.5 text-xs sm:text-sm"
                >
                  <GitHubIcon />
                  Continue with GitHub
                </button>
              </div>

              <div className="relative flex items-center py-1">
                <div className="flex-grow border-t border-[#252b54]" />
                <span className="shrink mx-3 text-xs text-slate-400">or with email</span>
                <div className="flex-grow border-t border-[#252b54]" />
              </div>
            </>
          )}

          {/* Mode Tabs */}
          <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#090d24] border border-[#232952] text-xs font-medium">
            <button
              type="button"
              onClick={() => { setMode("signin"); setError(""); setSuccess(""); }}
              className={`py-2 rounded-lg transition ${mode === "signin" ? "bg-violet-600/35 text-white border border-violet-500/40" : "text-slate-400 hover:text-white"}`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => { setMode("signup"); setError(""); setSuccess(""); }}
              className={`py-2 rounded-lg transition ${mode === "signup" ? "bg-violet-600/35 text-white border border-violet-500/40" : "text-slate-400 hover:text-white"}`}
            >
              Sign Up
            </button>
            <button
              type="button"
              onClick={() => { setMode("magic"); setError(""); setSuccess(""); }}
              className={`py-2 rounded-lg transition ${mode === "magic" ? "bg-violet-600/35 text-white border border-violet-500/40" : "text-slate-400 hover:text-white"}`}
            >
              Magic Link
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === "signup" && (
              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-300">Full Name</span>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Taruntej"
                  className="studio-input"
                  autoComplete="name"
                />
              </label>
            )}

            <label className="block space-y-1">
              <span className="text-xs font-medium text-slate-300">Email Address</span>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="studio-input !pl-10"
                  autoComplete="email"
                />
              </div>
            </label>

            {(mode === "signin" || mode === "signup") && (
              <label className="block space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-300">Password</span>
                  {mode === "signin" && (
                    <button
                      type="button"
                      onClick={() => { setMode("forgot"); setError(""); setSuccess(""); }}
                      className="text-xs text-violet-300 hover:underline"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type={showPw ? "text" : "password"}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === "signup" ? "At least 6 characters" : "Enter your password"}
                    className="studio-input !pl-10 !pr-10"
                    autoComplete={mode === "signup" ? "new-password" : "current-password"}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((v) => !v)}
                    aria-label={showPw ? "Hide password" : "Show password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                  >
                    {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </label>
            )}

            <button type="submit" disabled={busy} className="studio-btn-primary w-full py-2.5">
              {busy
                ? "Working..."
                : mode === "signin"
                  ? "Sign In"
                  : mode === "signup"
                    ? "Create Account"
                    : mode === "magic"
                      ? "Send Magic Link"
                      : "Send Password Reset Link"}
              {!busy && <ArrowRight className="w-4 h-4" />}
            </button>

            {mode === "forgot" && (
              <button
                type="button"
                onClick={() => { setMode("signin"); setError(""); setSuccess(""); }}
                className="w-full text-xs text-slate-400 hover:text-white py-1"
              >
                ← Back to Sign In
              </button>
            )}
          </form>

          {/* ₹0 Demo Mode Entry */}
          <div className="pt-3 border-t border-[#252b54] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="text-xs text-slate-400">
              Just exploring without Supabase yet?
            </div>
            <button
              type="button"
              onClick={enterDemoMode}
              className="whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-cyan-200 border border-cyan-500/35 bg-cyan-950/30 hover:bg-cyan-900/40 transition"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Continue in ₹0 Demo Mode
            </button>
          </div>

          <div className="text-[11px] text-slate-500 text-center">
            <Link href="/settings" className="hover:text-slate-300 underline">
              View API &amp; Auth setup status
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#07091a]" />}>
      <LoginForm />
    </Suspense>
  );
}
