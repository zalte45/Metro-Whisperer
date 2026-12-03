"use client";

import { Icon } from "@/components/ui";
import { useJourney } from "@/context/JourneyContext";
import { useSettings } from "@/context/SettingsContext";
import { UI_STRINGS } from "@/lib/translations";
import type { FinalAlertLevel } from "@/lib/types";

const LEVEL_LABELS: Record<FinalAlertLevel, string> = {
  routine: "ROUTINE",
  change: "JOURNEY CHANGE",
  possible_emergency: "POSSIBLE ALERT",
  emergency: "EMERGENCY",
  unclear: "UNCLEAR",
};

export function CaptionHistory() {
  const { language, demoMode } = useSettings();
  const { captions } = useJourney();
  const strings = UI_STRINGS[language];

  return (
    <div className="tab-page history-page">
      <div className="tab-title">
        <p className="eyebrow">YOUR JOURNEY</p>
        <h1>Live captions</h1>
        <span>Today · Pink Line (Civil Court ↔ Maan)</span>
      </div>

      <div className="history-summary">
        <Icon name="captions" />
        <div>
          <strong>
            {captions.length} {captions.length === 1 ? "announcement" : "announcements"}
          </strong>
          <span>{strings.captionedInLabel}</span>
        </div>
        <span className="live-pill">
          <i /> LIVE
        </span>
      </div>

      {captions.length === 0 ? (
        <div className="history-end" style={{ marginTop: 28 }}>
          <span />
          <p>{strings.noCaptionsYet}</p>
          <span />
        </div>
      ) : (
        <>
          <div className="timeline">
            {captions.map((item) => (
              <article className="history-item" key={item.id}>
                <div className="timeline-time">
                  <time>{item.timeLabel}</time>
                  <i className={item.level} />
                </div>
                <div className="history-card">
                  <div className="history-label">
                    <span className={`mini-chip ${item.level}`}>
                      <Icon
                        name={
                          item.level === "change" ||
                          item.level === "possible_emergency" ||
                          item.level === "emergency"
                            ? "warning"
                            : "captions"
                        }
                        size={12}
                      />
                      <span>{LEVEL_LABELS[item.level]}</span>
                    </span>
                    <small>
                      ORIGINAL · {item.originalLanguage.toUpperCase()}
                      {demoMode && typeof item.latencyMs === "number"
                        ? ` · ${item.latencyMs} ms`
                        : ""}
                    </small>
                  </div>

                  <p lang={language}>{item.translation}</p>

                  {item.originalVersions.length > 0 && (
                    <details className="history-details">
                      <summary>
                        <Icon name="chevron" size={14} />
                        <span>
                          Show original text (
                          {item.originalVersions
                            .map((v) => v.language.toUpperCase())
                            .join(" / ")}
                          )
                        </span>
                      </summary>
                      {item.originalVersions.map((ver, idx) => (
                        <blockquote key={`${ver.language}-${idx}`}>
                          <strong>{ver.language.toUpperCase()}:</strong> {ver.text}
                        </blockquote>
                      ))}
                    </details>
                  )}

                  {item.originalVersions.length > 1 && (
                    <span className="merged-note">
                      <Icon name="translate" size={15} />
                      {item.originalVersions.length} language versions merged
                    </span>
                  )}

                  {item.correctedStations.map((corr, idx) => (
                    <span className="corrected-note" key={`${corr.from}-${idx}`}>
                      <Icon name="check" size={15} />“{corr.from}” corrected to “{corr.to}”
                    </span>
                  ))}
                </div>
              </article>
            ))}
          </div>

          <div className="history-end">
            <span />
            <p>You’re all caught up</p>
            <span />
          </div>
        </>
      )}
    </div>
  );
}
