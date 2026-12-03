"use client";

import { useEffect, useRef } from "react";
import { Icon, VibrationBadge } from "@/components/ui";
import { useSettings } from "@/context/SettingsContext";
import { STAFF_INSTRUCTION_LINE, UI_STRINGS } from "@/lib/translations";
import type { CaptionEntry } from "@/lib/types";

export function EmergencyScreen({
  caption,
  onDismiss,
}: {
  caption: CaptionEntry;
  onDismiss: () => void;
}) {
  const { language } = useSettings();
  const strings = UI_STRINGS[language];
  const staffLine = caption.staffInstructionLine ?? STAFF_INSTRUCTION_LINE[language];
  const mainTranslation = caption.translation.replace(staffLine, "").trim() || caption.translation;

  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    containerRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onDismiss();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onDismiss]);

  return (
    <div
      ref={containerRef}
      tabIndex={-1}
      className="emergency-screen"
      role="alert"
      aria-live="assertive"
      aria-atomic="true"
    >
      <div className="emergency-radar" aria-hidden="true">
        <span />
        <span />
        <div>
          <Icon name="warning" size={36} strokeWidth={2.2} />
        </div>
      </div>
      <div className="emergency-label">
        <Icon name="warning" size={14} />
        <span>{strings.emergencyBannerLabel}</span>
      </div>
      <h1 lang={language}>{mainTranslation}</h1>
      {caption.originalText && (
        <div className="emergency-original">
          <span>ORIGINAL ANNOUNCEMENT · {caption.originalLanguage.toUpperCase()}</span>
          <p>{caption.originalText}</p>
        </div>
      )}
      <VibrationBadge level="emergency" inverse />
      <div className="emergency-instruction">
        <Icon name="shield" size={29} />
        <strong>{staffLine}</strong>
      </div>
      <p className="emergency-trust">
        Translation preserves the original announcement. No additional safety advice has been
        added.
      </p>
      <button type="button" className="emergency-dismiss" onClick={onDismiss}>
        {strings.dismiss}
      </button>
    </div>
  );
}
