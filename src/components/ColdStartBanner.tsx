"use client";

import { useEffect, useState } from "react";
import { Loader2, RefreshCw } from "lucide-react";

/**
 * Checks /api/health gently in the background. Only shows a friendly
 * "waking up" banner if the Render container takes more than ~2.5s to respond.
 */
export function ColdStartBanner() {
  const [state, setState] = useState<"ok" | "waking" | "error">("ok");

  async function probe() {
    let timer: ReturnType<typeof setTimeout> | null = setTimeout(() => {
      setState("waking");
    }, 2500);
    try {
      const res = await fetch("/api/health", {
        cache: "no-store",
        signal: AbortSignal.timeout(15000),
      });
      if (timer) clearTimeout(timer);
      timer = null;
      setState(res.ok ? "ok" : "error");
    } catch {
      if (timer) clearTimeout(timer);
      timer = null;
      setState("error");
    }
  }

  useEffect(() => {
    void probe();
  }, []);

  if (state === "ok") return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 inset-x-4 sm:inset-x-auto sm:right-4 z-50 max-w-md rounded-xl border border-cyan-400/35 bg-[#0b1026]/95 backdrop-blur-md px-4 py-3 text-xs text-slate-100 shadow-2xl flex items-center gap-3"
    >
      {state === "waking" ? (
        <>
          <Loader2 className="w-4 h-4 text-cyan-300 animate-spin shrink-0" />
          <span>
            <strong>Waking up the free server…</strong> This can take up to 30 seconds after idle time.
          </span>
        </>
      ) : (
        <>
          <span className="flex-1 text-amber-200">
            Server is still waking up or unreachable. Try again in a few seconds.
          </span>
          <button
            type="button"
            onClick={() => {
              setState("waking");
              void probe();
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-cyan-400/40 px-2.5 py-1 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/15"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Retry
          </button>
        </>
      )}
    </div>
  );
}
