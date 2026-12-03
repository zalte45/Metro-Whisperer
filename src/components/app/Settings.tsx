"use client";

import { useState } from "react";
import { DemoPanel } from "@/components/app/DemoPanel";
import { PrivacySheet } from "@/components/app/PrivacySheet";
import { Icon, Toggle } from "@/components/ui";
import { useSettings } from "@/context/SettingsContext";
import { LANGUAGE_OPTIONS } from "@/lib/translations";
import type { FinalAlertLevel, LanguageCode } from "@/lib/types";

function SettingRow({
  icon,
  title,
  detail,
  control,
}: {
  icon: Parameters<typeof Icon>[0]["name"];
  title: string;
  detail?: string;
  control: React.ReactNode;
}) {
  return (
    <div className="setting-row">
      <div className="setting-icon">
        <Icon name={icon} size={21} />
      </div>
      <div className="setting-copy">
        <strong>{title}</strong>
        {detail && <span>{detail}</span>}
      </div>
      {control}
    </div>
  );
}

export function Settings({
  onTriggerDemoLevel,
  onSendDemoAudio,
}: {
  onTriggerDemoLevel: (level: FinalAlertLevel) => void;
  onSendDemoAudio: (blob: Blob, mimeType: string) => void;
}) {
  const {
    language,
    setLanguage,
    largeText,
    setLargeText,
    vibration,
    setVibration,
    contrast,
    setContrast,
    demoMode,
    setDemoMode,
  } = useSettings();

  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [demoOpen, setDemoOpen] = useState(false);

  return (
    <div className="tab-page settings-page">
      <div className="tab-title">
        <p className="eyebrow">PERSONALISE</p>
        <h1>Settings</h1>
        <span>Make Metro Whisperer work for you.</span>
      </div>

      <div className="settings-group">
        <h2>CAPTIONS</h2>
        <SettingRow
          icon="globe"
          title="Preferred language"
          detail="Caption translation language"
          control={
            <select
              value={language}
              onChange={(event) => setLanguage(event.target.value as LanguageCode)}
              aria-label="Preferred language"
            >
              {LANGUAGE_OPTIONS.map((item) => (
                <option key={item.code} value={item.code}>
                  {item.native}
                </option>
              ))}
            </select>
          }
        />
        <SettingRow
          icon="captions"
          title="Larger text"
          detail="Increase caption size across the app"
          control={
            <Toggle
              checked={largeText}
              onChange={() => setLargeText(!largeText)}
              label="Larger text"
            />
          }
        />
        <div className="text-preview">
          <span>TEXT PREVIEW</span>
          <strong>Next station is Shivajinagar.</strong>
        </div>
      </div>

      <div className="settings-group">
        <h2>ALERTS & ACCESSIBILITY</h2>
        <SettingRow
          icon="vibrate"
          title="Vibration alerts"
          detail="Use patterns for announcement types"
          control={
            <Toggle
              checked={vibration}
              onChange={() => setVibration(!vibration)}
              label="Vibration alerts"
            />
          }
        />
        <SettingRow
          icon="eye"
          title="High contrast"
          detail="Stronger borders and contrast everywhere"
          control={
            <Toggle
              checked={contrast}
              onChange={() => setContrast(!contrast)}
              label="High contrast mode"
            />
          }
        />
      </div>

      <div className="settings-group">
        <h2>HACKATHON DEMO</h2>
        <SettingRow
          icon="signal"
          title="Demo mode"
          detail="Show Gemini latency badges and test controls"
          control={
            <Toggle
              checked={demoMode}
              onChange={() => setDemoMode(!demoMode)}
              label="Demo mode"
            />
          }
        />
        <SettingRow
          icon="captions"
          title="Demo controls & audio"
          detail="Preview alert levels or upload a recording"
          control={
            <button
              type="button"
              className="setting-action-btn"
              onClick={() => setDemoOpen(true)}
            >
              <span>Open</span>
              <Icon name="chevron" size={16} />
            </button>
          }
        />
      </div>

      <div className="privacy-panel">
        <div className="privacy-title">
          <Icon name="lock" />
          <div>
            <strong>Your audio stays private</strong>
            <span>Designed for trust</span>
          </div>
        </div>
        <p>
          Short audio clips are processed only to create captions. They are not recorded,
          stored, or linked to you.
        </p>
        <button type="button" onClick={() => setPrivacyOpen(true)}>
          Read privacy information <Icon name="chevron" size={17} />
        </button>
      </div>

      <div className="safety-note">
        <Icon name="shield" />
        <p>
          <strong>AI informs. Metro staff decide.</strong>
          <span>
            This app supplements official displays and staff instructions. It does not replace
            them.
          </span>
        </p>
      </div>

      <p className="version">Metro Whisperer · Pune Metro Edition</p>

      <PrivacySheet open={privacyOpen} onClose={() => setPrivacyOpen(false)} />
      <DemoPanel
        open={demoOpen}
        onClose={() => setDemoOpen(false)}
        onTriggerDemoLevel={onTriggerDemoLevel}
        onSendDemoAudio={onSendDemoAudio}
      />
    </div>
  );
}
