"use client";

import { AlertCard } from "@/components/app/AlertCard";
import { RouteProgress } from "@/components/app/RouteProgress";
import { Icon } from "@/components/ui";
import { useJourney } from "@/context/JourneyContext";
import { useSettings } from "@/context/SettingsContext";
import { UI_STRINGS } from "@/lib/translations";

export function LiveJourney({
  offline,
  isListening,
  speechInProgress,
  isUploading,
  micPermissionDenied,
  onStartListening,
  onStopListening,
  onEndJourney,
  onShowEmergency,
  onAcknowledgeAlert,
}: {
  offline: boolean;
  isListening: boolean;
  speechInProgress: boolean;
  isUploading: boolean;
  micPermissionDenied: boolean;
  onStartListening: () => void;
  onStopListening: () => void;
  onEndJourney: () => void;
  onShowEmergency: () => void;
  onAcknowledgeAlert: () => void;
}) {
  const { language } = useSettings();
  const { activeCaption } = useJourney();
  const strings = UI_STRINGS[language];

  let statusTitle = strings.listeningPaused;
  let statusSubtitle = "Tap Start listening to capture metro announcements";
  let statusClass = "is-paused";

  if (offline) {
    statusTitle = strings.listeningOffline;
    statusSubtitle = strings.offlineBannerBody;
    statusClass = "is-offline";
  } else if (micPermissionDenied) {
    statusTitle = strings.listeningNeedsMic;
    statusSubtitle = strings.micPermissionBanner;
    statusClass = "is-offline";
  } else if (speechInProgress) {
    statusTitle = strings.listeningSpeech;
    statusSubtitle = "Recording announcement clip…";
    statusClass = "is-speech";
  } else if (isListening) {
    statusTitle = strings.listeningActive;
    statusSubtitle = isUploading
      ? "Processing clip with Gemini…"
      : "Keep this screen open · Screen stays awake";
    statusClass = "";
  }

  return (
    <div className="journey-page">
      <div className={`listening ${statusClass}`} role="status" aria-live="polite">
        <div className="mic-pulse">
          {isListening && !offline && <span />}
          <Icon name={offline ? "wifi-off" : "mic"} size={24} />
        </div>
        <div>
          <strong>{statusTitle}</strong>
          <small>{statusSubtitle}</small>
        </div>
        {!offline && (
          <button
            type="button"
            className="listening-action"
            onClick={isListening ? onStopListening : onStartListening}
          >
            {isListening ? strings.stopListening : strings.startListening}
          </button>
        )}
      </div>

      <RouteProgress />

      <div className="section-title">
        <div>
          <span>LIVE CAPTION</span>
          <i>{activeCaption ? `Updated at ${activeCaption.timeLabel}` : "Live audio stream"}</i>
        </div>
      </div>

      {activeCaption ? (
        <AlertCard
          caption={activeCaption}
          onAcknowledge={onAcknowledgeAlert}
          onShowEmergency={onShowEmergency}
        />
      ) : (
        <section className="caption-card routine-card" aria-live="polite">
          <div className="caption-top">
            <span className="status-chip status-routine">
              <Icon name="mic" size={14} />
              <span>READY</span>
            </span>
          </div>
          <p className="caption-main" style={{ fontSize: 19 }}>
            {strings.noCaptionsYet}
          </p>
          <p className="uncertainty-copy" style={{ margin: 0 }}>
            Gemini transcribes, filters background noise, and translates official Pune Metro
            announcements into your chosen language.
          </p>
        </section>
      )}

      <button type="button" className="end-journey" onClick={onEndJourney}>
        {strings.endJourney}
      </button>
    </div>
  );
}
