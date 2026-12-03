"use client";

import { useEffect, useRef, useState } from "react";
import { CaptionHistory } from "@/components/app/CaptionHistory";
import { EmergencyScreen } from "@/components/app/EmergencyScreen";
import { LiveJourney } from "@/components/app/LiveJourney";
import { Settings } from "@/components/app/Settings";
import { StatusBanner } from "@/components/app/StatusBanner";
import { Brand, Icon, type IconName } from "@/components/ui";
import { useJourney } from "@/context/JourneyContext";
import { useSettings } from "@/context/SettingsContext";
import type { FinalAlertLevel, Tab } from "@/lib/types";

function BottomNav({ tab, setTab }: { tab: Tab; setTab: (tab: Tab) => void }) {
  const items: { id: Tab; label: string; icon: IconName }[] = [
    { id: "journey", label: "Journey", icon: "journey" },
    { id: "captions", label: "Captions", icon: "captions" },
    { id: "settings", label: "Settings", icon: "settings" },
  ];

  return (
    <nav className="bottom-nav" aria-label="Main navigation">
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          className={tab === item.id ? "active" : ""}
          aria-current={tab === item.id ? "page" : undefined}
          onClick={() => setTab(item.id)}
        >
          <span>
            <Icon name={item.icon} size={22} />
          </span>
          {item.label}
        </button>
      ))}
    </nav>
  );
}

export function MainApp({
  offline,
  connectionError,
  isListening,
  speechInProgress,
  isUploading,
  micPermissionDenied,
  wasPausedInBackground,
  onDismissBackgroundNotice,
  onStartListening,
  onStopListening,
  onEndJourney,
  onTriggerDemoLevel,
  onSendDemoAudio,
  onAcknowledgeAlert,
  onDismissEmergency,
}: {
  offline: boolean;
  connectionError: boolean;
  isListening: boolean;
  speechInProgress: boolean;
  isUploading: boolean;
  micPermissionDenied: boolean;
  wasPausedInBackground: boolean;
  onDismissBackgroundNotice: () => void;
  onStartListening: () => void;
  onStopListening: () => void;
  onEndJourney: () => void;
  onTriggerDemoLevel: (level: FinalAlertLevel) => void;
  onSendDemoAudio: (blob: Blob, mimeType: string) => void;
  onAcknowledgeAlert: () => void;
  onDismissEmergency: () => void;
}) {
  const { language } = useSettings();
  const { activeCaption, isEmergencyOpen, triggerDemoAlert } = useJourney();
  const [tab, setTab] = useState<Tab>("journey");
  const mainRef = useRef<HTMLElement>(null);
  const wasEmergencyOpenRef = useRef(false);

  useEffect(() => {
    if (wasEmergencyOpenRef.current && !isEmergencyOpen) {
      mainRef.current?.focus();
    }
    wasEmergencyOpenRef.current = isEmergencyOpen;
  }, [isEmergencyOpen]);

  if (isEmergencyOpen && activeCaption) {
    return (
      <EmergencyScreen
        caption={activeCaption}
        onDismiss={() => {
          onDismissEmergency();
          setTab("journey");
        }}
      />
    );
  }

  return (
    <main ref={mainRef} tabIndex={-1} className="app-shell">
      <StatusBanner
        offline={offline}
        connectionError={connectionError}
        micPermissionDenied={micPermissionDenied}
        wasPausedInBackground={wasPausedInBackground}
        onRetryMic={onStartListening}
        onDismissBackground={onDismissBackgroundNotice}
      />

      <header className="app-header">
        <Brand />
        <div className="header-actions">
          {offline ? (
            <span className="offline-pill">
              <Icon name="wifi-off" size={15} />
              Offline
            </span>
          ) : (
            <span className="live-pill">
              <i /> LIVE
            </span>
          )}
          <span className="language-pill">{language.toUpperCase()}</span>
        </div>
      </header>

      <div className="app-body">
        {tab === "journey" && (
          <LiveJourney
            offline={offline}
            isListening={isListening}
            speechInProgress={speechInProgress}
            isUploading={isUploading}
            micPermissionDenied={micPermissionDenied}
            onStartListening={onStartListening}
            onStopListening={onStopListening}
            onEndJourney={onEndJourney}
            onShowEmergency={() => {
              if (activeCaption?.level === "emergency") {
                onTriggerDemoLevel("emergency");
              } else {
                triggerDemoAlert("emergency", language);
              }
            }}
            onAcknowledgeAlert={onAcknowledgeAlert}
          />
        )}
        {tab === "captions" && <CaptionHistory />}
        {tab === "settings" && (
          <Settings
            onTriggerDemoLevel={(level) => {
              onTriggerDemoLevel(level);
              if (level !== "emergency") setTab("journey");
            }}
            onSendDemoAudio={(blob, mimeType) => {
              onSendDemoAudio(blob, mimeType);
              setTab("journey");
            }}
          />
        )}
      </div>

      <BottomNav tab={tab} setTab={setTab} />
    </main>
  );
}
