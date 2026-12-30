import { NextResponse } from "next/server";
import { canModifyProject, getSessionActor, projectForbiddenResponse } from "@/lib/auth";
import { runExportJob } from "@/lib/exportJob";
import { checkDailyQuota, checkRateLimit, getClientKey } from "@/lib/limits";
import { readDb, writeDb } from "@/lib/store";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const actor = await getSessionActor();
  const rl = checkRateLimit({
    key: getClientKey(req, actor.id),
    scope: "export_retry",
    limit: 5,
    windowMs: 60_000,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many retry requests. Wait ${rl.retryAfterSec}s.` },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  const { id } = await context.params;
  const db = readDb();
  const job = db.exportJobs.find((j) => j.id === id);
  if (!job) return NextResponse.json({ error: "Export job not found." }, { status: 404 });

  const project = db.projects.find((p) => p.id === job.projectId);
  if (!project) return NextResponse.json({ error: "Project not found." }, { status: 404 });
  if (!canModifyProject(actor, project)) return projectForbiddenResponse();

  if (job.status === "running" || job.status === "queued") {
    return NextResponse.json({ error: "Export is already running." }, { status: 409 });
  }

  const quota = checkDailyQuota({ db, kind: "export", userId: actor.id });
  if (!quota.allowed) {
    return NextResponse.json({ error: quota.message, status: "limit_reached" }, { status: 429 });
  }

  job.status = "queued";
  job.progress = 0;
  job.errorMessage = undefined;
  job.updatedAt = new Date().toISOString();
  writeDb(db);

  void runExportJob(job.id);
  return NextResponse.json({ job }, { status: 202 });
}
