"use client";

import { Button, Icon, StepHeader } from "@/components/ui";
import { useSettings } from "@/context/SettingsContext";
import { LANGUAGE_OPTIONS, getLanguageOption } from "@/lib/translations";

export function LanguageScreen({
  onContinue,
  onBack,
}: {
  onContinue: () => void;
  onBack: () => void;
}) {
  const { language, setLanguage } = useSettings();
  const current = getLanguageOption(language);

  return (
    <main className="flow-page">
      <StepHeader step="1 of 2" title="Choose your language" onBack={onBack} />
      <section className="flow-content">
        <p className="lead">
          Announcements will be captioned in your preferred language. You can change this anytime.
        </p>
        <div className="language-list" role="radiogroup" aria-label="Caption language">
          {LANGUAGE_OPTIONS.map((item) => {
            const isSelected = language === item.code;
            return (
              <button
                key={item.code}
                type="button"
                role="radio"
                aria-checked={isSelected}
                className={`language-card ${isSelected ? "selected" : ""}`}
                onClick={() => setLanguage(item.code)}
              >
                <span className="language-code">{item.shortCode}</span>
                <span className="language-title">
                  <strong>{item.native}</strong>
                  <small>{item.name}</small>
                </span>
                <span className="selection-check">
                  <Icon name="check" size={17} strokeWidth={2.5} />
                </span>
              </button>
            );
          })}
        </div>
        <div className="preview-card">
          <div className="preview-label">
            <Icon name="captions" size={18} />
            <span>CAPTION PREVIEW</span>
          </div>
          <p lang={current.code}>{current.sample}</p>
          <small>Original: “Next station is Shivajinagar.”</small>
        </div>
      </section>
      <div className="sticky-action">
        <Button onClick={onContinue} icon="arrow">
          Continue in {current.native}
        </Button>
      </div>
    </main>
  );
}
