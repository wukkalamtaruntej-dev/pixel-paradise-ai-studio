import { NextResponse } from "next/server";
import type { AudioCategory } from "@/types/studio";
import { saveUploadedFile } from "@/lib/storage";
import { newId, readDb, writeDb } from "@/lib/store";

const VALID_CATEGORIES: AudioCategory[] = [
  "jungle_ambience",
  "birds_chirping",
  "footsteps",
  "funny_sounds",
  "magical_effects",
  "happy_music",
  "sad_music",
  "suspense_music",
];

export async function GET() {
  const db = readDb();
  return NextResponse.json({ tracks: db.audioTracks });
}

export async function POST(req: Request) {
  const form = await req.formData();
  const file = form.get("file");
  const title = String(form.get("title") || "").trim();
  const category = String(form.get("category") || "happy_music") as AudioCategory;
  const source = String(form.get("source") || "").trim();
  const license = String(form.get("license") || "").trim();

  if (!(file instanceof File) || !file.type.startsWith("audio/")) {
    return NextResponse.json({ error: "Upload a valid audio file (MP3/WAV/OGG)." }, { status: 400 });
  }
  if (!title || !source || !license) {
    return NextResponse.json(
      { error: "Title, source, and licence are required so all audio stays properly licensed." },
      { status: 400 }
    );
  }
  if (!VALID_CATEGORIES.includes(category)) {
    return NextResponse.json({ error: "Invalid audio category." }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const saved = await saveUploadedFile({
    subdir: "library",
    originalName: file.name,
    buffer,
  });

  const db = readDb();
  const track = {
    id: newId("aud"),
    title,
    category,
    source,
    license,
    url: saved.url,
    createdAt: new Date().toISOString(),
  };
  db.audioTracks.unshift(track);
  writeDb(db);
  return NextResponse.json({ track }, { status: 201 });
}

export async function DELETE(req: Request) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });
  const db = readDb();
  db.audioTracks = db.audioTracks.filter((t) => t.id !== id);
  writeDb(db);
  return NextResponse.json({ ok: true });
}
