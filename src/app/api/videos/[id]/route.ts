import { NextResponse } from "next/server";
import { canAccessProject, canModifyProject, getSessionActor, projectForbiddenResponse } from "@/lib/auth";
import { pollComfyVideoJob } from "@/lib/providers/comfyui";
import { pollLipSyncJob } from "@/lib/providers/lipsync";
import { pollVideoJob } from "@/lib/providers/video";
import { saveUploadedFile } from "@/lib/storage";
import { newId, readDb, writeDb } from "@/lib/store";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const actor = await getSessionActor();
  const { id } = await context.params;
  const db = readDb();
  const job = db.mediaJobs.find((j) => j.id === id);
  if (!job) return NextResponse.json({ error: "Job not found." }, { status: 404 });
  const ownerProject = db.projects.find((p) => p.id === job.projectId);
  if (ownerProject && !canAccessProject(actor, ownerProject)) return projectForbiddenResponse();

  if ((job.status === "queued" || job.status === "processing") && job.providerJobId) {
    try {
      const polled =
        job.kind === "lipsync"
          ? await pollLipSyncJob(job.providerJobId)
          : job.provider === "comfyui-colab-wan22"
            ? await pollComfyVideoJob(job.providerJobId)
            : await pollVideoJob(job.providerJobId);
      job.status = polled.status;
      job.updatedAt = new Date().toISOString();
      if (polled.status === "completed" && polled.outputUrl) {
        const res = await fetch(polled.outputUrl, { signal: AbortSignal.timeout(60000) });
        if (res.ok) {
          const buf = Buffer.from(await res.arrayBuffer());
          const saved = await saveUploadedFile({
            subdir: `videos/${job.projectId}`,
            originalName: `${job.id}.mp4`,
            buffer: buf,
          });
          job.outputUrl = saved.url;
          const proj = db.projects.find((p) => p.id === job.projectId);
          const scn = proj?.scenes.find((s) => s.id === job.sceneId);
          if (scn) {
            if (job.kind === "lipsync") scn.lipsyncVideoUrl = saved.url;
            else scn.videoUrl = saved.url;
          }
          db.apiUsage.unshift({
            id: newId("use"),
            projectId: job.projectId,
            capability: job.kind,
            provider: job.provider,
            units: job.durationSec,
            estimatedCostUsd: job.estimatedCostUsd || 0,
            status: "success",
            createdAt: new Date().toISOString(),
          });
        } else {
          job.status = "failed";
          job.errorMessage = `Video finished, but downloading the MP4 failed (HTTP ${res.status}).`;
        }
      } else if (polled.status === "failed") {
        job.errorMessage = polled.errorMessage;
      }
      writeDb(db);
    } catch (err) {
      return NextResponse.json({ job, pollWarning: err instanceof Error ? err.message : "Poll error" });
    }
  }
  return NextResponse.json({ job });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const actor = await getSessionActor();
  const { id } = await context.params;
  const db = readDb();
  const job = db.mediaJobs.find((j) => j.id === id);
  if (!job) return NextResponse.json({ error: "Job not found." }, { status: 404 });
  const ownerProject = db.projects.find((p) => p.id === job.projectId);
  if (ownerProject && !canModifyProject(actor, ownerProject)) return projectForbiddenResponse();

  if (job.status === "queued" || job.status === "processing") {
    job.status = "failed";
    job.errorMessage = "Canceled by user.";
    job.updatedAt = new Date().toISOString();
    writeDb(db);
  }
  return NextResponse.json({ canceled: true, job });
}
