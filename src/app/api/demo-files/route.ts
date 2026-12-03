import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const AUDIO_EXTENSIONS = new Set([".wav", ".mp3", ".webm", ".ogg", ".m4a", ".aac"]);

export async function GET() {
  const demoDir = path.join(process.cwd(), "public", "demo");
  try {
    const entries = fs.readdirSync(demoDir, { withFileTypes: true });
    const files = entries
      .filter(
        (entry) =>
          entry.isFile() && AUDIO_EXTENSIONS.has(path.extname(entry.name).toLowerCase()),
      )
      .map((entry) => entry.name)
      .sort();
    return NextResponse.json({ files });
  } catch {
    return NextResponse.json({ files: [] });
  }
}
