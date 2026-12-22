import { NextResponse } from "next/server";
import { getProviderStatuses } from "@/lib/env";
import { readDb } from "@/lib/store";

export async function GET() {
  const db = readDb();
  const totalCostUsd = db.apiUsage.reduce((sum, e) => sum + (e.estimatedCostUsd || 0), 0);
  return NextResponse.json({
    providers: getProviderStatuses(),
    apiUsage: db.apiUsage.slice(0, 60),
    summary: {
      totalCalls: db.apiUsage.length,
      totalCostUsd: Number(totalCostUsd.toFixed(4)),
      projectsCount: db.projects.length,
      charactersCount: db.characters.length,
      audioTracksCount: db.audioTracks.length,
      exportsCount: db.exportJobs.length,
    },
  });
}
