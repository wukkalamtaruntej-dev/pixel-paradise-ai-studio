import fs from "fs";
import path from "path";
import { NextResponse } from "next/server";
import { safeResolveDataPath } from "@/lib/storage";
import { downloadCloudAsset } from "@/lib/supabase/persistence";

const MIME: Record<string, string> = {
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

export async function GET(
  _req: Request,
  context: { params: Promise<{ path: string[] }> }
) {
  const segments = (await context.params).path;
  const relPath = segments.join("/");
  const full = safeResolveDataPath(relPath);
  if (!full) {
    return NextResponse.json({ error: "Invalid file path." }, { status: 400 });
  }
  const ext = path.extname(full).toLowerCase();
  let data: Buffer | null = null;
  if (fs.existsSync(full) && fs.statSync(full).isFile()) {
    data = fs.readFileSync(full);
  } else {
    const cloudBuf = await downloadCloudAsset(relPath);
    if (cloudBuf) {
      data = cloudBuf;
      try {
        fs.mkdirSync(path.dirname(full), { recursive: true });
        fs.writeFileSync(full, cloudBuf);
      } catch {
        // serve even if local cache write fails
      }
    }
  }
  if (!data) {
    return NextResponse.json({ error: "File not found." }, { status: 404 });
  }
  return new NextResponse(new Uint8Array(data), {
    headers: {
      "Content-Type": MIME[ext] || "application/octet-stream",
      "Cache-Control": "private, max-age=3600",
    },
  });
}
