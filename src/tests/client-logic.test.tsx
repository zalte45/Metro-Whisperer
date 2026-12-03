// @vitest-environment jsdom

import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SettingsProvider, useSettings } from "@/context/SettingsContext";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { useVibration } from "@/hooks/useVibration";
import { VIBRATION_PATTERNS } from "@/lib/vibrationPatterns";
import type { FinalAlertLevel } from "@/lib/types";

describe("vibrationPatterns", () => {
  it("defines spec-compliant patterns for every alert level", () => {
    const levels: FinalAlertLevel[] = [
      "routine",
      "change",
      "possible_emergency",
      "emergency",
      "unclear",
    ];
    for (const level of levels) {
      expect(VIBRATION_PATTERNS[level]).toBeDefined();
      expect(VIBRATION_PATTERNS[level].pattern.length).toBeGreaterThan(0);
    }

    expect(VIBRATION_PATTERNS.routine.pattern).toEqual([150]);
    expect(VIBRATION_PATTERNS.change.pattern).toEqual([400, 200, 400, 200, 400]);
    expect(VIBRATION_PATTERNS.possible_emergency.pattern).toEqual([
      300, 150, 300, 150, 300, 150, 300,
    ]);
    expect(VIBRATION_PATTERNS.emergency.pattern).toEqual([700, 200, 700, 200, 700]);
    expect(VIBRATION_PATTERNS.unclear.pattern).toEqual([60]);
  });
});

describe("SettingsContext", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("persists settings to localStorage", () => {
    const wrapper = ({ children }: { children: ReactNode }) => (
      <SettingsProvider>{children}</SettingsProvider>
    );

    const { result } = renderHook(() => useSettings(), { wrapper });

    act(() => {
      result.current.setLanguage("mr");
      result.current.setLargeText(true);
      result.current.setContrast(true);
      result.current.setVibration(false);
    });

    expect(result.current.language).toBe("mr");
    expect(result.current.largeText).toBe(true);
    expect(result.current.contrast).toBe(true);
    expect(result.current.vibration).toBe(false);

    const saved = JSON.parse(
      window.localStorage.getItem("metro-whisperer-settings") || "{}",
    );
    expect(saved.language).toBe("mr");
    expect(saved.largeText).toBe(true);
    expect(saved.contrast).toBe(true);
    expect(saved.vibration).toBe(false);
  });

  it("falls back cleanly to defaults when localStorage throws", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("SecurityError");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("QuotaExceededError");
    });

    const wrapper = ({ children }: { children: ReactNode }) => (
      <SettingsProvider>{children}</SettingsProvider>
    );

    const { result } = renderHook(() => useSettings(), { wrapper });
    expect(result.current.language).toBe("en");
    expect(result.current.vibration).toBe(true);

    act(() => {
      result.current.setLanguage("hi");
    });
    expect(result.current.language).toBe("hi");
  });
});

describe("useVibration", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("calls navigator.vibrate only when vibration setting is on", () => {
    const vibrateMock = vi.fn().mockReturnValue(true);
    Object.defineProperty(navigator, "vibrate", {
      configurable: true,
      value: vibrateMock,
    });

    const wrapper = ({ children }: { children: ReactNode }) => (
      <SettingsProvider>{children}</SettingsProvider>
    );

    const { result } = renderHook(
      () => ({
        settings: useSettings(),
        vib: useVibration(),
      }),
      { wrapper },
    );

    act(() => {
      result.current.vib.triggerAlertVibration("routine");
    });
    expect(vibrateMock).toHaveBeenCalledWith([150]);

    vibrateMock.mockClear();
    act(() => {
      result.current.settings.setVibration(false);
    });
    act(() => {
      result.current.vib.triggerAlertVibration("routine");
    });
    expect(vibrateMock).not.toHaveBeenCalled();
  });

  it("falls back to screen flash when navigator.vibrate is unavailable", () => {
    Object.defineProperty(navigator, "vibrate", {
      configurable: true,
      value: undefined,
    });

    vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
      cb(0);
      return 1;
    });

    const wrapper = ({ children }: { children: ReactNode }) => (
      <SettingsProvider>{children}</SettingsProvider>
    );

    const { result } = renderHook(() => useVibration(), { wrapper });
    act(() => {
      result.current.triggerAlertVibration("change");
    });
    expect(result.current.flashVariant).toBe("change");
  });
});

describe("useOnlineStatus", () => {
  it("reacts to browser online and offline events", () => {
    Object.defineProperty(navigator, "onLine", {
      configurable: true,
      get: () => true,
    });

    const { result } = renderHook(() => useOnlineStatus());
    expect(result.current).toBe(true);

    act(() => {
      Object.defineProperty(navigator, "onLine", {
        configurable: true,
        get: () => false,
      });
      window.dispatchEvent(new Event("offline"));
    });
    expect(result.current).toBe(false);

    act(() => {
      Object.defineProperty(navigator, "onLine", {
        configurable: true,
        get: () => true,
      });
      window.dispatchEvent(new Event("online"));
    });
    expect(result.current).toBe(true);
  });
});
