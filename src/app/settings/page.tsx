"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Activity,
  Crown,
  DollarSign,
  ExternalLink,
  KeyRound,
  Lock,
  ShieldCheck,
  Trash2,
  Users,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { StatusBadge } from "@/components/StatusBadge";
import type { ProviderStatus } from "@/lib/env";
import type { ApiUsageEntry } from "@/types/studio";

interface AdminProjectRow {
  id: string;
  title: string;
  ownerEmail: string;
  ownerName: string;
  animationMode: string;
  aspectRatio: string;
  scenesCount: number;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export default function SettingsPage() {
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);
  const [ownerInfo, setOwnerInfo] = useState<{ name: string; email: string | null } | null>(null);
  const [providers, setProviders] = useState<ProviderStatus[]>([]);
  const [usage, setUsage] = useState<ApiUsageEntry[]>([]);
  const [allProjects, setAllProjects] = useState<AdminProjectRow[]>([]);
  const [summary, setSummary] = useState({
    totalCalls: 0,
    totalCostUsd: 0,
    projectsCount: 0,
    usersCount: 0,
  });
  const [gpuUrlInput, setGpuUrlInput] = useState("");
  const [gpuStatus, setGpuStatus] = useState<{
    configured: boolean;
    reachable: boolean;
    baseUrl?: string;
    gpuName?: string;
    vramGb?: number;
    note?: string;
    colabNotebookUrl?: string;
    syncToken?: string;
    syncTokenFromEnv?: boolean;
  } | null>(null);
  const [gpuBusy, setGpuBusy] = useState(false);
  const [gpuMsg, setGpuMsg] = useState("");

  const loadWorker = async () => {
    try {
      const r = await fetch("/api/settings/worker", { cache: "no-store" });
      if (!r.ok) return;
      const d = await r.json();
      setGpuStatus(d);
      if (d.baseUrl) setGpuUrlInput(d.baseUrl);
    } catch {
      // ignore transient error
    }
  };

  const connectFreeGpu = async () => {
    if (!gpuUrlInput.trim()) return;
    setGpuBusy(true);
    setGpuMsg("");
    try {
      const r = await fetch("/api/settings/worker", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: gpuUrlInput.trim() }),
      });
      const d = await r.json();
      if (!r.ok) {
        setGpuMsg(`❌ ${d.error || "Could not connect to Colab GPU."}`);
        return;
      }
      setGpuStatus(d);
      setGpuMsg(`✅ Connected! ${d.note || "Free GPU ready for 3D video generation."}`);
      await loadSettings();
    } catch {
      setGpuMsg("❌ Network error while testing the Colab link.");
    } finally {
      setGpuBusy(false);
    }
  };

  const disconnectFreeGpu = async () => {
    setGpuBusy(true);
    setGpuMsg("");
    try {
      const r = await fetch("/api/settings/worker", { method: "DELETE" });
      const d = await r.json();
      setGpuUrlInput("");
      setGpuMsg(d.note || "Disconnected.");
      await loadWorker();
      await loadSettings();
    } finally {
      setGpuBusy(false);
    }
  };

  const loadSettings = async () => {
    setLoading(true);
    try {
      const r = await fetch("/api/settings", { cache: "no-store" });
      if (r.status === 401 || r.status === 403) {
        setForbidden(true);
        return;
      }
      const d = await r.json();
      setOwnerInfo(d.owner || null);
      setProviders(d.providers || []);
      setUsage(d.apiUsage || []);
      setAllProjects(d.allProjects || []);
      setSummary(
        d.summary || { totalCalls: 0, totalCostUsd: 0, projectsCount: 0, usersCount: 0 }
      );
      setForbidden(false);
      void loadWorker();
    } catch {
      setForbidden(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadSettings();
  }, []);

  const handleDeleteProject = async (id: string, title: string) => {
    if (!confirm(`Delete "${title}" permanently?`)) return;
    const res = await fetch(`/api/projects/${id}`, { method: "DELETE" });
    if (res.ok) {
      setAllProjects((prev) => prev.filter((p) => p.id !== id));
    }
  };

  if (loading) {
    return (
      <AppShell>
        <div className="py-16 text-center text-sm text-slate-400">Checking owner permissions...</div>
      </AppShell>
    );
  }

  if (forbidden) {
    return (
      <AppShell>
        <div className="max-w-lg mx-auto my-12 studio-card rounded-2xl p-8 text-center space-y-4 border border-amber-500/30">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-amber-500/15 border border-amber-400/35 flex items-center justify-center">
            <Lock className="w-6 h-6 text-amber-300" />
          </div>
          <h1 className="text-xl font-extrabold text-white">Owner Access Only</h1>
          <p className="text-sm text-slate-300 leading-relaxed">
            API configuration, provider status, billing usage, and all-user project management are restricted to the <strong>Pixel Paradise owner account</strong>.
          </p>
          <div className="flex flex-wrap justify-center gap-2 pt-2">
            <Link href="/dashboard" className="studio-btn-primary text-xs py-2 px-4">
              Go to My Projects
            </Link>
            <Link href="/login" className="studio-btn-secondary text-xs py-2 px-4">
              Switch Account
            </Link>
          </div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-400/40 text-amber-200 mb-2">
              <Crown className="w-3.5 h-3.5" /> Owner Admin Panel
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
              Settings, API Keys &amp; All Projects
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Signed in as <strong>{ownerInfo?.name}</strong>{ownerInfo?.email ? ` (${ownerInfo.email})` : ""}. Only owner accounts can view or access this page.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="studio-card rounded-2xl p-4 flex items-center justify-between">
            <div>
              <div className="text-xs text-slate-400">Total Projects (All Users)</div>
              <div className="text-2xl font-bold text-white mt-1 tabular-nums">{summary.projectsCount}</div>
            </div>
            <ShieldCheck className="w-6 h-6 text-amber-300" />
          </div>
          <div className="studio-card rounded-2xl p-4 flex items-center justify-between">
            <div>
              <div className="text-xs text-slate-400">Active Creators</div>
              <div className="text-2xl font-bold text-white mt-1 tabular-nums">{summary.usersCount}</div>
            </div>
            <Users className="w-6 h-6 text-fuchsia-300" />
          </div>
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
        </div>

        {/* Free Colab GPU Worker (Owner Only) */}
        <section className="studio-card rounded-2xl p-5 space-y-3 border border-emerald-500/30 bg-emerald-950/10">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-bold text-white flex items-center gap-2">
                ⚡ Free 3D Video GPU (Google Colab — ₹0)
              </h2>
              <p className="text-xs text-slate-300 mt-0.5">
                Paste the blue <code className="text-emerald-300">trycloudflare.com</code> link from Step 5 of Colab. Your Studio&apos;s{" "}
                <strong>Generate 3D Video</strong> button will render real moving 3D clips automatically — no Render redeploy needed!
              </p>
            </div>
            <div className="flex items-center gap-2">
              <StatusBadge
                variant={gpuStatus?.reachable ? "ok" : "info"}
                label={gpuStatus?.reachable ? `Connected${gpuStatus.gpuName ? ` · ${gpuStatus.gpuName}` : ""}` : "Not Connected"}
              />
              <a
                href={gpuStatus?.colabNotebookUrl || "https://colab.research.google.com/github/wukkalamtaruntej-dev/pixel-paradise-ai-studio/blob/main/notebooks/pixel_paradise_free_3d_colab.ipynb"}
                target="_blank"
                rel="noreferrer"
                className="studio-btn-secondary text-xs py-1.5 px-3"
              >
                <ExternalLink className="w-3.5 h-3.5" /> Open Colab
              </a>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="url"
              value={gpuUrlInput}
              onChange={(e) => setGpuUrlInput(e.target.value)}
              placeholder="https://something-random.trycloudflare.com"
              className="studio-input flex-1 text-xs font-mono"
            />
            <button
              type="button"
              disabled={gpuBusy || !gpuUrlInput.trim()}
              onClick={() => void connectFreeGpu()}
              className="studio-btn-primary text-xs py-2 px-4 whitespace-nowrap"
            >
              {gpuBusy ? "Checking..." : "Test & Connect"}
            </button>
            {gpuStatus?.configured && (
              <button
                type="button"
                disabled={gpuBusy}
                onClick={() => void disconnectFreeGpu()}
                className="studio-btn-secondary text-xs py-2 px-3 whitespace-nowrap"
              >
                Disconnect
              </button>
            )}
          </div>

          {(gpuMsg || gpuStatus?.note) && (
            <p className="text-xs text-slate-300">{gpuMsg || gpuStatus?.note}</p>
          )}

          {gpuStatus?.syncToken && (
            <div className="rounded-xl border border-[#2a3363] bg-[#0b1026] p-3 space-y-1.5">
              <div className="text-[11px] font-semibold text-emerald-200">
                Zero Copy-Paste Auto-Connect Token (optional)
              </div>
              <p className="text-[11px] text-slate-400">
                Save this once in Colab&apos;s left bar <strong>🔑 Secrets</strong> as{" "}
                <code className="text-cyan-300">PP_SYNC_TOKEN</code> (enable Notebook access). Then every{" "}
                <strong>Runtime → Run all</strong> connects straight to your app automatically!
              </p>
              <div className="flex items-center gap-2">
                <input
                  readOnly
                  value={gpuStatus.syncToken}
                  className="studio-input flex-1 text-[11px] font-mono text-slate-200"
                />
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(gpuStatus.syncToken || "");
                      setGpuMsg("✅ Copied auto-sync token! Paste into Colab 🔑 Secrets as PP_SYNC_TOKEN.");
                    } catch {
                      setGpuMsg("Select the token box and copy manually (Ctrl+C).");
                    }
                  }}
                  className="studio-btn-secondary text-[11px] py-1.5 px-3 whitespace-nowrap"
                >
                  Copy Token
                </button>
                {!gpuStatus.syncTokenFromEnv && (
                  <button
                    type="button"
                    disabled={gpuBusy}
                    onClick={async () => {
                      setGpuBusy(true);
                      try {
                        const r = await fetch("/api/settings/worker", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ rotateToken: true }),
                        });
                        const d = await r.json();
                        if (r.ok && d.syncToken) {
                          setGpuStatus((prev) => (prev ? { ...prev, syncToken: d.syncToken } : prev));
                          setGpuMsg("✅ Generated a fresh auto-sync token.");
                        }
                      } finally {
                        setGpuBusy(false);
                      }
                    }}
                    className="studio-btn-secondary text-[11px] py-1.5 px-3 whitespace-nowrap"
                  >
                    Rotate
                  </button>
                )}
              </div>
            </div>
          )}
        </section>

        {/* Free Watermark-Free FLUX Images Guide */}
        <section className="studio-card rounded-2xl p-5 space-y-2 border border-cyan-500/30 bg-cyan-950/10">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-bold text-white text-sm">
                🎨 Upgrade to Free Watermark-Free 3D Images (Cloudflare FLUX — ₹0, No Card)
              </h2>
              <p className="text-xs text-slate-300 mt-0.5">
                Already built into your app! Right now Pollinations has a 45-second wait &amp; small watermark. Switching to Cloudflare Workers AI free tier removes both (10,000 free neurons/day).
              </p>
            </div>
            <StatusBadge
              variant={providers.find((p) => p.capability === "image")?.provider === "cloudflare-workers-ai" ? "ok" : "info"}
              label={
                providers.find((p) => p.capability === "image")?.provider === "cloudflare-workers-ai"
                  ? "Cloudflare Active"
                  : "Using Pollinations (Free)"
              }
            />
          </div>
          <ol className="text-xs text-slate-300 list-decimal list-inside space-y-1">
            <li>Create a free account at <a href="https://dash.cloudflare.com" target="_blank" rel="noreferrer" className="text-cyan-300 underline">dash.cloudflare.com</a> (no card required) and copy your <strong>Account ID</strong>.</li>
            <li>Go to <strong>My Profile → API Tokens → Create Token</strong> using the <strong>Workers AI</strong> template.</li>
            <li>In <strong>Render → Environment</strong>, add <code className="text-violet-300">CLOUDFLARE_ACCOUNT_ID</code> and <code className="text-violet-300">CLOUDFLARE_API_TOKEN</code>, then save.</li>
          </ol>
        </section>

        {/* All Users' Projects (Owner Only) */}
        <section className="studio-card rounded-2xl p-5 space-y-3">
          <h2 className="font-bold text-white flex items-center gap-2">
            <Users className="w-4 h-4 text-amber-300" /> All Projects Across Users ({allProjects.length})
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="text-slate-400 border-b border-[#252b54]">
                <tr>
                  <th className="py-2 pr-4">Project</th>
                  <th className="py-2 pr-4">Creator / Owner</th>
                  <th className="py-2 pr-4">Mode</th>
                  <th className="py-2 pr-4">Scenes</th>
                  <th className="py-2 pr-4">Updated</th>
                  <th className="py-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1e2449]">
                {allProjects.map((p) => (
                  <tr key={p.id}>
                    <td className="py-2.5 pr-4 font-semibold text-white">{p.title}</td>
                    <td className="py-2.5 pr-4 text-slate-300">{p.ownerEmail}</td>
                    <td className="py-2.5 pr-4 uppercase text-violet-300">{p.animationMode} · {p.aspectRatio}</td>
                    <td className="py-2.5 pr-4 tabular-nums">{p.scenesCount}</td>
                    <td className="py-2.5 pr-4 text-slate-400">{new Date(p.updatedAt).toLocaleDateString()}</td>
                    <td className="py-2.5 text-right whitespace-nowrap">
                      <Link
                        href={`/studio/${p.id}`}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-violet-600/25 hover:bg-violet-600/45 text-violet-200 mr-1.5"
                      >
                        <ExternalLink className="w-3 h-3" /> Open
                      </Link>
                      <button
                        type="button"
                        onClick={() => void handleDeleteProject(p.id, p.title)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-rose-500/15 hover:bg-rose-500/35 text-rose-200"
                      >
                        <Trash2 className="w-3 h-3" /> Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h2 className="font-bold text-white flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-violet-300" /> Provider Configuration Status
            </h2>
            <a
              href="https://aistudio.google.com/apikey"
              target="_blank"
              rel="noreferrer"
              className="text-xs font-semibold text-violet-300 hover:text-violet-200 underline"
            >
              Get a free Gemini Story AI key →
            </a>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {providers.map((p) => (
              <div key={p.capability} className="studio-card rounded-2xl p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-semibold text-white">{p.label}</div>
                    <div className="text-xs text-slate-400">Adapter: {p.provider}{p.model ? ` · ${p.model}` : ""}</div>
                  </div>
                  <StatusBadge
                    variant={p.configured ? "ok" : "info"}
                    label={p.configured ? "Active" : "Optional (₹0 Ready)"}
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
