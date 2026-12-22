"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CheckCircle2, KeyRound } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  async function handleReset(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setError("Supabase Auth is not configured in .env.local.");
      return;
    }
    setBusy(true);
    try {
      const { error: err } = await supabase.auth.updateUser({ password });
      if (err) throw err;
      setDone(true);
      setTimeout(() => router.push("/dashboard"), 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update password.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#07091a] flex items-center justify-center p-4">
      <div className="studio-card w-full max-w-md rounded-2xl p-6 sm:p-8 space-y-5 shadow-2xl">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-violet-600/30 border border-violet-500/40 flex items-center justify-center">
            <KeyRound className="w-5 h-5 text-violet-300" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">Set a new password</h1>
            <p className="text-xs text-slate-400">Choose a strong password for Pixel Paradise AI Studio.</p>
          </div>
        </div>

        {done ? (
          <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/35 p-4 text-sm text-emerald-200 flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-300 shrink-0" />
            Password updated! Redirecting to your dashboard...
          </div>
        ) : (
          <form onSubmit={handleReset} className="space-y-4">
            {error && (
              <div className="rounded-lg border border-rose-500/40 bg-rose-950/35 px-3 py-2 text-xs text-rose-200">
                {error}
              </div>
            )}
            <label className="block space-y-1">
              <span className="text-xs text-slate-300">New Password</span>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="studio-input"
                autoComplete="new-password"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs text-slate-300">Confirm Password</span>
              <input
                type="password"
                required
                minLength={6}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                className="studio-input"
                autoComplete="new-password"
              />
            </label>
            <button type="submit" disabled={busy} className="studio-btn-primary w-full">
              {busy ? "Updating..." : "Update Password"}
            </button>
          </form>
        )}

        <div className="text-center text-xs">
          <Link href="/login" className="text-violet-300 hover:underline">
            Back to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
