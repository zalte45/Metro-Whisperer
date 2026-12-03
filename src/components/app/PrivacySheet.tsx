"use client";

import { useEffect, useRef } from "react";
import { Button, Icon } from "@/components/ui";

export function PrivacySheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    closeBtnRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="sheet-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="privacy-sheet-title"
    >
      <div className="sheet-card">
        <div className="sheet-header">
          <h2 id="privacy-sheet-title">Privacy information</h2>
          <button
            ref={closeBtnRef}
            type="button"
            className="icon-button"
            onClick={onClose}
            aria-label="Close privacy information"
          >
            <Icon name="x" size={18} />
          </button>
        </div>
        <div className="sheet-body">
          <p style={{ margin: 0 }}>
            Audio is sent to Google Gemini only to create the caption. It is never stored by
            this app. No transcripts are saved after you close the app.
          </p>
          <p style={{ margin: 0, color: "var(--muted)", fontSize: 12 }}>
            Microphone listening runs only during an active journey and stops immediately when
            you tap Stop or End journey.
          </p>
          <Button variant="primary" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </div>
  );
}
