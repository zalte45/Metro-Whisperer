export type Screen = "welcome" | "language" | "setup" | "app";
export type Tab = "journey" | "captions" | "settings";

export type LanguageCode = "mr" | "hi" | "en";
export type OriginalLanguage = LanguageCode | "other";

export type GeminiLevel = "routine" | "change" | "emergency" | "unclear";
export type FinalAlertLevel =
  | "routine"
  | "change"
  | "possible_emergency"
  | "emergency"
  | "unclear";

export type ConfidenceLevel = "high" | "low";

export interface GeminiAnnouncementOutput {
  is_official_announcement: boolean;
  original_text: string;
  original_language: OriginalLanguage;
  translation: string;
  level: GeminiLevel;
  confidence: ConfidenceLevel;
  same_as_previous: boolean;
  stations_mentioned: string[];
  affects_my_journey: boolean;
}

export interface RecentAnnouncement {
  original_text: string;
  level: FinalAlertLevel;
  timestamp: number;
}

export interface StationCorrection {
  from: string;
  to: string;
}

export interface HiddenAnnounceResponse {
  show: false;
  latencyMs: number;
}

export interface VisibleAnnounceResponse {
  show: true;
  level: FinalAlertLevel;
  translation: string;
  originalText: string;
  originalLanguage: OriginalLanguage;
  affectsMyJourney: boolean;
  stationsMentioned: string[];
  correctedStations: StationCorrection[];
  sameAsPrevious: boolean;
  mergeWithPrevious: boolean;
  upgradePrevious: boolean;
  staffInstructionLine?: string;
  headline?: string;
  timestamp: number;
  latencyMs: number;
}

export type AnnounceApiResponse = HiddenAnnounceResponse | VisibleAnnounceResponse;

export interface LanguageVersion {
  language: OriginalLanguage;
  text: string;
}

export interface CaptionEntry {
  id: string;
  timestamp: number;
  timeLabel: string;
  level: FinalAlertLevel;
  translation: string;
  originalText: string;
  originalLanguage: OriginalLanguage;
  originalVersions: LanguageVersion[];
  affectsMyJourney: boolean;
  stationsMentioned: string[];
  correctedStations: StationCorrection[];
  staffInstructionLine?: string;
  headline?: string;
  latencyMs?: number;
  isDemo?: boolean;
}
