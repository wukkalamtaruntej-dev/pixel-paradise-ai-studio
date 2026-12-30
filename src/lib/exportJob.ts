import fs from "fs";
import path from "path";
import { concatSegments, getDimensions, renderSceneSegment } from "./ffmpeg";
import { getExportOutputPath } from "./storage";
import { readDb, writeDb } from "./store";

function cleanupStaleTempExports() {
  const exportsRoot = path.join(process.cwd(), "data", "exports");
  if (!fs.existsSync(exportsRoot)) return;
  const cutoff = Date.now() - 60 * 60 * 1000;
  try {
    for (const name of fs.readdirSync(exportsRoot)) {
      if (!name.startsWith("tmp-")) continue;
      const full = path.join(exportsRoot, name);
      const st = fs.statSync(full);
      if (st.isDirectory() && st.mtimeMs < cutoff) {
        fs.rmSync(full, { recursive: true, force: true });
      }
    }
  } catch {
    // non-fatal cleanup
  }
}

export async function runExportJob(exportJobId: string): Promise<void> {
  cleanupStaleTempExports();
  const db = readDb();
  const job = db.exportJobs.find((j) => j.id === exportJobId);
  if (!job) return;
  const project = db.projects.find((p) => p.id === job.projectId);
  if (!project) {
    job.status = "failed";
    job.errorMessage = "Project not found.";
    job.updatedAt = new Date().toISOString();
    writeDb(db);
    return;
  }

  const updateJob = (patch: Partial<typeof job>) => {
    const cur = readDb();
    const target = cur.exportJobs.find((j) => j.id === exportJobId);
    if (!target) return;
    Object.assign(target, patch, { updatedAt: new Date().toISOString() });
    writeDb(cur);
  };

  updateJob({ status: "running", progress: 5, errorMessage: undefined });

  const tmpDir = path.join(process.cwd(), "data", "exports", `tmp-${exportJobId}`);
  const segmentPaths: string[] = [];

  try {
    if (!project.scenes.length) {
      throw new Error("This project has no scenes to export.");
    }
    fs.mkdirSync(tmpDir, { recursive: true });
    const { w, h } = getDimensions(job.resolution, job.aspectRatio);

    for (let i = 0; i < project.scenes.length; i++) {
      const scene = project.scenes[i];
      const segPath = path.join(tmpDir, `seg-${String(i).padStart(3, "0")}.mp4`);
      await renderSceneSegment({
        scene,
        sceneIndex: i,
        totalScenes: project.scenes.length,
        outPath: segPath,
        w,
        h,
        includeFades: job.includeFades,
        allowStillFallback: job.allowStillFallback,
        audioTracks: db.audioTracks,
        shorts: job.shorts,
      });
      segmentPaths.push(segPath);
      const progress = Math.min(88, Math.round(10 + ((i + 1) / project.scenes.length) * 76));
      updateJob({ progress });
    }

    const { filePath, url } = getExportOutputPath(exportJobId);
    await concatSegments(segmentPaths, filePath);
    try {
      const mp4Buf = fs.readFileSync(filePath);
      const { uploadCloudAsset } = await import("./supabase/persistence");
      void uploadCloudAsset(`exports/${exportJobId}.mp4`, mp4Buf, "video/mp4");
    } catch {
      // keep local export even if cloud backup fails
    }

    updateJob({ status: "completed", progress: 100, outputUrl: url });
    const cur = readDb();
    const pTarget = cur.projects.find((p) => p.id === project.id);
    if (pTarget) {
      pTarget.status = "exported";
      pTarget.updatedAt = new Date().toISOString();
      writeDb(cur);
    }
  } catch (err) {
    updateJob({
      status: "failed",
      errorMessage: err instanceof Error ? err.message : "Export failed.",
    });
  } finally {
    if (fs.existsSync(tmpDir)) {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  }
}
