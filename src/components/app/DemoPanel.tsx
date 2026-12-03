"use client";

import { useEffect, useState, type ChangeEvent } from "react";
import { Button, Icon, Toggle } from "@/components/ui";
import { useSettings } from "@/context/SettingsContext";
import type { FinalAlertLevel } from "@/lib/types";

const DEMO_LEVELS: Array<{ level: FinalAlertLevel; label: string }> = [
  { level: "routine", label: "Routine caption" },
  { level: "change", label: "Journey change" },
  { level: "possible_emergency", label: "Possible emergency" },
  { level: "emergency", label: "Confirmed emergency" },
  { level: "unclear", label: "Unclear audio" },
];

export function DemoPanel({
  open,
  onClose,
  onTriggerDemoLevel,
  onSendDemoAudio,
}: {
  open: boolean;
  onClose: () => void;
  onTriggerDemoLevel: (level: FinalAlertLevel) => void;
  onSendDemoAudio: (blob: Blob, mimeType: string) => void;
}) {
  const { demoOffline, setDemoOffline } = useSettings();
  const [demoFiles, setDemoFiles] = useState<string[]>([]);
  const [loadingFile, setLoadingFile] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    fetch("/api/demo-files")
      .then((res) => (res.ok ? res.json() : { files: [] }))
      .then((data: { files?: string[] }) => {
        if (!cancelled) setDemoFiles(data.files ?? []);
      })
      .catch(() => {
        if (!cancelled) setDemoFiles([]);
      });
    return () => {
      cancelled = true;
    };
  }, [open]);

  if (!open) return null;

  const handleFileUpload = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setFileError(null);
    onSendDemoAudio(file, file.type || "audio/webm");
    event.target.value = "";
    onClose();
  };

  const handlePublicDemoPick = async (fileName: string) => {
    setFileError(null);
    setLoadingFile(fileName);
    try {
      const res = await fetch(`/demo/${encodeURIComponent(fileName)}`);
      if (!res.ok) {
        setFileError("Could not load demo recording.");
        setLoadingFile(null);
        return;
      }
      const blob = await res.blob();
      onSendDemoAudio(blob, blob.type || "audio/webm");
      setLoadingFile(null);
      onClose();
    } catch {
      setFileError("Could not load demo recording.");
      setLoadingFile(null);
    }
  };

  return (
    <div
      className="sheet-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="demo-panel-title"
    >
      <div className="sheet-card">
        <div className="sheet-header">
          <h2 id="demo-panel-title">Demo mode</h2>
          <button
            type="button"
            className="icon-button"
            onClick={onClose}
            aria-label="Close demo panel"
          >
            <Icon name="x" size={18} />
          </button>
        </div>

        <div className="sheet-body">
          <div>
            <strong style={{ fontSize: 12, color: "var(--muted)", letterSpacing: ".08em" }}>
              SIMULATE ALERT STATES
            </strong>
            <div className="demo-grid" style={{ marginTop: 8 }}>
              {DEMO_LEVELS.map((item) => (
                <button
                  key={item.level}
                  type="button"
                  className="demo-btn"
                  onClick={() => {
                    onTriggerDemoLevel(item.level);
                    onClose();
                  }}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="setting-row" style={{ borderBottom: 0, padding: "4px 0" }}>
            <div className="setting-copy">
              <strong>Simulate offline mode</strong>
              <span>Preview connection-lost banner and paused listening</span>
            </div>
            <Toggle
              checked={demoOffline}
              onChange={() => setDemoOffline(!demoOffline)}
              label="Simulate offline mode"
            />
          </div>

          <div className="demo-upload">
            <strong style={{ fontSize: 12 }}>Send audio file to /api/announce</strong>
            <span style={{ fontSize: 11, color: "var(--muted)" }}>
              Runs the real Gemini transcription, classification, and safety pipeline.
            </span>
            <input
              type="file"
              accept="audio/*"
              aria-label="Upload demo audio file"
              onChange={handleFileUpload}
            />

            {demoFiles.length > 0 ? (
              <div style={{ display: "grid", gap: 6, marginTop: 4 }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: "var(--muted)" }}>
                  Recordings in public/demo/:
                </span>
                {demoFiles.map((fileName) => (
                  <button
                    key={fileName}
                    type="button"
                    className="demo-btn"
                    disabled={loadingFile === fileName}
                    onClick={() => void handlePublicDemoPick(fileName)}
                  >
                    {loadingFile === fileName ? `Sending ${fileName}…` : fileName}
                  </button>
                ))}
              </div>
            ) : (
              <span style={{ fontSize: 11, color: "var(--muted)" }}>
                No audio files found in <code>public/demo/</code> yet.
              </span>
            )}

            {fileError && (
              <span style={{ fontSize: 11, color: "var(--red)" }}>{fileError}</span>
            )}
          </div>

          <Button variant="secondary" onClick={onClose}>
            Done
          </Button>
        </div>
      </div>
    </div>
  );
}
