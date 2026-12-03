"use client";

import { Button, Icon, VibrationBadge } from "@/components/ui";
import { useSettings } from "@/context/SettingsContext";
import {
  POSSIBLE_EMERGENCY_HEADLINE,
  STAFF_INSTRUCTION_LINE,
  UI_STRINGS,
} from "@/lib/translations";
import type { CaptionEntry } from "@/lib/types";

export function AlertCard({
  caption,
  onAcknowledge,
  onShowEmergency,
}: {
  caption: CaptionEntry;
  onAcknowledge: () => void;
  onShowEmergency: () => void;
}) {
  const { language, demoMode } = useSettings();
  const strings = UI_STRINGS[language];

  if (caption.level === "routine") {
    return (
      <section className="caption-card routine-card" aria-live="polite" aria-atomic="true">
        <div className="caption-top">
          <span className="status-chip status-routine">
            <Icon name="captions" size={14} />
            <span>{strings.routineLabel}</span>
          </span>
          <div className="caption-top-meta">
            {demoMode && typeof caption.latencyMs === "number" && (
              <span className="latency-badge">{caption.latencyMs} ms</span>
            )}
            <time>{caption.timeLabel}</time>
          </div>
        </div>
        <p className="caption-main" lang={language}>
          {caption.translation}
        </p>
        {caption.originalText && (
          <div className="caption-original">
            <span>ORIGINAL · {caption.originalLanguage.toUpperCase()}</span>
            <p>{caption.originalText}</p>
          </div>
        )}
        <div className="caption-footer">
          <VibrationBadge level="routine" />
          {caption.originalVersions.length > 1 && (
            <span className="merged">
              <Icon name="translate" size={16} />
              {caption.originalVersions.length} announcements merged
            </span>
          )}
        </div>
      </section>
    );
  }

  if (caption.level === "change") {
    return (
      <section
        className="alert-card change-alert"
        role="alert"
        aria-live="assertive"
        aria-atomic="true"
      >
        <div className="alert-icon">
          <Icon name="warning" size={27} />
        </div>
        <div className="alert-heading">
          <span>
            <Icon name="warning" size={14} />
            {strings.changeBannerLabel}
          </span>
          <time>{caption.timeLabel}</time>
          <h2 lang={language}>{caption.translation}</h2>
        </div>
        {caption.affectsMyJourney && (
          <div className="change-explanation">
            <span>AFFECTS YOUR JOURNEY</span>
            <p>This announcement may change your planned route.</p>
          </div>
        )}
        {caption.originalText && (
          <div className="original-block">
            <span>ORIGINAL · {caption.originalLanguage.toUpperCase()}</span>
            <p>{caption.originalText}</p>
          </div>
        )}
        <VibrationBadge level="change" />
        <div className="staff-reminder">
          <Icon name="info" size={20} />
          <strong>{strings.checkStaffReminder}</strong>
        </div>
        {demoMode && typeof caption.latencyMs === "number" && (
          <div style={{ marginTop: 10 }}>
            <span className="latency-badge">Gemini latency: {caption.latencyMs} ms</span>
          </div>
        )}
        <div className="alert-actions">
          <button type="button" className="text-button" onClick={onAcknowledge}>
            {strings.acknowledge}
          </button>
        </div>
      </section>
    );
  }

  if (caption.level === "possible_emergency") {
    const staffLine = caption.staffInstructionLine ?? STAFF_INSTRUCTION_LINE[language];
    const headline = caption.headline ?? POSSIBLE_EMERGENCY_HEADLINE[language];
    const displayTranslation = caption.translation.replace(staffLine, "").trim();

    return (
      <section
        className="alert-card possible-alert"
        role="alert"
        aria-live="assertive"
        aria-atomic="true"
      >
        <div className="alert-icon">
          <Icon name="warning" size={27} />
        </div>
        <div className="alert-heading">
          <span>
            <Icon name="warning" size={14} />
            {strings.possibleBannerLabel}
          </span>
          <time>{caption.timeLabel}</time>
          <h2 lang={language}>{headline}</h2>
        </div>
        {displayTranslation && (
          <p className="uncertainty-copy" lang={language}>
            {displayTranslation}
          </p>
        )}
        {caption.originalText && (
          <div className="original-block">
            <span>ORIGINAL · {caption.originalLanguage.toUpperCase()}</span>
            <p>{caption.originalText}</p>
          </div>
        )}
        <VibrationBadge level="possible_emergency" />
        <div className="staff-reminder">
          <Icon name="shield" size={20} />
          <strong>{staffLine}</strong>
        </div>
        {demoMode && typeof caption.latencyMs === "number" && (
          <div style={{ marginTop: 10 }}>
            <span className="latency-badge">Gemini latency: {caption.latencyMs} ms</span>
          </div>
        )}
        <div className="alert-actions">
          <Button variant="amber" onClick={onAcknowledge}>
            {strings.keepListening}
          </Button>
          {caption.isDemo && (
            <button type="button" className="text-button" onClick={onShowEmergency}>
              Preview confirmed emergency
            </button>
          )}
        </div>
      </section>
    );
  }

  if (caption.level === "emergency") {
    // Summary card when EmergencyScreen overlay was dismissed while keeping it in view
    const staffLine = caption.staffInstructionLine ?? STAFF_INSTRUCTION_LINE[language];
    const displayTranslation = caption.translation.replace(staffLine, "").trim();

    return (
      <section
        className="alert-card change-alert"
        role="alert"
        aria-live="assertive"
        aria-atomic="true"
      >
        <div className="alert-icon">
          <Icon name="warning" size={27} />
        </div>
        <div className="alert-heading">
          <span>
            <Icon name="warning" size={14} />
            {strings.emergencyBannerLabel}
          </span>
          <time>{caption.timeLabel}</time>
          <h2 lang={language}>{displayTranslation}</h2>
        </div>
        {caption.originalText && (
          <div className="original-block">
            <span>ORIGINAL · {caption.originalLanguage.toUpperCase()}</span>
            <p>{caption.originalText}</p>
          </div>
        )}
        <div className="staff-reminder">
          <Icon name="shield" size={20} />
          <strong>{staffLine}</strong>
        </div>
        <div className="alert-actions">
          <Button variant="danger" onClick={onShowEmergency}>
            Open full-screen alert
          </Button>
        </div>
      </section>
    );
  }

  // Unclear state
  return (
    <section
      className="alert-card unclear-alert"
      role="alert"
      aria-live="assertive"
      aria-atomic="true"
    >
      <div className="alert-icon">
        <Icon name="captions" size={26} />
      </div>
      <div className="alert-heading">
        <span>
          <Icon name="info" size={14} />
          {strings.unclearBannerLabel}
        </span>
        <time>{caption.timeLabel}</time>
        <h2 lang={language}>{caption.translation}</h2>
      </div>
      <p className="uncertainty-copy">
        No reliable caption could be created from the audio clip.
      </p>
      <VibrationBadge level="unclear" />
      <Button variant="secondary" onClick={onAcknowledge}>
        {strings.continueListening}
      </Button>
    </section>
  );
}
