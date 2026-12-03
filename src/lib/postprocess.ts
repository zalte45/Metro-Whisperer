import { STATIONS, getStationDisplayName, type Station } from "./stations";
import {
  POSSIBLE_EMERGENCY_HEADLINE,
  STAFF_INSTRUCTION_LINE,
  UNCLEAR_HEADLINE,
} from "./translations";
import type {
  AnnounceApiResponse,
  FinalAlertLevel,
  GeminiAnnouncementOutput,
  LanguageCode,
  RecentAnnouncement,
  StationCorrection,
} from "./types";

export const REPEAT_MERGE_WINDOW_MS = 30_000;
const STATION_MATCH_THRESHOLD = 0.72;

export const EMERGENCY_KEYWORDS = [
  // English
  "emergency",
  "evacuate",
  "evacuation",
  "fire",
  "smoke",
  "do not board",
  "leave the train",
  "vacate the train",
  "medical emergency",
  "security alert",
  // Hindi
  "आपातकाल",
  "आपातकालीन",
  "खाली करें",
  "खाली कर",
  "आग",
  "धुआं",
  "धुआँ",
  "उतरें",
  "बाहर निकलें",
  "ट्रेन छोड़ दें",
  "न चढ़ें",
  // Marathi
  "आपत्कालीन",
  "आणीबाणी",
  "खाली करा",
  "धूर",
  "ट्रेन मधून उतरा",
  "ट्रेनमधून उतरा",
  "बाहेर पडा",
  "चढू नका",
  "सोडून जा",
] as const;

const LEVEL_SEVERITY: Record<FinalAlertLevel, number> = {
  routine: 1,
  unclear: 1,
  change: 2,
  possible_emergency: 3,
  emergency: 4,
};

function normalizeText(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function levenshteinDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const prev = new Array<number>(n + 1);
  const curr = new Array<number>(n + 1);

  for (let j = 0; j <= n; j += 1) prev[j] = j;

  for (let i = 1; i <= m; i += 1) {
    curr[0] = i;
    for (let j = 1; j <= n; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(
        prev[j] + 1,
        curr[j - 1] + 1,
        prev[j - 1] + cost,
      );
    }
    for (let j = 0; j <= n; j += 1) prev[j] = curr[j];
  }

  return prev[n];
}

export function normalizedSimilarity(a: string, b: string): number {
  const normA = normalizeText(a);
  const normB = normalizeText(b);
  if (!normA || !normB) return 0;
  if (normA === normB) return 1;
  const maxLen = Math.max(normA.length, normB.length);
  return 1 - levenshteinDistance(normA, normB) / maxLen;
}

function findMatchingStation(mention: string, stations: Station[]): Station | null {
  const normMention = normalizeText(mention);
  if (normMention.length < 3) return null;

  let bestStation: Station | null = null;
  let bestScore = 0;

  for (const station of stations) {
    const candidates = [station.en, station.mr, station.hi, ...station.aliases]
      .map((name) => name.trim())
      .filter((name) => name.length > 0);

    for (const candidate of candidates) {
      const score = normalizedSimilarity(normMention, candidate);
      if (score > bestScore) {
        bestScore = score;
        bestStation = station;
      }
    }
  }

  return bestScore >= STATION_MATCH_THRESHOLD ? bestStation : null;
}

export function correctStationNames(
  translation: string,
  stationsMentioned: string[],
  targetLanguage: LanguageCode,
  stations: Station[] = STATIONS,
): { translation: string; correctedStations: StationCorrection[] } {
  let updated = translation;
  const correctedStations: StationCorrection[] = [];

  for (const mention of stationsMentioned) {
    const trimmedMention = mention.trim();
    if (!trimmedMention) continue;

    const matched = findMatchingStation(trimmedMention, stations);
    if (!matched) continue;

    const canonical = getStationDisplayName(matched, targetLanguage);
    if (!canonical || canonical === trimmedMention) continue;

    const pattern = new RegExp(`(?<!\\p{L})${escapeRegExp(trimmedMention)}(?!\\p{L})`, "giu");
    if (pattern.test(updated)) {
      updated = updated.replace(pattern, canonical);
      correctedStations.push({ from: trimmedMention, to: canonical });
    }
  }

  return { translation: updated, correctedStations };
}

export function containsEmergencyKeyword(text: string): boolean {
  const lower = text.toLowerCase();
  for (const keyword of EMERGENCY_KEYWORDS) {
    const isAscii = /^[\x00-\x7F]+$/.test(keyword);
    if (isAscii) {
      const regex = new RegExp(`\\b${escapeRegExp(keyword)}\\b`, "i");
      if (regex.test(lower)) return true;
    } else if (lower.includes(keyword)) {
      return true;
    }
  }
  return false;
}

function resolveFinalLevel(
  input: GeminiAnnouncementOutput,
  keywordTriggered: boolean,
): FinalAlertLevel {
  if (input.level === "emergency") {
    return input.confidence === "high" ? "emergency" : "possible_emergency";
  }
  if (keywordTriggered) {
    return "possible_emergency";
  }
  if (input.level === "change") return "change";
  if (input.level === "unclear") return "unclear";
  return "routine";
}

function appendStaffInstruction(translation: string, staffLine: string): string {
  const trimmed = translation.trim();
  if (!trimmed) return staffLine;
  if (trimmed.includes(staffLine)) return trimmed;
  return `${trimmed}\n${staffLine}`;
}

export function postprocessAnnouncement(params: {
  input: GeminiAnnouncementOutput;
  targetLanguage: LanguageCode;
  recent: RecentAnnouncement[];
  now?: number;
  latencyMs: number;
  stations?: Station[];
}): AnnounceApiResponse {
  const { input, targetLanguage, recent, latencyMs, stations = STATIONS } = params;
  const now = params.now ?? Date.now();

  const { translation: correctedTranslation, correctedStations } = correctStationNames(
    input.translation,
    input.stations_mentioned,
    targetLanguage,
    stations,
  );

  const keywordTriggered =
    containsEmergencyKeyword(input.original_text) ||
    containsEmergencyKeyword(correctedTranslation);

  // Safety rule: if emergency keywords or emergency classification appear even when
  // is_official_announcement is false, never suppress or downgrade — surface as possible_emergency.
  if (!input.is_official_announcement && !keywordTriggered && input.level !== "emergency") {
    return { show: false, latencyMs };
  }

  let finalLevel = !input.is_official_announcement
    ? "possible_emergency"
    : resolveFinalLevel(input, keywordTriggered);

  // Merge repeats within 30 seconds; never downgrade an emergency.
  let mergeWithPrevious = false;
  let upgradePrevious = false;

  const latestRecent =
    recent.length > 0
      ? recent.reduce((latest, item) => (item.timestamp > latest.timestamp ? item : latest))
      : null;

  if (
    input.same_as_previous &&
    latestRecent &&
    now - latestRecent.timestamp >= 0 &&
    now - latestRecent.timestamp <= REPEAT_MERGE_WINDOW_MS
  ) {
    mergeWithPrevious = true;
    if (LEVEL_SEVERITY[finalLevel] > LEVEL_SEVERITY[latestRecent.level]) {
      upgradePrevious = true;
    } else {
      finalLevel = latestRecent.level;
    }
  }

  let finalTranslation = correctedTranslation.trim();
  let staffInstructionLine: string | undefined;
  let headline: string | undefined;

  if (finalLevel === "emergency" || finalLevel === "possible_emergency") {
    staffInstructionLine = STAFF_INSTRUCTION_LINE[targetLanguage];
    finalTranslation = appendStaffInstruction(finalTranslation, staffInstructionLine);
    if (finalLevel === "possible_emergency") {
      headline = POSSIBLE_EMERGENCY_HEADLINE[targetLanguage];
    }
  } else if (finalLevel === "unclear" && !finalTranslation) {
    finalTranslation = UNCLEAR_HEADLINE[targetLanguage];
  }

  return {
    show: true,
    level: finalLevel,
    translation: finalTranslation,
    originalText: input.original_text.trim(),
    originalLanguage: input.original_language,
    affectsMyJourney: finalLevel === "routine" ? false : input.affects_my_journey,
    stationsMentioned: input.stations_mentioned,
    correctedStations,
    sameAsPrevious: input.same_as_previous,
    mergeWithPrevious,
    upgradePrevious,
    staffInstructionLine,
    headline,
    timestamp: now,
    latencyMs,
  };
}
