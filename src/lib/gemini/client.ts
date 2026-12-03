import "server-only";
import { GoogleGenAI } from "@google/genai";
import { buildAnnouncementUserPrompt, GEMINI_SYSTEM_PROMPT } from "./prompt";
import { geminiAnnouncementZodSchema, geminiResponseSchema } from "./schema";
import type { GeminiAnnouncementOutput, LanguageCode, RecentAnnouncement } from "../types";

export const DEFAULT_GEMINI_MODEL = "gemini-3.8-flash";

export function getGeminiModel(): string {
  const configured = process.env.GEMINI_MODEL?.trim();
  return configured && configured.length > 0 ? configured : DEFAULT_GEMINI_MODEL;
}

export class GeminiConnectionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GeminiConnectionError";
  }
}

export interface AnalyzeAudioResult {
  parsed: GeminiAnnouncementOutput | null;
  parseFailed: boolean;
  latencyMs: number;
}

export async function analyzeAnnouncementAudio(params: {
  audioBase64: string;
  mimeType: string;
  targetLanguage: LanguageCode;
  fromStation: string;
  toStation: string;
  recent: RecentAnnouncement[];
}): Promise<AnalyzeAudioResult> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new GeminiConnectionError("Gemini API key is not configured.");
  }

  const ai = new GoogleGenAI({ apiKey });
  const model = getGeminiModel();
  const userPrompt = buildAnnouncementUserPrompt({
    targetLanguage: params.targetLanguage,
    fromStation: params.fromStation,
    toStation: params.toStation,
    recent: params.recent,
  });

  const startedAt = Date.now();
  let rawText = "";

  try {
    const response = await ai.models.generateContent({
      model,
      contents: [
        {
          role: "user",
          parts: [
            {
              inlineData: {
                data: params.audioBase64,
                mimeType: params.mimeType,
              },
            },
            { text: userPrompt },
          ],
        },
      ],
      config: {
        systemInstruction: GEMINI_SYSTEM_PROMPT,
        responseMimeType: "application/json",
        responseSchema: geminiResponseSchema,
        temperature: 0,
      },
    });
    rawText = response.text ?? "";
  } catch {
    throw new GeminiConnectionError("Gemini request failed.");
  }

  const latencyMs = Date.now() - startedAt;

  try {
    const json = JSON.parse(rawText);
    const validated = geminiAnnouncementZodSchema.safeParse(json);
    if (!validated.success) {
      return { parsed: null, parseFailed: true, latencyMs };
    }
    return { parsed: validated.data, parseFailed: false, latencyMs };
  } catch {
    return { parsed: null, parseFailed: true, latencyMs };
  }
}
