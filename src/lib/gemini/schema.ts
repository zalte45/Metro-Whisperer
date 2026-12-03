import "server-only";
import { Type, type Schema } from "@google/genai";
import { z } from "zod";

export const geminiAnnouncementZodSchema = z.object({
  is_official_announcement: z.boolean(),
  original_text: z.string(),
  original_language: z.enum(["mr", "hi", "en", "other"]),
  translation: z.string(),
  level: z.enum(["routine", "change", "emergency", "unclear"]),
  confidence: z.enum(["high", "low"]),
  same_as_previous: z.boolean(),
  stations_mentioned: z.array(z.string()),
  affects_my_journey: z.boolean(),
});

export const geminiResponseSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    is_official_announcement: {
      type: Type.BOOLEAN,
      description: "True only for official metro PA or staff announcements.",
    },
    original_text: {
      type: Type.STRING,
      description: "Exact verbatim transcript in original language and script.",
    },
    original_language: {
      type: Type.STRING,
      enum: ["mr", "hi", "en", "other"],
    },
    translation: {
      type: Type.STRING,
      description: "Faithful translation into the requested target language.",
    },
    level: {
      type: Type.STRING,
      enum: ["routine", "change", "emergency", "unclear"],
    },
    confidence: {
      type: Type.STRING,
      enum: ["high", "low"],
    },
    same_as_previous: {
      type: Type.BOOLEAN,
      description: "True if this repeats a recent announcement's meaning.",
    },
    stations_mentioned: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    affects_my_journey: {
      type: Type.BOOLEAN,
      description: "True if it disrupts or alters the passenger's FROM-to-TO trip.",
    },
  },
  required: [
    "is_official_announcement",
    "original_text",
    "original_language",
    "translation",
    "level",
    "confidence",
    "same_as_previous",
    "stations_mentioned",
    "affects_my_journey",
  ],
};
