"use client";

import { Brand, Button, Icon } from "@/components/ui";

export function Welcome({ onContinue }: { onContinue: () => void }) {
  return (
    <main className="welcome">
      <div className="welcome-top">
        <Brand light />
        <div className="sound-visual" aria-hidden="true">
          <div className="sound-ring ring-one" />
          <div className="sound-ring ring-two" />
          <div className="sound-core">
            <Icon name="captions" size={42} strokeWidth={1.5} />
          </div>
          <span className="sound-dot dot-one" />
          <span className="sound-dot dot-two" />
        </div>
      </div>
      <div className="welcome-sheet">
        <p className="eyebrow">PUNE METRO COMPANION</p>
        <h1>
          Every announcement.
          <br />
          <span>Understood.</span>
        </h1>
        <p className="welcome-copy">
          Live metro announcements, captioned in your language with clear vibration alerts.
        </p>
        <div className="benefit-row">
          <div>
            <Icon name="captions" />
            <span>Live captions</span>
          </div>
          <div>
            <Icon name="translate" />
            <span>3 languages</span>
          </div>
          <div>
            <Icon name="vibrate" />
            <span>Smart alerts</span>
          </div>
        </div>
        <Button onClick={onContinue} icon="arrow">
          Get started
        </Button>
        <div className="privacy-note">
          <Icon name="lock" size={17} />
          <span>Short audio clips are processed securely and never stored.</span>
        </div>
      </div>
    </main>
  );
}
