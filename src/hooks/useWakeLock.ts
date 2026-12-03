"use client";

import { useCallback, useEffect, useRef, useState } from "react";

interface WakeLockSentinelLike {
  released: boolean;
  release: () => Promise<void>;
}

interface NavigatorWithWakeLock {
  wakeLock?: {
    request: (type: "screen") => Promise<WakeLockSentinelLike>;
  };
}

export function useWakeLock(active: boolean) {
  const sentinelRef = useRef<WakeLockSentinelLike | null>(null);
  const wasHiddenWhileActiveRef = useRef(false);
  const [wasPausedInBackground, setWasPausedInBackground] = useState(false);

  const acquireWakeLock = useCallback(async () => {
    if (typeof navigator === "undefined" || document.visibilityState !== "visible") return;
    const nav = navigator as unknown as NavigatorWithWakeLock;
    if (!nav.wakeLock) return;
    try {
      if (sentinelRef.current && !sentinelRef.current.released) return;
      sentinelRef.current = await nav.wakeLock.request("screen");
    } catch {
      // Wake Lock can be denied on low battery or unsupported browsers.
    }
  }, []);

  const releaseWakeLock = useCallback(async () => {
    const sentinel = sentinelRef.current;
    sentinelRef.current = null;
    if (sentinel && !sentinel.released) {
      try {
        await sentinel.release();
      } catch {
        // Ignore release errors.
      }
    }
  }, []);

  useEffect(() => {
    if (active) {
      void acquireWakeLock();
    } else {
      wasHiddenWhileActiveRef.current = false;
      void releaseWakeLock();
    }
  }, [active, acquireWakeLock, releaseWakeLock]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!active) return;
      if (document.visibilityState === "hidden") {
        wasHiddenWhileActiveRef.current = true;
      } else if (document.visibilityState === "visible") {
        if (wasHiddenWhileActiveRef.current) {
          wasHiddenWhileActiveRef.current = false;
          setWasPausedInBackground(true);
        }
        void acquireWakeLock();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      void releaseWakeLock();
    };
  }, [active, acquireWakeLock, releaseWakeLock]);

  const dismissBackgroundNotice = useCallback(() => {
    setWasPausedInBackground(false);
  }, []);

  return {
    wasPausedInBackground,
    dismissBackgroundNotice,
  };
}
