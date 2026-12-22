import { NextResponse } from "next/server";
import { characterSchema } from "@/lib/schemas";
import { newId, readDb, writeDb } from "@/lib/store";

export async function GET() {
  const db = readDb();
  return NextResponse.json({ characters: db.characters });
}

export async function POST(req: Request) {
  const body = await req.json();
  const parsed = characterSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid character data.", issues: parsed.error.flatten() },
      { status: 400 }
    );
  }
  const db = readDb();
  const character = {
    id: newId("char"),
    ...parsed.data,
    createdAt: new Date().toISOString(),
  };
  db.characters.push(character);
  writeDb(db);
  return NextResponse.json({ character }, { status: 201 });
}
