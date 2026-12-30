import { NextResponse } from "next/server";
import { canModifyProject, getSessionActor, projectForbiddenResponse } from "@/lib/auth";
import { generateSceneImages } from "@/lib/providers/image";
import { NeedsConfigurationError } from "@/lib/providers/llm";
import { SAFE_NEGATIVE_PROMPT, SAFE_PROMPT_SUFFIX, checkContentSafety } from "@/lib/safety";
import { saveUploadedFile } from "@/lib/storage";
import { readDb, writeDb } from "@/lib/store";

/**
 * Generates a 3-angle Character Turnaround Sheet (front, 3/4, profile) for a project's
 * auto-detected character using the configured image provider (Cloudflare FLUX free tier,
 * Gemini, or Pollinations fallback). Keeps character appearance consistent across shots.
 */
export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string; charId: string }> }
) {
  try {
    const actor = await getSessionActor();
    const { id, charId } = await context.params;
    const db = readDb();
    const project = db.projects.find((p) => p.id === id);
    if (!project) return NextResponse.json({ error: "Project not found." }, { status: 404 });
    if (!canModifyProject(actor, project)) return projectForbiddenResponse();

    const ch = project.projectCharacters?.find((c) => c.id === charId);
    if (!ch) return NextResponse.json({ error: "Character not found in this project." }, { status: 404 });

    const safety = checkContentSafety(`${ch.name} ${ch.appearance} ${ch.clothing}`);
    if (!safety.safe) {
      return NextResponse.json({ error: safety.reason, status: "blocked_safety" }, { status: 400 });
    }

    const styleDesc =
      project.animationMode === "2d"
        ? "Clean modern 2D illustrated character sheet"
        : project.visualDirection?.style || "Stylized 3D cinematic animated movie character sheet";

    const prompt = [
      `Character turnaround reference sheet showing 3 clean full-body views side-by-side (front view, three-quarter view, side profile) of the EXACT SAME character:`,
      `${ch.name}, ${ch.species}.`,
      ch.appearance || ch.description,
      ch.clothing ? `Outfit & colors: ${ch.clothing}.` : "",
      `Style: ${styleDesc}.`,
      `Clean neutral soft studio backdrop, even rim lighting, consistent proportions and colors across all 3 views, no text labels, ${SAFE_PROMPT_SUFFIX}.`,
    ]
      .filter(Boolean)
      .join(" ");

    const result = await generateSceneImages({
      prompt,
      negativePrompt: SAFE_NEGATIVE_PROMPT,
      aspectRatio: "16:9",
      variations: 1,
      referenceImagePaths: [],
    });

    const first = result.images[0];
    if (!first) throw new Error("Image provider returned no turnaround sheet.");
    const ext = first.mimeType.includes("png") ? "png" : "jpg";
    const saved = await saveUploadedFile({
      subdir: `characters/${project.id}`,
      originalName: `turnaround-${ch.id}.${ext}`,
      buffer: first.buffer,
    });

    ch.referenceImageUrl = saved.url;
    project.updatedAt = new Date().toISOString();
    writeDb(db);

    return NextResponse.json({
      project,
      character: ch,
      url: saved.url,
      provider: result.provider,
      notice: `Generated 3-angle turnaround sheet for ${ch.name} (${result.provider})!`,
    });
  } catch (err) {
    if (err instanceof NeedsConfigurationError) {
      return NextResponse.json(
        { status: "needs_configuration", error: err.message, envVars: err.envVars },
        { status: 503 }
      );
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Turnaround generation failed." },
      { status: 500 }
    );
  }
}
