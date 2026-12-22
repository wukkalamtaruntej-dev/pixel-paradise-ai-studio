"use client";

import { useEffect, useState } from "react";
import { Activity, DollarSign, KeyRound, ShieldCheck } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { StatusBadge } from "@/components/StatusBadge";
import type { ProviderStatus } from "@/lib/env";
import type { ApiUsageEntry } from "@/types/studio";

export default function SettingsPage() {
  const [providers, setProviders] = useState<ProviderStatus[]>([]);
  const [usage, setUsage] = useState<ApiUsageEntry[]>([]);
  const [summary, setSummary] = useState({ totalCalls: 0, totalCostUsd: 0 });

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((d) => {
        setProviders(d.providers || []);
        setUsage(d.apiUsage || []);
        setSummary(d.summary || { totalCalls: 0, totalCostUsd: 0 });
      });
  }, []);

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white">Settings, API Keys &amp; Usage</h1>
          <p className="text-sm text-slate-400 mt-1">
            All private API keys stay strictly on the server inside <code>.env.local</code> — they are never sent to browser JavaScript.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="studio-card rounded-2xl p-4 flex items-center justify-between">
            <div>
              <div className="text-xs text-slate-400">Tracked API Calls</div>
              <div className="text-2xl font-bold text-white mt-1 tabular-nums">{summary.totalCalls}</div>
            </div>
            <Activity className="w-6 h-6 text-cyan-300" />
          </div>
          <div className="studio-card rounded-2xl p-4 flex items-center justify-between">
            <div>
              <div className="text-xs text-slate-400">Estimated Total Spend</div>
              <div className="text-2xl font-bold text-white mt-1 tabular-nums">${summary.totalCostUsd.toFixed(4)}</div>
            </div>
            <DollarSign className="w-6 h-6 text-emerald-300" />
          </div>
          <div className="studio-card rounded-2xl p-4 flex items-center justify-between">
            <div>
              <div className="text-xs text-slate-400">Key Security</div>
              <div className="text-sm font-semibold text-emerald-300 mt-1">Server-Side Only</div>
            </div>
            <ShieldCheck className="w-6 h-6 text-violet-300" />
          </div>
        </div>

        <section className="space-y-3">
          <h2 className="font-bold text-white flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-violet-300" /> Provider Configuration Status
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {providers.map((p) => (
              <div key={p.capability} className="studio-card rounded-2xl p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-semibold text-white">{p.label}</div>
                    <div className="text-xs text-slate-400">Adapter: {p.provider}{p.model ? ` · ${p.model}` : ""}</div>
                  </div>
                  <StatusBadge
                    variant={p.configured ? "ok" : "warn"}
                    label={p.configured ? "Configured" : "Needs Config"}
                  />
                </div>
                <div className="text-xs font-mono text-violet-300/90">
                  Env: {p.envVars.join(", ")}
                </div>
                <p className="text-xs text-slate-300/90 leading-relaxed">
                  <strong>Pricing / Notes:</strong> {p.costNote}
                </p>
                <p className="text-xs text-cyan-200/90 leading-relaxed">
                  <strong>₹0 Option:</strong> {p.freeOption}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="studio-card rounded-2xl p-5 space-y-3">
          <h2 className="font-bold text-white">API Usage Log</h2>
          {usage.length === 0 ? (
            <p className="text-xs text-slate-400">No paid API calls have been logged yet (₹0 spent).</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="text-slate-400 border-b border-[#252b54]">
                  <tr>
                    <th className="py-2 pr-4">Capability</th>
                    <th className="py-2 pr-4">Provider</th>
                    <th className="py-2 pr-4">Model</th>
                    <th className="py-2 pr-4">Units</th>
                    <th className="py-2 pr-4">Est. USD</th>
                    <th className="py-2">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1e2449]">
                  {usage.map((u) => (
                    <tr key={u.id}>
                      <td className="py-2 pr-4 uppercase text-violet-300 font-medium">{u.capability}</td>
                      <td className="py-2 pr-4 text-slate-200">{u.provider}</td>
                      <td className="py-2 pr-4 font-mono text-slate-400">{u.model || "—"}</td>
                      <td className="py-2 pr-4 tabular-nums">{u.units}</td>
                      <td className="py-2 pr-4 tabular-nums">${(u.estimatedCostUsd || 0).toFixed(4)}</td>
                      <td className="py-2 text-slate-400">{new Date(u.createdAt).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
