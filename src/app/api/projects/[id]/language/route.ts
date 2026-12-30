import { NextResponse } from "next/server";
import { canModifyProject, getSessionActor, projectForbiddenResponse } from "@/lib/auth";
import { readDb, writeDb } from "@/lib/store";
import type { LanguageCode } from "@/types/studio";

const VALID_LANGS: LanguageCode[] = ["english", "telugu", "english_telugu", "other"];

function extractJson(raw: string): unknown {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start >= 0 && end > start) {
    return JSON.parse(cleaned.slice(start, end + 1));
  }
  return JSON.parse(cleaned);
}

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const actor = await getSessionActor();
    const { id } = await context.params;
    const body = (await req.json().catch(() => ({}))) as { language?: LanguageCode };
    const targetLang = body?.language;

    if (!targetLang || !VALID_LANGS.includes(targetLang)) {
      return NextResponse.json({ error: "Choose English, Telugu, or English + Telugu." }, { status: 400 });
    }

    const db = readDb();
    const project = db.projects.find((p) => p.id === id);
    if (!project) return NextResponse.json({ error: "Project not found." }, { status: 404 });
    if (!canModifyProject(actor, project)) return projectForbiddenResponse();

    const apiKey = process.env.LLM_API_KEY?.trim();
    const model = process.env.LLM_MODEL?.trim() || "gemini-2.5-flash";
    if (!apiKey) {
      return NextResponse.json(
        {
          status: "needs_configuration",
          error: "Set LLM_API_KEY in Render → Environment to auto-translate all scenes.",
        },
        { status: 503 }
      );
    }

    const rule =
      targetLang === "telugu"
        ? "Convert project_title, summary, and EVERY scene's spoken line strictly into fluent, natural Telugu script (తెలుగు). If a scene line looks like a visual stage direction (e.g. 'Show an underground cutaway...'), rewrite it into a natural spoken Telugu narration explaining what the viewer sees. Do NOT leave ANY scene in English."
        : targetLang === "english_telugu"
          ? "Convert project_title, summary, and EVERY scene's spoken line consistently into bilingual format: English first, followed by its Telugu translation in parentheses, e.g. 'Roots absorb water from the soil. (వేర్లు నేల నుండి నీటిని పీల్చుకుంటాయి.)'. Apply this exact same format to EVERY scene."
          : "Convert project_title, summary, and EVERY scene's spoken line strictly into natural, clear English. If a scene line looks like a visual stage direction, rewrite it into a natural spoken English narration.";

    const inputScenes = project.scenes.map((s) => ({
      scene_id: s.id,
      action: s.action || s.description,
      current_line: s.subtitleText || s.narration || s.dialogues?.[0]?.text || s.description,
      speaker: s.dialogues?.[0]?.speaker || "NARRATOR",
    }));

    const prompt = `You are a professional cartoon script translator and narration editor.
${rule}

Keep the exact same scene_id values and keep lines concise (matching short video scenes).
Return ONLY valid JSON with this exact shape:
{
  "project_title": "string",
  "summary": "string",
  "scenes": [
    {
      "scene_id": "string",
      "text": "string (the spoken narration/dialogue only — NO stage directions)"
    }
  ]
}

INPUT:
${JSON.stringify({ project_title: project.title, summary: project.script?.summary || "", scenes: inputScenes })}`;

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.3,
          responseMimeType: "application/json",
        },
      }),
      signal: AbortSignal.timeout(30000),
    });

    if (!res.ok) {
      const errTxt = await res.text().catch(() => "");
      throw new Error(`Translation AI returned HTTP ${res.status}: ${errTxt.slice(0, 180)}`);
    }

    const data = await res.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
    const parsed = extractJson(rawText) as {
      project_title?: string;
      summary?: string;
      scenes?: Array<{ scene_id: string; text: string }>;
    };

    if (!Array.isArray(parsed?.scenes) || !parsed.scenes.length) {
      throw new Error("Translation AI did not return translated scenes.");
    }

    const map = new Map(parsed.scenes.map((s) => [s.scene_id, s.text?.trim()]));
    let updatedCount = 0;

    project.language = targetLang;
    if (parsed.project_title?.trim()) project.title = parsed.project_title.trim();
    if (project.script && parsed.summary?.trim()) {
      project.script.summary = parsed.summary.trim();
      if (parsed.project_title?.trim()) project.script.title = parsed.project_title.trim();
      project.script.updatedAt = new Date().toISOString();
    }

    for (const scene of project.scenes) {
      const translated = map.get(scene.id);
      if (!translated) continue;
      scene.narration = translated;
      scene.subtitleText = translated;
      if (scene.dialogues.length) {
        scene.dialogues[0] = {
          ...scene.dialogues[0],
          text: translated,
          // Clear outdated audio URL so next voice generation uses the new language voice cleanly
          audioUrl: undefined,
          durationSec: undefined,
        };
      } else {
        scene.dialogues = [{ id: `dlg-${Date.now()}-${updatedCount}`, speaker: "NARRATOR", text: translated }];
      }
      updatedCount++;
    }

    project.updatedAt = new Date().toISOString();
    writeDb(db);

    const langLabel =
      targetLang === "telugu" ? "Telugu" : targetLang === "english_telugu" ? "English + Telugu" : "English";

    return NextResponse.json({
      project,
      updatedCount,
      notice: `Updated all ${updatedCount} scene(s) to ${langLabel}! Click "Save MP3 (₹0)" (or Auto-Generate) to refresh the voice audio.`,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not translate scenes." },
      { status: 500 }
    );
  }
}
