"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import type { LanguageCode } from "@/lib/types";

interface PersistedSettings {
  language: LanguageCode;
  largeText: boolean;
  contrast: boolean;
  vibration: boolean;
  demoMode: boolean;
}

const DEFAULT_SETTINGS: PersistedSettings = {
  language: "en",
  largeText: false,
  contrast: false,
  vibration: true,
  demoMode: false,
};

const STORAGE_KEY = "metro-whisperer-settings";
const listeners = new Set<() => void>();
let cachedRaw: string | null = null;
let cachedSnapshot: PersistedSettings = DEFAULT_SETTINGS;
let inMemoryFallback: PersistedSettings = DEFAULT_SETTINGS;

interface SettingsContextValue extends PersistedSettings {
  demoOffline: boolean;
  setLanguage: (language: LanguageCode) => void;
  setLargeText: (value: boolean) => void;
  setContrast: (value: boolean) => void;
  setVibration: (value: boolean) => void;
  setDemoMode: (value: boolean) => void;
  setDemoOffline: (value: boolean) => void;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

function parseStoredSettings(raw: string | null): PersistedSettings {
  if (!raw) return DEFAULT_SETTINGS;
  try {
    const parsed = JSON.parse(raw) as Partial<PersistedSettings>;
    return {
      language:
        parsed.language === "mr" || parsed.language === "hi" || parsed.language === "en"
          ? parsed.language
          : DEFAULT_SETTINGS.language,
      largeText:
        typeof parsed.largeText === "boolean"
          ? parsed.largeText
          : DEFAULT_SETTINGS.largeText,
      contrast:
        typeof parsed.contrast === "boolean"
          ? parsed.contrast
          : DEFAULT_SETTINGS.contrast,
      vibration:
        typeof parsed.vibration === "boolean"
          ? parsed.vibration
          : DEFAULT_SETTINGS.vibration,
      demoMode:
        typeof parsed.demoMode === "boolean"
          ? parsed.demoMode
          : DEFAULT_SETTINGS.demoMode,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function getSnapshot(): PersistedSettings {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw !== cachedRaw) {
      cachedRaw = raw;
      cachedSnapshot = parseStoredSettings(raw);
    }
    return cachedSnapshot;
  } catch {
    return inMemoryFallback;
  }
}

function getServerSnapshot(): PersistedSettings {
  return DEFAULT_SETTINGS;
}

function subscribe(callback: () => void) {
  listeners.add(callback);
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) callback();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", onStorage);
  };
}

function updateStoredSettings(updater: (prev: PersistedSettings) => PersistedSettings) {
  const next = updater(getSnapshot());
  const serialized = JSON.stringify(next);
  cachedRaw = serialized;
  cachedSnapshot = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, serialized);
  } catch {
    inMemoryFallback = next;
  }
  for (const listener of listeners) {
    listener();
  }
}

export function SettingsProvider({ children }: { children: ReactNode }) {
  const settings = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const [demoOffline, setDemoOffline] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("large-text", settings.largeText);
    root.classList.toggle("high-contrast", settings.contrast);
    root.lang = settings.language;
  }, [settings.largeText, settings.contrast, settings.language]);

  const setLanguage = useCallback(
    (language: LanguageCode) => updateStoredSettings((prev) => ({ ...prev, language })),
    [],
  );
  const setLargeText = useCallback(
    (largeText: boolean) => updateStoredSettings((prev) => ({ ...prev, largeText })),
    [],
  );
  const setContrast = useCallback(
    (contrast: boolean) => updateStoredSettings((prev) => ({ ...prev, contrast })),
    [],
  );
  const setVibration = useCallback(
    (vibration: boolean) => updateStoredSettings((prev) => ({ ...prev, vibration })),
    [],
  );
  const setDemoMode = useCallback(
    (demoMode: boolean) => updateStoredSettings((prev) => ({ ...prev, demoMode })),
    [],
  );

  return (
    <SettingsContext.Provider
      value={{
        ...settings,
        demoOffline,
        setLanguage,
        setLargeText,
        setContrast,
        setVibration,
        setDemoMode,
        setDemoOffline,
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) {
    throw new Error("useSettings must be used inside SettingsProvider");
  }
  return ctx;
}
