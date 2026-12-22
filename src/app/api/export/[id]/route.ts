import { NextResponse } from "next/server";
import { readDb } from "@/lib/store";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const db = readDb();
  const job = db.exportJobs.find((j) => j.id === id);
  if (!job) return NextResponse.json({ error: "Export job not found." }, { status: 404 });
  return NextResponse.json({ job });
}
