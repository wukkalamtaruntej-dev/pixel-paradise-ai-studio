import fs from "fs";
import os from "os";
import path from "path";
import crypto from "crypto";

const DATA_ROOT = process.env.VERCEL
  ? path.join(os.tmpdir(), "pixel-paradise-data")
  : path.join(process.cwd(), "data");
export const UPLOADS_ROOT = path.join(DATA_ROOT, "uploads");
export const EXPORTS_ROOT = path.join(DATA_ROOT, "exports");

function ensureDir(dir: string) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

export function safeResolveDataPath(relativeUrlPath: string): string | null {
  const clean = path.normalize(relativeUrlPath).replace(/^(\.\.(\/|\\|$))+/, "");
  const full = path.join(DATA_ROOT, clean);
  if (!full.startsWith(DATA_ROOT + path.sep)) return null;
  return full;
}

export async function saveUploadedFile(params: {
  subdir: string;
  originalName: string;
  buffer: Buffer;
}): Promise<{ url: string; filePath: string }> {
  const ext = path.extname(params.originalName).toLowerCase().replace(/[^a-z0-9.]/g, "") || ".bin";
  const safeSubdir = params.subdir.replace(/[^a-z0-9/_-]/gi, "");
  const targetDir = path.join(UPLOADS_ROOT, safeSubdir);
  ensureDir(targetDir);
  const fileName = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}${ext}`;
  const filePath = path.join(targetDir, fileName);
  fs.writeFileSync(filePath, params.buffer);
  const url = `/api/files/uploads/${safeSubdir}/${fileName}`;
  return { url, filePath };
}

export function resolveAssetUrlToLocalPath(assetUrl?: string): string | null {
  if (!assetUrl) return null;
  if (assetUrl.startsWith("/demo/")) {
    const clean = path.normalize(assetUrl.slice(1)).replace(/^(\.\.(\/|\\|$))+/, "");
    const full = path.join(process.cwd(), "public", clean);
    return fs.existsSync(full) ? full : null;
  }
  if (assetUrl.startsWith("/api/files/")) {
    const rel = assetUrl.slice("/api/files/".length);
    const full = safeResolveDataPath(rel);
    return full && fs.existsSync(full) ? full : null;
  }
  return null;
}

export function getExportOutputPath(exportId: string): { filePath: string; url: string } {
  ensureDir(EXPORTS_ROOT);
  const fileName = `${exportId}.mp4`;
  return {
    filePath: path.join(EXPORTS_ROOT, fileName),
    url: `/api/files/exports/${fileName}`,
  };
}
