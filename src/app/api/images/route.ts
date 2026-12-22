import { NextResponse } from "next/server";
import { buildSceneImagePrompt } from "@/lib/prompts";
import { generateSceneImages } from "@/lib/providers/image";
import { NeedsConfigurationError } from "@/lib/providers/llm";
import { imageGenerateSchema } from "@/lib/schemas";
import { resolveAssetUrlToLocalPath, saveUploadedFile } from "@/lib/storage";
import { newId, readDb, writeDb } from "@/lib/store";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = imageGenerateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid image request." }, { status: 400 });
    }
    const db = readDb();
    const project = db.projects.find((p) => p.id === parsed.data.projectId);
    const scene = project?.scenes.find((s) => s.id === parsed.data.sceneId);
    if (!project || !scene) return NextResponse.json({ error: "Project or scene not found." }, { status: 404 });

    const chars = db.characters.filter((c) => parsed.data.characterIds.includes(c.id));
    const refPaths = chars
      .map((c) => resolveAssetUrlToLocalPath(c.referenceImageUrl))
      .filter((p): p is string => Boolean(p));

    const built = buildSceneImagePrompt({
      scene,
      characters: chars,
      visualStyle: project.visualStyle,
      expression: parsed.data.expression,
      userPrompt: parsed.data.prompt,
    });

    const result = await generateSceneImages({
      prompt: built.prompt,
      negativePrompt: built.negativePrompt,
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
        originalName: `gen-${i}${ext}`,
        buffer: img.buffer,
      });
      urls.push(saved.url);
    }

    scene.imageUrl = urls[0];
    scene.expression = parsed.data.expression;
    scene.characterIds = parsed.data.characterIds;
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
    writeDb(db);
    return NextResponse.json({ urls, project, promptUsed: built.prompt });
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
