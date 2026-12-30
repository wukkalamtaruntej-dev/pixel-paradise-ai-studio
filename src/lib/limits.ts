import type { StudioDatabase } from "@/types/studio";

export const FREE_TIER_LIMITS = {
  maxVideoDurationSec: 60,
  maxDailyProjects: 10,
  maxDailyImages: 15,
  maxDailyVideos: 5,
  maxDailyVoices: 30,
  maxDailyExports: 6,
  exportQuality: "720p" as const,
  watermarkNote: "No Pixel Paradise watermark on exported MP4s (free Pollinations images may show a small corner mark).",
  atLimitMessage:
    "Daily free quota resets at midnight UTC. Your existing projects, timeline edits, and downloads always stay available.",
} as const;

export const FREE_TIER_SUMMARY_ROWS = [
  { label: "Max Video Length", value: `${FREE_TIER_LIMITS.maxVideoDurationSec} seconds per film` },
  { label: "Daily Generations", value: `${FREE_TIER_LIMITS.maxDailyProjects} films · ${FREE_TIER_LIMITS.maxDailyImages} frames · ${FREE_TIER_LIMITS.maxDailyVoices} voice clips` },
  { label: "Export Quality", value: `${FREE_TIER_LIMITS.exportQuality} HD MP4 (H.264 + AAC)` },
  { label: "Watermark", value: "None on MP4 exports (free image fallback may include a tiny mark)" },
  { label: "When You Hit a Limit", value: "Wait until midnight UTC reset — editing & downloads stay open" },
];

type RateBucket = { count: number; resetAt: number };
const rateBuckets = new Map<string, RateBucket>();

export function getClientKey(req: Request, userId?: string | null): string {
  if (userId) return `u:${userId}`;
  const fwd = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return `ip:${fwd || "local"}`;
}

/**
 * Simple sliding fixed-window rate limiter for generation endpoints.
 */
export function checkRateLimit(params: {
  key: string;
  scope: string;
  limit: number;
  windowMs: number;
}): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const bucketKey = `${params.scope}:${params.key}`;
  const existing = rateBuckets.get(bucketKey);

  if (!existing || now >= existing.resetAt) {
    rateBuckets.set(bucketKey, { count: 1, resetAt: now + params.windowMs });
    // Prune occasional stale entries
    if (rateBuckets.size > 2000) {
      for (const [k, v] of rateBuckets) {
        if (now >= v.resetAt) rateBuckets.delete(k);
      }
    }
    return { allowed: true, retryAfterSec: 0 };
  }

  if (existing.count >= params.limit) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }

  existing.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}

function startOfUtcDayIso(): string {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())).toISOString();
}

export function checkDailyQuota(params: {
  db: StudioDatabase;
  kind: "project" | "image" | "video" | "voice" | "export";
  userId?: string | null;
}): { allowed: boolean; used: number; limit: number; message?: string } {
  const since = startOfUtcDayIso();
  const matchUser = (ownerId?: string) => !params.userId || !ownerId || ownerId === params.userId;

  if (params.kind === "project") {
    const used = params.db.projects.filter((p) => p.createdAt >= since && matchUser(p.ownerUserId)).length;
    const limit = FREE_TIER_LIMITS.maxDailyProjects;
    return used >= limit
      ? { allowed: false, used, limit, message: `Free-tier daily limit reached (${used}/${limit} projects today). Resets at midnight UTC.` }
      : { allowed: true, used, limit };
  }

  if (params.kind === "export") {
    const used = params.db.exportJobs.filter((j) => j.createdAt >= since).length;
    const limit = FREE_TIER_LIMITS.maxDailyExports;
    return used >= limit
      ? { allowed: false, used, limit, message: `Free-tier daily export limit reached (${used}/${limit} MP4 exports today). Resets at midnight UTC.` }
      : { allowed: true, used, limit };
  }

  const cap = params.kind === "voice" ? "tts" : params.kind;
  const used = params.db.apiUsage.filter((u) => u.capability === cap && u.createdAt >= since).length;
  const limit =
    params.kind === "image"
      ? FREE_TIER_LIMITS.maxDailyImages
      : params.kind === "video"
        ? FREE_TIER_LIMITS.maxDailyVideos
        : FREE_TIER_LIMITS.maxDailyVoices;

  return used >= limit
    ? { allowed: false, used, limit, message: `Free-tier daily ${params.kind} limit reached (${used}/${limit} today). Resets at midnight UTC.` }
    : { allowed: true, used, limit };
}
