import { NextResponse } from "next/server";
import { NeedsConfigurationError } from "@/lib/providers/llm";
import { synthesizeSpeech } from "@/lib/providers/tts";
import { voiceLineSchema } from "@/lib/schemas";
import { saveUploadedFile } from "@/lib/storage";
import { newId, readDb, writeDb } from "@/lib/store";
import { canModifyProject, getSessionActor, projectForbiddenResponse } from "@/lib/auth";
import { checkContentSafety } from "@/lib/safety";
import { checkDailyQuota, checkRateLimit, getClientKey } from "@/lib/limits";

export async function POST(req: Request) {
  try {
    const actor = await getSessionActor();
    const rl = checkRateLimit({
      key: getClientKey(req, actor.id),
      scope: "voice_line",
      limit: 12,
      windowMs: 60_000,
    });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: `Too many voice requests. Please wait ${rl.retryAfterSec}s.` },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
      );
    }
    const body = await req.json();
    const parsed = voiceLineSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid voice line request." }, { status: 400 });
    }
    const safety = checkContentSafety(parsed.data.text);
    if (!safety.safe) {
      return NextResponse.json({ error: safety.reason, status: "blocked_safety" }, { status: 400 });
    }
    const db = readDb();
    if (!actor.isOwner) {
      const quota = checkDailyQuota({ db, kind: "voice", userId: actor.id });
      if (!quota.allowed) {
        return NextResponse.json({ error: quota.message, status: "limit_reached" }, { status: 429 });
      }
    }
    const project = db.projects.find((p) => p.id === parsed.data.projectId);
    const scene = project?.scenes.find((s) => s.id === parsed.data.sceneId);
    const dlg = scene?.dialogues.find((d) => d.id === parsed.data.dialogueId);
    if (!project || !scene || !dlg) {
      return NextResponse.json({ error: "Dialogue line not found." }, { status: 404 });
    }
    if (!canModifyProject(actor, project)) return projectForbiddenResponse();

    const vs = project.voiceSettings.find((v) => v.speaker === parsed.data.speaker) || {
      voiceType: "friendly_narrator" as const,
      speed: 1.0,
    };

    const result = await synthesizeSpeech({
      text: parsed.data.text,
      voiceType: vs.voiceType,
      speed: vs.speed,
    });

    const saved = await saveUploadedFile({
      subdir: `audio/${project.id}`,
      originalName: `${dlg.id}.mp3`,
      buffer: result.buffer,
    });

    dlg.audioUrl = saved.url;
    dlg.text = parsed.data.text;
    dlg.durationSec = Math.max(1.5, Number((parsed.data.text.split(/\s+/).length / 2.4).toFixed(2)));
    project.updatedAt = new Date().toISOString();

    db.apiUsage.unshift({
      id: newId("use"),
      projectId: project.id,
      capability: "tts",
      provider: result.provider,
      model: result.voiceName,
      units: parsed.data.text.length,
      estimatedCostUsd: 0,
      status: "success",
      note: `${result.languageCode} voice`,
      createdAt: new Date().toISOString(),
    });
    writeDb(db);
    return NextResponse.json({ url: saved.url, languageCode: result.languageCode, project });
  } catch (err) {
    if (err instanceof NeedsConfigurationError) {
      return NextResponse.json(
        { status: "needs_configuration", error: err.message, envVars: err.envVars, provider: err.provider },
        { status: 503 }
      );
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Voice synthesis failed." },
      { status: 500 }
    );
  }
}
