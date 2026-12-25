import { NextResponse } from "next/server";
import { canAccessProject, getSessionActor, projectForbiddenResponse } from "@/lib/auth";
import { readDb } from "@/lib/store";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const actor = await getSessionActor();
  const { id } = await context.params;
  const db = readDb();
  const job = db.exportJobs.find((j) => j.id === id);
  if (!job) return NextResponse.json({ error: "Export job not found." }, { status: 404 });
  const project = db.projects.find((p) => p.id === job.projectId);
  if (project && !canAccessProject(actor, project)) return projectForbiddenResponse();
  return NextResponse.json({ job });
}
