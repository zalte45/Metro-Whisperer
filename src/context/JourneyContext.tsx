"use client";

import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { STATIONS, getStationById, getStationDisplayName } from "@/lib/stations";
import {
  POSSIBLE_EMERGENCY_HEADLINE,
  STAFF_INSTRUCTION_LINE,
  UNCLEAR_HEADLINE,
} from "@/lib/translations";
import type {
  CaptionEntry,
  FinalAlertLevel,
  LanguageCode,
  RecentAnnouncement,
  VisibleAnnounceResponse,
} from "@/lib/types";

interface ApplyResult {
  shouldVibrate: boolean;
  level: FinalAlertLevel;
}

interface JourneyContextValue {
  fromStationId: string;
  toStationId: string;
  setFromStationId: (id: string) => void;
  setToStationId: (id: string) => void;
  captions: CaptionEntry[];
  activeCaption: CaptionEntry | null;
  isEmergencyOpen: boolean;
  setActiveCaptionLevel: (level: FinalAlertLevel | null) => void;
  applyAnnounceResponse: (
    response: VisibleAnnounceResponse,
  ) => ApplyResult;
  triggerDemoAlert: (level: FinalAlertLevel, language: LanguageCode) => CaptionEntry;
  dismissEmergency: () => void;
  acknowledgeActiveAlert: () => void;
  getRecentAnnouncements: () => RecentAnnouncement[];
  resetJourneyCaptions: () => void;
}

const JourneyContext = createContext<JourneyContextValue | null>(null);

function formatTimeLabel(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });
}

export function JourneyProvider({ children }: { children: ReactNode }) {
  const [fromStationId, setFromStationId] = useState(STATIONS[0]?.id ?? "civil-court");
  const [toStationId, setToStationId] = useState(
    STATIONS[STATIONS.length - 1]?.id ?? "maan",
  );
  const [captions, setCaptions] = useState<CaptionEntry[]>([]);
  const [activeCaption, setActiveCaption] = useState<CaptionEntry | null>(null);
  const [isEmergencyOpen, setIsEmergencyOpen] = useState(false);

  const applyAnnounceResponse = useCallback(
    (response: VisibleAnnounceResponse): ApplyResult => {
      const timeLabel = formatTimeLabel(response.timestamp);

      if (response.mergeWithPrevious) {
        let shouldVibrate = false;
        let resultingLevel: FinalAlertLevel = response.level;

        setCaptions((prev) => {
          if (prev.length === 0) {
            const entry: CaptionEntry = {
              id: `${response.timestamp}-${Math.random().toString(36).slice(2, 7)}`,
              timestamp: response.timestamp,
              timeLabel,
              level: response.level,
              translation: response.translation,
              originalText: response.originalText,
              originalLanguage: response.originalLanguage,
              originalVersions: response.originalText
                ? [{ language: response.originalLanguage, text: response.originalText }]
                : [],
              affectsMyJourney: response.affectsMyJourney,
              stationsMentioned: response.stationsMentioned,
              correctedStations: response.correctedStations,
              staffInstructionLine: response.staffInstructionLine,
              headline: response.headline,
              latencyMs: response.latencyMs,
            };
            shouldVibrate = true;
            resultingLevel = entry.level;
            setActiveCaption(entry);
            if (entry.level === "emergency") setIsEmergencyOpen(true);
            return [entry];
          }

          const [latest, ...rest] = prev;
          const alreadyHasText = latest.originalVersions.some(
            (v) => v.text === response.originalText && v.language === response.originalLanguage,
          );
          const nextVersions =
            response.originalText && !alreadyHasText
              ? [
                  ...latest.originalVersions,
                  { language: response.originalLanguage, text: response.originalText },
                ]
              : latest.originalVersions;

          const updated: CaptionEntry = {
            ...latest,
            originalVersions: nextVersions,
            latencyMs: response.latencyMs,
            ...(response.upgradePrevious
              ? {
                  level: response.level,
                  translation: response.translation,
                  staffInstructionLine: response.staffInstructionLine,
                  headline: response.headline,
                  affectsMyJourney: response.affectsMyJourney,
                }
              : {}),
          };

          shouldVibrate = response.upgradePrevious;
          resultingLevel = updated.level;
          setActiveCaption(updated);
          if (response.upgradePrevious && updated.level === "emergency") {
            setIsEmergencyOpen(true);
          }

          return [updated, ...rest];
        });

        return { shouldVibrate, level: resultingLevel };
      }

      const newEntry: CaptionEntry = {
        id: `${response.timestamp}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: response.timestamp,
        timeLabel,
        level: response.level,
        translation: response.translation,
        originalText: response.originalText,
        originalLanguage: response.originalLanguage,
        originalVersions: response.originalText
          ? [{ language: response.originalLanguage, text: response.originalText }]
          : [],
        affectsMyJourney: response.affectsMyJourney,
        stationsMentioned: response.stationsMentioned,
        correctedStations: response.correctedStations,
        staffInstructionLine: response.staffInstructionLine,
        headline: response.headline,
        latencyMs: response.latencyMs,
      };

      setCaptions((prev) => [newEntry, ...prev]);
      setActiveCaption(newEntry);
      if (newEntry.level === "emergency") {
        setIsEmergencyOpen(true);
      }

      return { shouldVibrate: true, level: newEntry.level };
    },
    [],
  );

  const triggerDemoAlert = useCallback(
    (level: FinalAlertLevel, language: LanguageCode): CaptionEntry => {
      const now = Date.now();
      const nextStation = getStationById(toStationId) ?? STATIONS[1] ?? STATIONS[0];
      const nextName = nextStation ? getStationDisplayName(nextStation, language) : "Shivajinagar";

      const demoPayloads: Record<
        FinalAlertLevel,
        {
          translation: string;
          originalText: string;
          originalLanguage: "mr" | "hi" | "en";
          headline?: string;
          staffInstructionLine?: string;
          affectsMyJourney: boolean;
        }
      > = {
        routine: {
          translation:
            language === "mr"
              ? `पुढील स्थानक ${nextName} आहे.`
              : language === "hi"
                ? `अगला स्टेशन ${nextName} है।`
                : `Next station is ${nextName}.`,
          originalText: `पुढील स्थानक ${nextStation?.en ?? "Shivajinagar"} आहे.`,
          originalLanguage: "mr",
          affectsMyJourney: false,
        },
        change: {
          translation:
            language === "mr"
              ? `ही ट्रेन पुढील स्थानक ${nextName} येथे समाप्त होईल.`
              : language === "hi"
                ? `यह ट्रेन अगले स्टेशन ${nextName} पर समाप्त होगी।`
                : `This train will terminate at ${nextName}.`,
          originalText: "ध्यान दें: यह ट्रेन अगले स्टेशन पर समाप्त हो जाएगी।",
          originalLanguage: "hi",
          affectsMyJourney: true,
        },
        possible_emergency: {
          translation: `${
            language === "mr"
              ? "कृपया ट्रेनमधून [अस्पष्ट] उतरा."
              : language === "hi"
                ? "कृपया ट्रेन से [अस्पष्ट] उतरें।"
                : "Please [unclear] leave the train."
          }\n${STAFF_INSTRUCTION_LINE[language]}`,
          originalText: "लक्ष द्या: कृपया ट्रेनमधून [unclear] उतरा.",
          originalLanguage: "mr",
          headline: POSSIBLE_EMERGENCY_HEADLINE[language],
          staffInstructionLine: STAFF_INSTRUCTION_LINE[language],
          affectsMyJourney: true,
        },
        emergency: {
          translation: `${
            language === "mr"
              ? "लक्ष द्या: कृपया पुढील स्थानकावर ट्रेनमधून उतरा."
              : language === "hi"
                ? "ध्यान दें: कृपया अगले स्टेशन पर ट्रेन से उतरें।"
                : "Attention: Please leave the train at the next station."
          }\n${STAFF_INSTRUCTION_LINE[language]}`,
          originalText: "लक्ष द्या: कृपया पुढील स्थानकावर ट्रेनमधून उतरा.",
          originalLanguage: "mr",
          staffInstructionLine: STAFF_INSTRUCTION_LINE[language],
          affectsMyJourney: true,
        },
        unclear: {
          translation: UNCLEAR_HEADLINE[language],
          originalText: "[unclear]",
          originalLanguage: "mr",
          affectsMyJourney: false,
        },
      };

      const payload = demoPayloads[level];
      const entry: CaptionEntry = {
        id: `demo-${now}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: now,
        timeLabel: formatTimeLabel(now),
        level,
        translation: payload.translation,
        originalText: payload.originalText,
        originalLanguage: payload.originalLanguage,
        originalVersions: [{ language: payload.originalLanguage, text: payload.originalText }],
        affectsMyJourney: payload.affectsMyJourney,
        stationsMentioned: nextStation ? [nextStation.en] : [],
        correctedStations: [],
        staffInstructionLine: payload.staffInstructionLine,
        headline: payload.headline,
        isDemo: true,
      };

      setCaptions((prev) => [entry, ...prev]);
      setActiveCaption(entry);
      if (level === "emergency") {
        setIsEmergencyOpen(true);
      } else {
        setIsEmergencyOpen(false);
      }

      return entry;
    },
    [toStationId],
  );

  const dismissEmergency = useCallback(() => {
    setIsEmergencyOpen(false);
  }, []);

  const acknowledgeActiveAlert = useCallback(() => {
    setActiveCaption((prev) => {
      if (!prev) return null;
      return { ...prev, level: "routine", headline: undefined };
    });
  }, []);

  const setActiveCaptionLevel = useCallback((level: FinalAlertLevel | null) => {
    if (!level) {
      setActiveCaption(null);
      return;
    }
    setActiveCaption((prev) => (prev ? { ...prev, level } : null));
  }, []);

  const getRecentAnnouncements = useCallback((): RecentAnnouncement[] => {
    return captions.slice(0, 3).map((item) => ({
      original_text: item.originalText,
      level: item.level,
      timestamp: item.timestamp,
    }));
  }, [captions]);

  const resetJourneyCaptions = useCallback(() => {
    setCaptions([]);
    setActiveCaption(null);
    setIsEmergencyOpen(false);
  }, []);

  return (
    <JourneyContext.Provider
      value={{
        fromStationId,
        toStationId,
        setFromStationId,
        setToStationId,
        captions,
        activeCaption,
        isEmergencyOpen,
        setActiveCaptionLevel,
        applyAnnounceResponse,
        triggerDemoAlert,
        dismissEmergency,
        acknowledgeActiveAlert,
        getRecentAnnouncements,
        resetJourneyCaptions,
      }}
    >
      {children}
    </JourneyContext.Provider>
  );
}

export function useJourney() {
  const ctx = useContext(JourneyContext);
  if (!ctx) {
    throw new Error("useJourney must be used inside JourneyProvider");
  }
  return ctx;
}
