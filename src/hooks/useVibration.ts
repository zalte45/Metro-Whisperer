"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSettings } from "@/context/SettingsContext";
import { SPEECH_DETECTED_VIBRATION, VIBRATION_PATTERNS } from "@/lib/vibrationPatterns";
import type { FinalAlertLevel } from "@/lib/types";

export type FlashVariant = "routine" | "change" | "emergency" | null;

export function useVibration() {
  const { vibration } = useSettings();
  const [flashVariant, setFlashVariant] = useState<FlashVariant>(null);
  const repeatTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const flashTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const repeatCountRef = useRef(0);

  const isRepeatingRef = useRef(false);

  const stopRepeating = useCallback(() => {
    const wasRepeating = isRepeatingRef.current || repeatTimerRef.current !== null;
    if (repeatTimerRef.current) {
      clearInterval(repeatTimerRef.current);
      repeatTimerRef.current = null;
    }
    repeatCountRef.current = 0;
    isRepeatingRef.current = false;
    if (
      wasRepeating &&
      typeof navigator !== "undefined" &&
      typeof navigator.vibrate === "function"
    ) {
      try {
        navigator.vibrate(0);
      } catch {
        // Ignore vibrate cancel failures.
      }
    }
  }, []);

  const triggerFlash = useCallback((variant: Exclude<FlashVariant, null>) => {
    if (flashTimerRef.current) {
      clearTimeout(flashTimerRef.current);
    }
    setFlashVariant(null);
    requestAnimationFrame(() => {
      setFlashVariant(variant);
    });
    flashTimerRef.current = setTimeout(() => {
      setFlashVariant(null);
    }, 550);
  }, []);

  const runPattern = useCallback(
    (pattern: number[], flashType: Exclude<FlashVariant, null>) => {
      if (!vibration) return;
      const supportsVibrate =
        typeof navigator !== "undefined" && typeof navigator.vibrate === "function";
      let vibrated = false;
      if (supportsVibrate) {
        try {
          vibrated = navigator.vibrate(pattern);
        } catch {
          vibrated = false;
        }
      }
      if (!vibrated) {
        triggerFlash(flashType);
      }
    },
    [vibration, triggerFlash],
  );

  const triggerSpeechDetected = useCallback(() => {
    runPattern(SPEECH_DETECTED_VIBRATION, "routine");
  }, [runPattern]);

  const triggerAlertVibration = useCallback(
    (level: FinalAlertLevel) => {
      stopRepeating();
      if (!vibration) return;

      const config = VIBRATION_PATTERNS[level];
      const flashType: Exclude<FlashVariant, null> =
        level === "emergency"
          ? "emergency"
          : level === "change" || level === "possible_emergency"
            ? "change"
            : "routine";

      runPattern(config.pattern, flashType);

      if (config.repeatMs) {
        isRepeatingRef.current = true;
        repeatTimerRef.current = setInterval(() => {
          repeatCountRef.current += 1;
          if (config.repeatCount && repeatCountRef.current > config.repeatCount) {
            stopRepeating();
            return;
          }
          runPattern(config.pattern, flashType);
        }, config.repeatMs);
      }
    },
    [vibration, runPattern, stopRepeating],
  );

  useEffect(() => {
    return () => {
      stopRepeating();
      if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
    };
  }, [stopRepeating]);

  return {
    flashVariant,
    triggerSpeechDetected,
    triggerAlertVibration,
    stopRepeating,
  };
}
