import crypto from "crypto";
import fs from "fs";
import { NextResponse } from "next/server";
import { analyzeFramesWithVision, probeAndExtractReference } from "@/lib/referenceVideo";
import { resolveAssetUrlToLocalPath, saveUploadedFile } from "@/lib/storage";
import type { ReferenceVideoInfo } from "@/types/studio";

export async function POST(req: Request) {
  try {
    const fd = await req.formData();
    const file = fd.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No video file uploaded." }, { status: 400 });
    }
    const maxMb = Math.max(10, Number(process.env.MAX_REFERENCE_VIDEO_MB || 100));
    if (file.size > maxMb * 1024 * 1024) {
      return NextResponse.json({ error: `Reference video exceeds ${maxMb} MB limit.` }, { status: 400 });
    }

    const okExt = /\.(mp4|mov|webm|m4v)$/i.test(file.name);
    const okMime = file.type.startsWith("video/") || okExt;
    if (!okMime) {
      return NextResponse.json({ error: "Unsupported format. Upload MP4, MOV, or WEBM." }, { status: 400 });
    }

    const refId = `ref-${Date.now()}-${crypto.randomUUID().slice(0, 6)}`;
    const buf = Buffer.from(await file.arrayBuffer());
    const saved = await saveUploadedFile({
      subdir: "references",
      originalName: file.name,
      buffer: buf,
    });

    const probed = await probeAndExtractReference({ refId, videoPath: saved.filePath });
    const vision = await analyzeFramesWithVision(probed.keyframePaths);

    const info: ReferenceVideoInfo = {
      id: refId,
      fileName: file.name,
      mimeType: file.type || "video/mp4",
      url: saved.url,
      sizeBytes: file.size,
      durationSec: Math.round(probed.durationSec * 10) / 10,
      width: probed.width,
      height: probed.height,
      fps: probed.fps,
      codec: probed.codec,
      hasAudio: probed.hasAudio,
      keyframes: probed.keyframeUrls,
      visionAnalysis: vision.analysis,
      visionNote: vision.note,
      strength: "medium",
      follow: {
        visualStyle: true,
        characterMovement: true,
        facialExpressions: true,
        cameraAngles: true,
        sceneSequence: true,
        timing: true,
        subtitleStyle: true,
        background: false,
        originalDialogue: true,
        replaceCharacters: false,
        createOriginalCharacters: false,
        educationalPresentation: true,
      },
      uploadedAt: new Date().toISOString(),
    };

    return NextResponse.json({ reference: info });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Reference upload failed." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const body = (await req.json().catch(() => ({}))) as { url?: string };
    const localPath = resolveAssetUrlToLocalPath(body.url);
    if (localPath && fs.existsSync(localPath)) {
      fs.unlinkSync(localPath);
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}
