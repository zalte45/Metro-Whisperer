import type { FinalAlertLevel } from "./types";

export interface VibrationConfig {
  pattern: number[];
  repeatMs?: number;
  repeatCount?: number;
  label: string;
}

export const SPEECH_DETECTED_VIBRATION: number[] = [80];

export const VIBRATION_PATTERNS: Record<FinalAlertLevel, VibrationConfig> = {
  routine: {
    pattern: [150],
    label: "1 short vibration",
  },
  change: {
    pattern: [400, 200, 400, 200, 400],
    repeatMs: 3000,
    repeatCount: 1,
    label: "3 long vibrations · repeats once",
  },
  possible_emergency: {
    pattern: [300, 150, 300, 150, 300, 150, 300],
    repeatMs: 4000,
    label: "Urgent pulses · repeating",
  },
  emergency: {
    pattern: [700, 200, 700, 200, 700],
    repeatMs: 3000,
    label: "Emergency pattern · repeating",
  },
  unclear: {
    pattern: [60],
    label: "1 gentle vibration",
  },
};
