import fs from "fs";
import os from "os";
import path from "path";
import crypto from "crypto";
import { uploadCloudAsset } from "@/lib/supabase/persistence";

const MIME_BY_EXT: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mov": "video/quicktime",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".ogg": "audio/ogg",
  ".m4a": "audio/mp4",
};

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
  const relPath = `uploads/${safeSubdir}/${fileName}`;
  void uploadCloudAsset(relPath, params.buffer, MIME_BY_EXT[ext] || "application/octet-stream");
  const url = `/api/files/${relPath}`;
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
