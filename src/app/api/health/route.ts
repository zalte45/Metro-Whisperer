import { NextResponse } from "next/server";
import { getGeminiModel } from "@/lib/gemini/client";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    ok: true,
    model: getGeminiModel(),
  });
}
