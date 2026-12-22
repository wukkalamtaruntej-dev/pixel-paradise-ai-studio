"use client";

import { AlertTriangle, CheckCircle2, Info } from "lucide-react";

export function StatusBadge({
  variant,
  label,
}: {
  variant: "ok" | "warn" | "info" | "error";
  label: string;
}) {
  const styles = {
    ok: "bg-emerald-950/80 text-emerald-300 border-emerald-500/45",
    warn: "bg-amber-950/80 text-amber-300 border-amber-500/45",
    info: "bg-[#090d24]/85 text-cyan-200 border-cyan-500/45",
    error: "bg-rose-950/80 text-rose-300 border-rose-500/45",
  }[variant];

  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium border backdrop-blur-sm ${styles}`}>
      {variant === "ok" && <CheckCircle2 className="w-3 h-3" />}
      {variant === "warn" && <AlertTriangle className="w-3 h-3" />}
      {variant === "info" && <Info className="w-3 h-3" />}
      {label}
    </span>
  );
}

export function ProviderNotice({
  message,
  envVars,
  onDismiss,
}: {
  message: string;
  envVars?: string[];
  onDismiss?: () => void;
}) {
  return (
    <div
      role="alert"
      className="rounded-xl border border-amber-500/40 bg-amber-950/35 px-4 py-3 text-sm text-amber-100 flex items-start justify-between gap-3"
    >
      <div className="flex items-start gap-2.5">
        <AlertTriangle className="w-4 h-4 text-amber-300 mt-0.5 shrink-0" />
        <div className="space-y-1">
          <div className="font-semibold text-amber-200">Configuration Required</div>
          <p className="text-amber-100/90 text-xs sm:text-sm leading-relaxed">{message}</p>
          {envVars && envVars.length > 0 && (
            <div className="text-xs font-mono text-amber-300/90">
              Env vars: {envVars.join(", ")}
            </div>
          )}
        </div>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="text-xs text-amber-200/80 hover:text-white shrink-0"
        >
          Dismiss
        </button>
      )}
    </div>
  );
}
