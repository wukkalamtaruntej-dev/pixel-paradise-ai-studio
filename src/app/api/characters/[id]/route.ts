import { NextResponse } from "next/server";
import { characterSchema } from "@/lib/schemas";
import { readDb, writeDb } from "@/lib/store";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const body = await req.json();
  const parsed = characterSchema.partial().safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid update." }, { status: 400 });
  }
  const db = readDb();
  const ch = db.characters.find((c) => c.id === id);
  if (!ch) return NextResponse.json({ error: "Character not found." }, { status: 404 });
  Object.assign(ch, parsed.data);
  writeDb(db);
  return NextResponse.json({ character: ch });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const db = readDb();
  db.characters = db.characters.filter((c) => c.id !== id);
  writeDb(db);
  return NextResponse.json({ ok: true });
}
