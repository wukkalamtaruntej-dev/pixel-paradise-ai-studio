import crypto from "crypto";
import { NextResponse } from "next/server";
import { checkComfyUI, normalizeComfyUrl } from "@/lib/providers/comfyui";
import { readDb, writeDb } from "@/lib/store";

function safeTokenMatch(provided: string, expected: string): boolean {
  const a = Buffer.from(provided, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

/**
 * Automated Google Colab → Pixel Paradise webhook.
 * Protected by WORKER_SYNC_TOKEN env var or the owner's generated syncToken.
 * Lets Colab Step 5 register its fresh trycloudflare.com URL automatically with zero copy-paste.
 */
export async function POST(req: Request) {
  try {
    const authHeader = req.headers.get("authorization") || "";
    const bearer = authHeader.toLowerCase().startsWith("bearer ")
      ? authHeader.slice(7).trim()
      : "";
    const provided = bearer || (req.headers.get("x-worker-token") || "").trim();

    const db = readDb();
    const expected = (process.env.WORKER_SYNC_TOKEN || db.workerConfig?.syncToken || "").trim();
    if (!expected) {
      return NextResponse.json(
        { error: "Auto-sync token not initialized yet. Open Settings → Free Colab GPU once as owner." },
        { status: 403 }
      );
    }
    if (!provided || !safeTokenMatch(provided, expected)) {
      return NextResponse.json({ error: "Invalid auto-sync token." }, { status: 401 });
    }

    const body = (await req.json().catch(() => ({}))) as { url?: string };
    const normalized = normalizeComfyUrl(body?.url);
    if (!normalized) {
      return NextResponse.json({ error: "Invalid Colab URL." }, { status: 400 });
    }

    const health = await checkComfyUI(normalized);
    if (!health.reachable) {
      return NextResponse.json(
        { error: health.note || "Could not reach Colab /system_stats.", health },
        { status: 502 }
      );
    }

    db.workerConfig = {
      ...(db.workerConfig || {}),
      comfyuiUrl: normalized,
      updatedAt: new Date().toISOString(),
      updatedBy: "colab-auto-sync",
    };
    writeDb(db);

    return NextResponse.json({
      ok: true,
      note: health.note,
      gpuName: health.gpuName,
      vramGb: health.vramGb,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Auto-sync failed." },
      { status: 500 }
    );
  }
}
