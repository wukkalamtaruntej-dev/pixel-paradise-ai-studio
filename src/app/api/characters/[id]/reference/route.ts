import { NextResponse } from "next/server";
import { saveUploadedFile } from "@/lib/storage";
import { readDb, writeDb } from "@/lib/store";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Missing image file." }, { status: 400 });
  }
  if (!file.type.startsWith("image/")) {
    return NextResponse.json({ error: "Only image files are allowed." }, { status: 400 });
  }
  const buffer = Buffer.from(await file.arrayBuffer());
  const saved = await saveUploadedFile({
    subdir: `characters/${id}`,
    originalName: file.name,
    buffer,
  });

  const db = readDb();
  const ch = db.characters.find((c) => c.id === id);
  if (!ch) return NextResponse.json({ error: "Character not found." }, { status: 404 });
  ch.referenceImageUrl = saved.url;
  writeDb(db);
  return NextResponse.json({ character: ch, url: saved.url });
}
