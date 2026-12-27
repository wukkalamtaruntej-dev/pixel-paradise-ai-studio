import { NextResponse } from "next/server";
import { getSessionActor, ownerForbiddenResponse } from "@/lib/auth";
import { checkComfyUI, getEffectiveComfyConfig, normalizeComfyUrl } from "@/lib/providers/comfyui";
import { readDb, writeDb } from "@/lib/store";

const COLAB_NOTEBOOK_URL =
  "https://colab.research.google.com/github/wukkalamtaruntej-dev/pixel-paradise-ai-studio/blob/main/notebooks/pixel_paradise_free_3d_colab.ipynb";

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

  const health = await checkComfyUI();
  return NextResponse.json(
    {
      isOwner: true,
      colabNotebookUrl: COLAB_NOTEBOOK_URL,
      ...health,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(req: Request) {
  const actor = await getSessionActor();
  if (!actor.isOwner) return ownerForbiddenResponse();

  try {
    const body = (await req.json().catch(() => ({}))) as { url?: string };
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
          error: health.note || "Could not reach that Colab link. Make sure Step 5 is still running.",
          health,
        },
        { status: 502 }
      );
    }

    const db = readDb();
    db.workerConfig = {
      comfyuiUrl: normalized,
      updatedAt: new Date().toISOString(),
      updatedBy: actor.email || actor.name,
    };
    writeDb(db);

    return NextResponse.json({
      ok: true,
      isOwner: true,
      colabNotebookUrl: COLAB_NOTEBOOK_URL,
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
  delete db.workerConfig;
  writeDb(db);

  return NextResponse.json({
    ok: true,
    configured: Boolean(process.env.COMFYUI_BASE_URL),
    note: process.env.COMFYUI_BASE_URL
      ? "Cleared saved link (falling back to COMFYUI_BASE_URL env var)."
      : "Free Colab GPU disconnected.",
  });
}
