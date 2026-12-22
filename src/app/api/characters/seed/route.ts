import { NextResponse } from "next/server";
import { createStarterCharacters, readDb, writeDb } from "@/lib/store";

export async function POST() {
  const db = readDb();
  const starters = createStarterCharacters();
  let added = 0;
  for (const s of starters) {
    if (!db.characters.some((c) => c.name.toLowerCase() === s.name.toLowerCase())) {
      db.characters.push(s);
      added++;
    }
  }
  writeDb(db);
  return NextResponse.json({ added, characters: db.characters });
}
