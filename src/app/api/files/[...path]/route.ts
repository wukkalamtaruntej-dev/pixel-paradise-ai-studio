import fs from "fs";
import path from "path";
import { NextResponse } from "next/server";
import { safeResolveDataPath } from "@/lib/storage";

const MIME: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".ogg": "audio/ogg",
  ".m4a": "audio/mp4",
};

export async function GET(
  _req: Request,
  context: { params: Promise<{ path: string[] }> }
) {
  const segments = (await context.params).path;
  const full = safeResolveDataPath(segments.join("/"));
  if (!full || !fs.existsSync(full) || !fs.statSync(full).isFile()) {
    return NextResponse.json({ error: "File not found." }, { status: 404 });
  }
  const ext = path.extname(full).toLowerCase();
  const data = fs.readFileSync(full);
  return new NextResponse(data, {
    headers: {
      "Content-Type": MIME[ext] || "application/octet-stream",
      "Cache-Control": "private, max-age=3600",
    },
  });
}
