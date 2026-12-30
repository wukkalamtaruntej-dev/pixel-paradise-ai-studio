import { NextResponse } from "next/server";
import { generateSceneImages } from "@/lib/providers/image";
import { NeedsConfigurationError } from "@/lib/providers/llm";
import { imageGenerateSchema } from "@/lib/schemas";
import { resolveAssetUrlToLocalPath, saveUploadedFile } from "@/lib/storage";
import { newId, readDb, writeDb } from "@/lib/store";
import { canModifyProject, getSessionActor, projectForbiddenResponse } from "@/lib/auth";
import { applySafetyToImagePrompt, checkContentSafety } from "@/lib/safety";
import { checkDailyQuota, checkRateLimit, getClientKey } from "@/lib/limits";

export async function POST(req: Request) {
  try {
    const actor = await getSessionActor();
    const rl = checkRateLimit({
      key: getClientKey(req, actor.id),
      scope: "images",
      limit: 6,
      windowMs: 60_000,
    });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: `Too many image requests. Please wait ${rl.retryAfterSec}s.` },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
      );
    }
    const body = await req.json();
    const parsed = imageGenerateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid image request." }, { status: 400 });
    }
    const safety = checkContentSafety(parsed.data.prompt);
    if (!safety.safe) {
      return NextResponse.json({ error: safety.reason, status: "blocked_safety" }, { status: 400 });
    }
    const db = readDb();
    if (!actor.isOwner) {
      const quota = checkDailyQuota({ db, kind: "image", userId: actor.id });
      if (!quota.allowed) {
        return NextResponse.json({ error: quota.message, status: "limit_reached" }, { status: 429 });
      }
    }
    const project = db.projects.find((p) => p.id === parsed.data.projectId);
    const scene = project?.scenes.find((s) => s.id === parsed.data.sceneId);
    if (!project || !scene) return NextResponse.json({ error: "Project or scene not found." }, { status: 404 });
    if (!canModifyProject(actor, project)) return projectForbiddenResponse();

    // Strictly use THIS project's own character design records (never leak unrelated global characters!)
    const projectChars = project.projectCharacters || [];
    const targetIds = parsed.data.characterIds.length ? parsed.data.characterIds : scene.characterIds;
    const chars = projectChars.filter((c) => targetIds.includes(c.id) && c.archetype !== "narrator");
    const refPaths = chars
      .map((c) => resolveAssetUrlToLocalPath(c.referenceImageUrl))
      .filter((p): p is string => Boolean(p));

    const env = project.environments?.find((e) => e.id === scene.environmentId);
    const vd = project.visualDirection;

    const charBlock = chars.length
      ? chars.map((c) => `${c.name}: ${c.appearance} (consistency=${c.consistencyReference || c.seed || c.id})`).join(" | ")
      : "";

    // Build prompt directly from the project's dynamic production plan (no hardcoded generic fallback!)
    const promptParts = [
      parsed.data.prompt?.trim() || scene.imagePrompt || scene.description,
      vd ? `Visual direction: ${vd.style}. Palette: ${vd.colorPalette.join(", ")}. Materials: ${vd.materialDirection}. Lighting: ${vd.lighting}. Atmosphere: ${vd.atmosphere}.` : "",
      env ? `Environment: ${env.name} — ${env.description}.` : "",
      charBlock ? `Characters (keep exact project consistency): ${charBlock}.` : "",
      scene.shotType ? `Shot type: ${scene.shotType}. Camera: ${scene.cameraDirection}.` : "",
      parsed.data.expression ? `Expression: ${parsed.data.expression}.` : "",
      scene.continuityNotes ? `Continuity: ${scene.continuityNotes}` : "",
    ].filter(Boolean);

    const rawPrompt = promptParts.join(" ");
    const rawNegative =
      scene.negativePrompt ||
      "flat 2D illustration, paper-cutout, static slideshow, inconsistent character, distorted face, extra limbs, random color changes, watermark";
    const { prompt: promptUsed, negativePrompt } = applySafetyToImagePrompt(rawPrompt, rawNegative);

    const result = await generateSceneImages({
      prompt: promptUsed,
      negativePrompt,
      aspectRatio: project.aspectRatio,
      variations: parsed.data.variations,
      referenceImagePaths: refPaths,
    });

    const urls: string[] = [];
    for (let i = 0; i < result.images.length; i++) {
      const img = result.images[i];
      const ext = img.mimeType.includes("jpeg") ? ".jpg" : ".png";
      const saved = await saveUploadedFile({
        subdir: `scenes/${project.id}`,
        originalName: `gen-${scene.id}-${i}${ext}`,
        buffer: img.buffer,
      });
      urls.push(saved.url);
    }

    scene.imageUrl = urls[0];
    scene.expression = parsed.data.expression;
    scene.imagePrompt = promptUsed;
    project.updatedAt = new Date().toISOString();
    db.apiUsage.unshift({
      id: newId("use"),
      projectId: project.id,
      capability: "image",
      provider: result.provider,
      model: result.model,
      units: urls.length,
      estimatedCostUsd: result.estimatedCostUsd,
      status: "success",
      createdAt: new Date().toISOString(),
    });
    const { runProductionQC } = await import("@/lib/productionPlanner");
    project.qcReport = runProductionQC(project);
    writeDb(db);
    return NextResponse.json({
      urls,
      project,
      promptUsed,
      provider: result.provider,
      model: result.model,
      notice: result.notice,
      consistencyNote:
        result.supportsReferences && refPaths.length
          ? `Conditioned on ${refPaths.length} project-scoped reference image(s).`
          : result.supportsReferences
            ? "No reference image attached yet; exact pixel-level character consistency cannot be guaranteed by text prompts alone."
            : `${result.provider} is text-to-image only (does not lock reference images).`,
    });
  } catch (err) {
    if (err instanceof NeedsConfigurationError) {
      return NextResponse.json(
        { status: "needs_configuration", error: err.message, envVars: err.envVars, provider: err.provider },
        { status: 503 }
      );
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Image generation failed." },
      { status: 500 }
    );
  }
}
