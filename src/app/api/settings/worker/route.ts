import crypto from "crypto";
import { NextResponse } from "next/server";
import { getSessionActor, ownerForbiddenResponse } from "@/lib/auth";
import { checkComfyUI, getEffectiveComfyConfig, normalizeComfyUrl } from "@/lib/providers/comfyui";
import { readDb, writeDb } from "@/lib/store";

const COLAB_NOTEBOOK_URL =
  "https://colab.research.google.com/github/wukkalamtaruntej-dev/pixel-paradise-ai-studio/blob/main/notebooks/pixel_paradise_free_3d_colab.ipynb";

function ensureSyncToken(): string {
  if (process.env.WORKER_SYNC_TOKEN?.trim()) {
    return process.env.WORKER_SYNC_TOKEN.trim();
  }
  const db = readDb();
  if (db.workerConfig?.syncToken?.trim()) {
    return db.workerConfig.syncToken.trim();
  }
  const token = crypto.randomBytes(24).toString("hex");
  db.workerConfig = {
    ...(db.workerConfig || {}),
    syncToken: token,
  };
  writeDb(db);
  return token;
}

export async function GET() {
  const actor = await getSessionActor();
  const cfg = getEffectiveComfyConfig();

  if (!actor.isOwner) {
    return NextResponse.json(
      {
        isOwner: false,
        configured: Boolean(cfg.baseUrl),
        colabNotebookUrl: COLAB_NOTEBOOK_URL,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  const syncToken = ensureSyncToken();
  const health = await checkComfyUI();
  return NextResponse.json(
    {
      isOwner: true,
      colabNotebookUrl: COLAB_NOTEBOOK_URL,
      syncToken,
      syncTokenFromEnv: Boolean(process.env.WORKER_SYNC_TOKEN?.trim()),
      ...health,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(req: Request) {
  const actor = await getSessionActor();
  if (!actor.isOwner) return ownerForbiddenResponse();

  try {
    const body = (await req.json().catch(() => ({}))) as { url?: string; rotateToken?: boolean };

    if (body?.rotateToken) {
      if (process.env.WORKER_SYNC_TOKEN?.trim()) {
        return NextResponse.json(
          { error: "WORKER_SYNC_TOKEN is set in Render → Environment. Update it there to rotate." },
          { status: 400 }
        );
      }
      const db = readDb();
      const newToken = crypto.randomBytes(24).toString("hex");
      db.workerConfig = { ...(db.workerConfig || {}), syncToken: newToken };
      writeDb(db);
      return NextResponse.json({ ok: true, syncToken: newToken });
    }

    const normalized = normalizeComfyUrl(body?.url);
    if (!normalized) {
      return NextResponse.json(
        { error: "Paste a valid https://...trycloudflare.com (or http://...) link." },
        { status: 400 }
      );
    }

    // Verify the Colab GPU endpoint actually responds before saving
    const health = await checkComfyUI(normalized);
    if (!health.reachable) {
      return NextResponse.json(
        {
          error: health.note || "Could not reach that Colab link. Click Runtime → Run all in Colab.",
          health,
        },
        { status: 502 }
      );
    }

    const db = readDb();
    db.workerConfig = {
      ...(db.workerConfig || {}),
      comfyuiUrl: normalized,
      updatedAt: new Date().toISOString(),
      updatedBy: actor.email || actor.name,
    };
    writeDb(db);

    return NextResponse.json({
      ok: true,
      isOwner: true,
      colabNotebookUrl: COLAB_NOTEBOOK_URL,
      syncToken: ensureSyncToken(),
      ...health,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not save GPU worker link." },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  const actor = await getSessionActor();
  if (!actor.isOwner) return ownerForbiddenResponse();

  const db = readDb();
  if (db.workerConfig) {
    delete db.workerConfig.comfyuiUrl;
    db.workerConfig.updatedAt = new Date().toISOString();
  }
  writeDb(db);

  return NextResponse.json({
    ok: true,
    configured: Boolean(process.env.COMFYUI_BASE_URL),
    note: process.env.COMFYUI_BASE_URL
      ? "Cleared saved link (falling back to COMFYUI_BASE_URL env var)."
      : "Free Colab GPU disconnected.",
  });
}
