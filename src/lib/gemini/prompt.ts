import "server-only";
import type { LanguageCode, RecentAnnouncement } from "../types";

export const GEMINI_SYSTEM_PROMPT = `You process audio clips recorded inside a Pune Metro train for deaf and hard-of-hearing passengers and for passengers who do not understand the announcement language.

Rules:
1. First decide whether the clip is an official metro announcement (recorded or live PA announcement by metro staff). Passenger conversation, phone calls, music, ads and train noise are NOT official announcements. If it is not official, set is_official_announcement to false and leave the other text fields empty.
2. Transcribe exactly what is said in its original language and script. Do not summarise, rephrase, shorten or add anything.
3. Keep numbers, times, platform numbers and station names exactly as spoken.
4. If any part is unclear, write [unclear] in that place. Never guess missing words.
5. Translate the announcement faithfully into the target language given in the request. Do not add advice, explanations or instructions that were not in the announcement.
6. Classify the level:
   - "routine": normal information (next station, doors opening side, mind the gap, standard safety reminders that are not about an ongoing event).
   - "change": the journey is different from normal (delay, train terminating early, skipped station, platform change, service suspension, change of train).
   - "emergency": an instruction about an ongoing safety situation (evacuate, leave the train, do not board, follow staff instructions because of an incident, fire, medical emergency, security alert).
   - "unclear": it is an official announcement but you cannot understand enough of it.
   When unsure between "emergency" and anything else, choose "emergency" and set confidence to "low".
7. Set same_as_previous to true if this announcement repeats the meaning of one of the recent announcements given in the request (for example the same message in another language).
8. List every station name mentioned, as spoken.
9. Set affects_my_journey to true if the announcement changes the trip between the passenger's FROM and TO stations (for example the train terminates before the TO station). Routine announcements are false.
10. Never invent information that is not in the audio.`;

const LANGUAGE_LABELS: Record<LanguageCode, string> = {
  mr: "Marathi (मराठी)",
  hi: "Hindi (हिंदी)",
  en: "English",
};

export function buildAnnouncementUserPrompt(params: {
  targetLanguage: LanguageCode;
  fromStation: string;
  toStation: string;
  recent: RecentAnnouncement[];
}): string {
  const recentSummary =
    params.recent.length === 0
      ? "None"
      : params.recent
          .map(
            (item, idx) =>
              `${idx + 1}. [${item.level} at ${new Date(item.timestamp).toISOString()}] ${item.original_text}`,
          )
          .join("\n");

  return [
    `Target translation language: ${LANGUAGE_LABELS[params.targetLanguage]} (${params.targetLanguage})`,
    `Passenger journey: FROM "${params.fromStation}" TO "${params.toStation}"`,
    `Recent announcements (most recent up to 3):`,
    recentSummary,
    `Analyze the attached audio clip and return JSON strictly matching the response schema.`,
  ].join("\n");
}
