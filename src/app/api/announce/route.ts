import { NextResponse } from "next/server";
import { z } from "zod";
import { analyzeAnnouncementAudio, GeminiConnectionError } from "@/lib/gemini/client";
import { postprocessAnnouncement } from "@/lib/postprocess";
import { UNCLEAR_HEADLINE } from "@/lib/translations";
import type { LanguageCode, RecentAnnouncement } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_AUDIO_BYTES = 5 * 1024 * 1024; // 5 MB

const recentItemSchema = z.object({
  original_text: z.string(),
  level: z.enum(["routine", "change", "possible_emergency", "emergency", "unclear"]),
  timestamp: z.number(),
});

const formFieldsSchema = z.object({
  mimeType: z.string().min(1),
  targetLanguage: z.enum(["mr", "hi", "en"]),
  fromStation: z.string().min(1),
  toStation: z.string().min(1),
});

function isAudioMimeType(mimeType: string): boolean {
  const base = mimeType.split(";")[0]?.trim().toLowerCase() ?? "";
  return base.startsWith("audio/");
}

export async function POST(request: Request) {
  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid multipart form data" }, { status: 400 });
  }

  const audioFile = formData.get("audio");
  if (!(audioFile instanceof Blob)) {
    return NextResponse.json({ error: "Missing audio file" }, { status: 400 });
  }

  if (audioFile.size === 0 || audioFile.size > MAX_AUDIO_BYTES) {
    return NextResponse.json(
      { error: "Audio clip must be between 1 byte and 5 MB" },
      { status: 400 },
    );
  }

  const rawMime =
    (typeof formData.get("mimeType") === "string"
      ? (formData.get("mimeType") as string)
      : audioFile.type) || "";

  if (!isAudioMimeType(rawMime)) {
    return NextResponse.json({ error: "Invalid audio MIME type" }, { status: 400 });
  }

  const fieldsResult = formFieldsSchema.safeParse({
    mimeType: rawMime.split(";")[0].trim(),
    targetLanguage: formData.get("targetLanguage"),
    fromStation: formData.get("fromStation"),
    toStation: formData.get("toStation"),
  });

  if (!fieldsResult.success) {
    return NextResponse.json({ error: "Invalid request fields" }, { status: 400 });
  }

  let recent: RecentAnnouncement[] = [];
  const rawRecent = formData.get("recent");
  if (typeof rawRecent === "string" && rawRecent.trim().length > 0) {
    try {
      const parsedRecent = JSON.parse(rawRecent);
      const validatedRecent = z.array(recentItemSchema).max(3).safeParse(parsedRecent);
      if (!validatedRecent.success) {
        return NextResponse.json({ error: "Invalid recent announcements" }, { status: 400 });
      }
      recent = validatedRecent.data;
    } catch {
      return NextResponse.json({ error: "Invalid recent JSON" }, { status: 400 });
    }
  }

  const targetLanguage: LanguageCode = fieldsResult.data.targetLanguage;
  const audioBuffer = Buffer.from(await audioFile.arrayBuffer());
  const audioBase64 = audioBuffer.toString("base64");

  try {
    const result = await analyzeAnnouncementAudio({
      audioBase64,
      mimeType: fieldsResult.data.mimeType,
      targetLanguage,
      fromStation: fieldsResult.data.fromStation,
      toStation: fieldsResult.data.toStation,
      recent,
    });

    if (result.parseFailed || !result.parsed) {
      console.info(
        JSON.stringify({
          event: "announce",
          level: "unclear",
          parseFailed: true,
          latencyMs: result.latencyMs,
        }),
      );
      return NextResponse.json({
        show: true,
        level: "unclear",
        translation: UNCLEAR_HEADLINE[targetLanguage],
        originalText: "",
        originalLanguage: "other",
        affectsMyJourney: false,
        stationsMentioned: [],
        correctedStations: [],
        sameAsPrevious: false,
        mergeWithPrevious: false,
        upgradePrevious: false,
        timestamp: Date.now(),
        latencyMs: result.latencyMs,
      });
    }

    const processed = postprocessAnnouncement({
      input: result.parsed,
      targetLanguage,
      recent,
      latencyMs: result.latencyMs,
    });

    console.info(
      JSON.stringify({
        event: "announce",
        show: processed.show,
        level: processed.show ? processed.level : "non_official",
        latencyMs: processed.latencyMs,
      }),
    );

    return NextResponse.json(processed);
  } catch (err) {
    const reason = err instanceof GeminiConnectionError ? err.name : "GeminiError";
    console.error(JSON.stringify({ event: "announce_error", reason }));
    return NextResponse.json({ error: "connection" }, { status: 503 });
  }
}
