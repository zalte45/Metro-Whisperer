"use client";

import { useCallback, useState } from "react";
import { MainApp } from "@/components/app/MainApp";
import { JourneySetup } from "@/components/onboarding/JourneySetup";
import { LanguageScreen } from "@/components/onboarding/LanguageScreen";
import { Welcome } from "@/components/onboarding/Welcome";
import { Brand, Icon } from "@/components/ui";
import { useJourney } from "@/context/JourneyContext";
import { useSettings } from "@/context/SettingsContext";
import { useAnnouncementListener } from "@/hooks/useAnnouncementListener";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { useVibration } from "@/hooks/useVibration";
import { useWakeLock } from "@/hooks/useWakeLock";
import { getStationById, getStationDisplayName } from "@/lib/stations";
import type { AnnounceApiResponse, FinalAlertLevel, Screen } from "@/lib/types";

export default function HomePage() {
  const [screen, setScreen] = useState<Screen>("welcome");
  const [connectionError, setConnectionError] = useState(false);

  const { language, demoOffline } = useSettings();
  const {
    fromStationId,
    toStationId,
    applyAnnounceResponse,
    triggerDemoAlert,
    dismissEmergency,
    acknowledgeActiveAlert,
    getRecentAnnouncements,
  } = useJourney();

  const browserOnline = useOnlineStatus();
  const effectiveOnline = browserOnline && !demoOffline;

  const {
    flashVariant,
    triggerSpeechDetected,
    triggerAlertVibration,
    stopRepeating,
  } = useVibration();

  const fromStation = getStationById(fromStationId);
  const toStation = getStationById(toStationId);
  const fromName = fromStation ? getStationDisplayName(fromStation, "en") : fromStationId;
  const toName = toStation ? getStationDisplayName(toStation, "en") : toStationId;

  const handleAnnounceResult = useCallback(
    (response: AnnounceApiResponse) => {
      if (!response.show) return;
      const result = applyAnnounceResponse(response);
      if (result.shouldVibrate) {
        triggerAlertVibration(result.level);
      }
    },
    [applyAnnounceResponse, triggerAlertVibration],
  );

  const listener = useAnnouncementListener({
    targetLanguage: language,
    fromStation: fromName,
    toStation: toName,
    getRecentAnnouncements,
    onSpeechDetected: triggerSpeechDetected,
    onResult: handleAnnounceResult,
    onConnectionError: () => setConnectionError(true),
    onConnectionRecovered: () => setConnectionError(false),
    online: effectiveOnline,
  });

  const { wasPausedInBackground, dismissBackgroundNotice } = useWakeLock(
    screen === "app" && listener.isListening,
  );

  const handleStartJourney = () => {
    setScreen("app");
    if (effectiveOnline) {
      void listener.startListening();
    }
  };

  const handleEndJourney = () => {
    listener.stopListening();
    stopRepeating();
    setConnectionError(false);
    setScreen("setup");
  };

  const handleTriggerDemoLevel = (level: FinalAlertLevel) => {
    triggerDemoAlert(level, language);
    triggerAlertVibration(level);
  };

  const handleAcknowledgeAlert = () => {
    stopRepeating();
    acknowledgeActiveAlert();
  };

  const handleDismissEmergency = () => {
    stopRepeating();
    dismissEmergency();
  };

  return (
    <div className="site-frame">
      {flashVariant && (
        <div
          className={`vibration-flash flash-${flashVariant}`}
          aria-hidden="true"
        />
      )}

      <div className="mobile-app">
        {screen === "welcome" && (
          <Welcome onContinue={() => setScreen("language")} />
        )}
        {screen === "language" && (
          <LanguageScreen
            onContinue={() => setScreen("setup")}
            onBack={() => setScreen("welcome")}
          />
        )}
        {screen === "setup" && (
          <JourneySetup
            onStart={handleStartJourney}
            onBack={() => setScreen("language")}
          />
        )}
        {screen === "app" && (
          <MainApp
            offline={!effectiveOnline}
            connectionError={connectionError}
            isListening={listener.isListening}
            speechInProgress={listener.speechInProgress}
            isUploading={listener.isUploading}
            micPermissionDenied={listener.micPermissionDenied}
            wasPausedInBackground={wasPausedInBackground}
            onDismissBackgroundNotice={dismissBackgroundNotice}
            onStartListening={() => void listener.startListening()}
            onStopListening={listener.stopListening}
            onEndJourney={handleEndJourney}
            onTriggerDemoLevel={handleTriggerDemoLevel}
            onSendDemoAudio={listener.uploadAudioBlob}
            onAcknowledgeAlert={handleAcknowledgeAlert}
            onDismissEmergency={handleDismissEmergency}
          />
        )}
      </div>

      <aside className="desktop-context">
        <Brand light />
        <h2>
          Every announcement.
          <br />
          Understood.
        </h2>
        <p>
          We don’t predict when a metro journey goes wrong. We make sure passengers understand
          it when it does.
        </p>
        <div className="desktop-feature">
          <Icon name="captions" />
          <span>
            <strong>Live multilingual captions</strong>
            <small>Marathi, Hindi and English merged clearly by Gemini</small>
          </span>
        </div>
        <div className="desktop-feature">
          <Icon name="vibrate" />
          <span>
            <strong>Meaningful vibration alerts</strong>
            <small>Different patterns for every level of urgency</small>
          </span>
        </div>
        <div className="desktop-feature">
          <Icon name="shield" />
          <span>
            <strong>Designed for trust</strong>
            <small>AI informs. Metro staff decide.</small>
          </span>
        </div>
      </aside>
    </div>
  );
}
