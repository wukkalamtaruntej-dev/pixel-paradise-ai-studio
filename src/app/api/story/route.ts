import { NextResponse } from "next/server";
import { canModifyProject, getSessionActor, projectForbiddenResponse } from "@/lib/auth";
import { pickDemoBackdrop, splitScriptLocally } from "@/lib/prompts";
import { generateStoryWithLLM, NeedsConfigurationError } from "@/lib/providers/llm";
import { storyGenerateSchema } from "@/lib/schemas";
import { checkContentSafety } from "@/lib/safety";
import { newId, readDb, writeDb } from "@/lib/store";

export async function POST(req: Request) {
  try {
    const actor = await getSessionActor();
    const body = await req.json();
    const parsed = storyGenerateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid story request.", issues: parsed.error.flatten() },
        { status: 400 }
      );
    }
    const safety = checkContentSafety(parsed.data.title, parsed.data.rawScript, parsed.data.moral);
    if (!safety.safe) {
      return NextResponse.json(
        { status: "blocked_safety", error: safety.reason || "Unsafe content blocked." },
        { status: 400 }
      );
    }
    const db = readDb();
    const project = db.projects.find((p) => p.id === parsed.data.projectId);
    if (!project) return NextResponse.json({ error: "Project not found." }, { status: 404 });
    if (!canModifyProject(actor, project)) return projectForbiddenResponse();

    const selectedChars = db.characters.filter((c) => parsed.data.characterIds.includes(c.id));
    project.characterIds = parsed.data.characterIds;
    project.language = parsed.data.language;

    if (parsed.data.mode === "local_split") {
      const scenes = splitScriptLocally({
        rawScript: parsed.data.rawScript,
        title: parsed.data.title,
        characters: selectedChars,
        durationSec: parsed.data.durationSec,
      });
      project.scenes = scenes;
      project.script = {
        title: parsed.data.title,
        audience: parsed.data.audience,
        durationSec: parsed.data.durationSec,
        genre: parsed.data.genre,
        moral: parsed.data.moral,
        summary: `Parsed from your script into ${scenes.length} scene(s) using ₹0 local Smart Script Splitter.`,
        rawText: parsed.data.rawScript,
        updatedAt: new Date().toISOString(),
      };
      project.status = "scripted";
      project.updatedAt = new Date().toISOString();
      // Ensure voice settings exist for all speakers
      const speakers = new Set(scenes.flatMap((s) => s.dialogues.map((d) => d.speaker)));
      for (const sp of speakers) {
        if (!project.voiceSettings.some((v) => v.speaker === sp)) {
          const ch = selectedChars.find((c) => c.name.toUpperCase() === sp.toUpperCase());
          project.voiceSettings.push({
            speaker: sp,
            voiceType: ch?.voiceType || (sp === "NARRATOR" ? "friendly_narrator" : "cute_child"),
            speed: 1.0,
            pitch: 0,
          });
        }
      }
      writeDb(db);
      return NextResponse.json({ project, mode: "local_split" });
    }

    // Real AI generation via LLM adapter
    const generated = await generateStoryWithLLM({
      title: parsed.data.title,
      audience: parsed.data.audience,
      durationSec: parsed.data.durationSec,
      language: parsed.data.language,
      genre: parsed.data.genre,
      moral: parsed.data.moral,
      visualStyle: project.visualStyle,
      characters: selectedChars,
      userNotes: parsed.data.rawScript,
    });

    project.scenes = generated.scenes.map((sc, idx) => ({
      id: newId("scn"),
      position: idx,
      title: sc.title || `Scene ${idx + 1}`,
      description: sc.description,
      background: sc.background,
      cameraDirection: sc.cameraDirection,
      sfxSuggestion: sc.sfxSuggestion,
      durationSec: Math.max(3, Math.min(15, Number(sc.durationSec) || 6)),
      expression: sc.expression || "friendly",
      characterIds: selectedChars.map((c) => c.id),
      imageUrl: pickDemoBackdrop(`${sc.description} ${sc.background}`, idx),
      musicVolume: 0.25,
      sfxVolume: 0.6,
      sfxStartSec: 0,
      dialogues: sc.dialogues.map((d) => {
        const ch = selectedChars.find((c) => c.name.toUpperCase() === d.speaker.toUpperCase());
        return {
          id: newId("dlg"),
          speaker: d.speaker.toUpperCase(),
          characterId: ch?.id,
          text: d.text,
          emotion: d.emotion || "friendly",
        };
      }),
    }));

    project.script = {
      title: parsed.data.title,
      audience: parsed.data.audience,
      durationSec: parsed.data.durationSec,
      genre: parsed.data.genre,
      moral: parsed.data.moral,
      summary: generated.summary,
      rawText: generated.rawText,
      updatedAt: new Date().toISOString(),
    };
    project.status = "scripted";
    project.updatedAt = new Date().toISOString();

    db.apiUsage.unshift({
      id: newId("use"),
      projectId: project.id,
      capability: "llm",
      provider: generated.provider,
      model: generated.model,
      units: 1,
      estimatedCostUsd: 0,
      status: "success",
      note: `Generated ${project.scenes.length} scenes`,
      createdAt: new Date().toISOString(),
    });
    writeDb(db);
    return NextResponse.json({ project, mode: "ai" });
  } catch (err) {
    if (err instanceof NeedsConfigurationError) {
      return NextResponse.json(
        { status: "needs_configuration", error: err.message, envVars: err.envVars, provider: err.provider },
        { status: 503 }
      );
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Story generation failed." },
      { status: 500 }
    );
  }
}
