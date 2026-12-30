import { NextResponse } from "next/server";
import { canModifyProject, getSessionActor, projectForbiddenResponse } from "@/lib/auth";
import { runExportJob } from "@/lib/exportJob";
import { exportSchema } from "@/lib/schemas";
import { checkDailyQuota, checkRateLimit, FREE_TIER_LIMITS, getClientKey } from "@/lib/limits";
import { newId, readDb, writeDb } from "@/lib/store";

export async function POST(req: Request) {
  const actor = await getSessionActor();
  const rl = checkRateLimit({
    key: getClientKey(req, actor.id),
    scope: "export",
    limit: 4,
    windowMs: 60_000,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many export requests. Please wait ${rl.retryAfterSec}s.` },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }
  const body = await req.json();
  const parsed = exportSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid export request." }, { status: 400 });
  }
  const db = readDb();
  if (!actor.isOwner) {
    const quota = checkDailyQuota({ db, kind: "export", userId: actor.id });
    if (!quota.allowed) {
      return NextResponse.json({ error: quota.message, status: "limit_reached" }, { status: 429 });
    }
  }
  const project = db.projects.find((p) => p.id === parsed.data.projectId);
  if (!project) return NextResponse.json({ error: "Project not found." }, { status: 404 });
  if (!canModifyProject(actor, project)) return projectForbiddenResponse();
  if (!project.scenes.length) {
    return NextResponse.json({ error: "Add at least one scene before exporting." }, { status: 400 });
  }
  const effectiveResolution = actor.isOwner ? parsed.data.resolution : FREE_TIER_LIMITS.exportQuality;
  const totalDur = project.scenes.reduce((sum, s) => sum + Number(s.durationSec || 0), 0);
  if (!actor.isOwner && totalDur > FREE_TIER_LIMITS.maxVideoDurationSec) {
    return NextResponse.json(
      {
        error: `Free ₹0 Mode exports up to ${FREE_TIER_LIMITS.maxVideoDurationSec}s (this project is ${Math.round(totalDur)}s). Trim scenes to export.`,
        status: "limit_reached",
      },
      { status: 400 }
    );
  }

  const missingClips = project.scenes
    .filter((s) => !s.lipsyncVideoUrl && !s.videoUrl)
    .map((s) => s.title);

  if (missingClips.length && !parsed.data.allowStillFallback) {
    return NextResponse.json(
      {
        error: `Missing animated clips for: ${missingClips.join(", ")}. Upload/generate clips or enable still-image Ken Burns fallback.`,
        missingClips,
      },
      { status: 400 }
    );
  }

  const now = new Date().toISOString();
  const job = {
    id: newId("exp"),
    projectId: project.id,
    status: "queued" as const,
    resolution: effectiveResolution,
    aspectRatio: project.aspectRatio,
    includeFades: parsed.data.includeFades,
    allowStillFallback: parsed.data.allowStillFallback,
    shorts: parsed.data.shorts,
    progress: 0,
    createdAt: now,
    updatedAt: now,
  };
  db.exportJobs.unshift(job);
  writeDb(db);

  // Fire-and-forget async FFmpeg export
  void runExportJob(job.id);

  return NextResponse.json({ job }, { status: 202 });
}
