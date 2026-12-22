import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    ok: true,
    service: "pixel-paradise-ai-studio",
    timestamp: new Date().toISOString(),
  });
}
