import { NextResponse } from "next/server";
import { getSessionActor, ownerForbiddenResponse } from "@/lib/auth";
import { getProviderStatuses } from "@/lib/env";
import { readDb } from "@/lib/store";

export async function GET() {
  const actor = await getSessionActor();
  if (!actor.isOwner) {
    return ownerForbiddenResponse();
  }

  const db = readDb();
  const totalCostUsd = db.apiUsage.reduce((sum, e) => sum + (e.estimatedCostUsd || 0), 0);
  const uniqueOwners = new Set(
    db.projects.map((p) => p.ownerEmail || p.ownerUserId).filter(Boolean)
  );

  return NextResponse.json(
    {
      owner: {
        name: actor.name,
        email: actor.email,
      },
      providers: getProviderStatuses(),
      apiUsage: db.apiUsage.slice(0, 60),
      allProjects: db.projects.map((p) => ({
        id: p.id,
        title: p.title,
        ownerEmail: p.ownerEmail || (p.isSample ? "Built-in Sample" : "Owner / Unassigned"),
        ownerName: p.ownerName || (p.isSample ? "Starter" : "Owner"),
        animationMode: p.animationMode || "2d",
        aspectRatio: p.aspectRatio,
        scenesCount: p.scenes.length,
        status: p.status,
        createdAt: p.createdAt,
        updatedAt: p.updatedAt,
      })),
      summary: {
        totalCalls: db.apiUsage.length,
        totalCostUsd: Number(totalCostUsd.toFixed(4)),
        projectsCount: db.projects.length,
        usersCount: uniqueOwners.size,
        charactersCount: db.characters.length,
        audioTracksCount: db.audioTracks.length,
        exportsCount: db.exportJobs.length,
      },
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
