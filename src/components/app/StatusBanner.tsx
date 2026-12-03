"use client";

import { Icon } from "@/components/ui";
import { useSettings } from "@/context/SettingsContext";
import { UI_STRINGS } from "@/lib/translations";

export function StatusBanner({
  offline,
  connectionError,
  micPermissionDenied,
  wasPausedInBackground,
  onRetryMic,
  onDismissBackground,
}: {
  offline: boolean;
  connectionError: boolean;
  micPermissionDenied: boolean;
  wasPausedInBackground: boolean;
  onRetryMic: () => void;
  onDismissBackground: () => void;
}) {
  const { language } = useSettings();
  const strings = UI_STRINGS[language];

  return (
    <>
      {offline && (
        <div className="offline-banner" role="alert">
          <Icon name="wifi-off" size={20} />
          <div>
            <strong>{strings.offlineBannerTitle}</strong>
            <span>{strings.offlineBannerBody}</span>
          </div>
          <span aria-hidden="true" />
        </div>
      )}

      {!offline && connectionError && (
        <div className="status-banner banner-error" role="alert">
          <Icon name="warning" size={20} />
          <div>
            <strong>{strings.connectionErrorBanner}</strong>
          </div>
          <span aria-hidden="true" />
        </div>
      )}

      {micPermissionDenied && (
        <div className="status-banner banner-error" role="alert">
          <Icon name="mic" size={20} />
          <div>
            <strong>{strings.listeningNeedsMic}</strong>
            <span>{strings.micPermissionBanner}</span>
          </div>
          <button type="button" onClick={onRetryMic}>
            Allow
          </button>
        </div>
      )}

      {wasPausedInBackground && (
        <div className="status-banner banner-info" role="status" aria-live="polite">
          <Icon name="info" size={20} />
          <div>
            <strong>{strings.backgroundPausedBanner}</strong>
          </div>
          <button
            type="button"
            onClick={onDismissBackground}
            aria-label={strings.dismiss}
          >
            <Icon name="x" size={18} />
          </button>
        </div>
      )}
    </>
  );
}
