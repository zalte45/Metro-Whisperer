"use client";

import type { ReactNode } from "react";
import { VIBRATION_PATTERNS } from "@/lib/vibrationPatterns";
import type { FinalAlertLevel } from "@/lib/types";

export type IconName =
  | "arrow"
  | "back"
  | "captions"
  | "check"
  | "chevron"
  | "clock"
  | "eye"
  | "globe"
  | "info"
  | "journey"
  | "lock"
  | "mic"
  | "moon"
  | "settings"
  | "shield"
  | "signal"
  | "translate"
  | "vibrate"
  | "warning"
  | "wifi-off"
  | "x";

const pathData: Record<IconName, ReactNode> = {
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
  back: <path d="m15 18-6-6 6-6" />,
  captions: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="3" />
      <path d="M7 10h4M7 14h3M14 10h3M13 14h4" />
    </>
  ),
  check: <path d="m5 12 4 4L19 6" />,
  chevron: <path d="m9 18 6-6-6-6" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  eye: (
    <>
      <path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" />
      <circle cx="12" cy="12" r="2.5" />
    </>
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v6M12 7h.01" />
    </>
  ),
  journey: (
    <>
      <circle cx="6" cy="18" r="2" />
      <circle cx="18" cy="6" r="2" />
      <path d="M7.5 16.5 16.5 7.5M9 6H5v4" />
    </>
  ),
  lock: (
    <>
      <rect x="4" y="10" width="16" height="11" rx="3" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3" />
    </>
  ),
  mic: (
    <>
      <rect x="8" y="3" width="8" height="13" rx="4" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v3M9 21h6" />
    </>
  ),
  moon: <path d="M20 15a8 8 0 0 1-11-11 9 9 0 1 0 11 11Z" />,
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path
        d="M19 13.5v-3l-2-.7a7 7 0 0 0-.7-1.6l.9-1.9-2.1-2.1-1.9.9a7 7 0 0 0-1.7-.7L10.8 2h-3l-.7 2.4a7 7 0 0 0-1.6.7l-2-.9-2 2.1.9 1.9a7 7 0 0 0-.7 1.6l-2 .7v3l2 .7c.2.6.4 1.1.7 1.6l-.9 1.9 2 2.1 2-.9c.5.3 1 .5 1.6.7l.7 2.4h3l.7-2.4c.6-.2 1.2-.4 1.7-.7l1.9.9 2.1-2.1-.9-1.9c.3-.5.5-1 .7-1.6l2-.7Z"
        transform="scale(.78) translate(3.4 3.4)"
      />
    </>
  ),
  shield: (
    <>
      <path d="M12 3 5 6v5c0 4.8 2.8 8.3 7 10 4.2-1.7 7-5.2 7-10V6l-7-3Z" />
      <path d="m9 12 2 2 4-4" />
    </>
  ),
  signal: (
    <path d="M5 16a10 10 0 0 1 14 0M8 19a6 6 0 0 1 8 0M12 22h.01M2 13a14 14 0 0 1 20 0" />
  ),
  translate: (
    <path d="M4 5h7M7.5 3v2M5 8c1 3 3 5 6 6M10 8c-1 3-3 5-6 6M13 19l4-10 4 10M14.5 16h5" />
  ),
  vibrate: (
    <>
      <rect x="8" y="4" width="8" height="16" rx="2" />
      <path d="M5 8a6 6 0 0 0 0 8M2.5 6a9 9 0 0 0 0 12M19 8a6 6 0 0 1 0 8M21.5 6a9 9 0 0 1 0 12" />
    </>
  ),
  warning: (
    <>
      <path d="m12 3 10 18H2L12 3Z" />
      <path d="M12 9v5M12 18h.01" />
    </>
  ),
  "wifi-off": (
    <path d="m3 3 18 18M8.5 8.8A12 12 0 0 1 20 12M4 12a12 12 0 0 1 2.2-1.7M8 16a6 6 0 0 1 7.6-.3M12 20h.01" />
  ),
  x: <path d="m6 6 12 12M18 6 6 18" />,
};

export function Icon({
  name,
  size = 22,
  strokeWidth = 1.8,
}: {
  name: IconName;
  size?: number;
  strokeWidth?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {pathData[name]}
    </svg>
  );
}

export function Brand({ light = false }: { light?: boolean }) {
  return (
    <div className={`brand ${light ? "brand-light" : ""}`}>
      <div className="brand-mark" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
      <span>METRO WHISPERER</span>
    </div>
  );
}

export function Button({
  children,
  onClick,
  variant = "primary",
  icon,
  disabled = false,
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: "primary" | "secondary" | "danger" | "amber";
  icon?: IconName;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      className={`button button-${variant}`}
      onClick={onClick}
      disabled={disabled}
    >
      <span>{children}</span>
      {icon && <Icon name={icon} size={20} />}
    </button>
  );
}

export function StepHeader({
  step,
  title,
  onBack,
}: {
  step: string;
  title: string;
  onBack: () => void;
}) {
  return (
    <header className="step-header">
      <button
        type="button"
        className="icon-button"
        onClick={onBack}
        aria-label="Go back"
      >
        <Icon name="back" />
      </button>
      <Brand />
      <span className="step-count">{step}</span>
      <h1>{title}</h1>
    </header>
  );
}

export function VibrationBadge({
  level,
  inverse = false,
}: {
  level: FinalAlertLevel;
  inverse?: boolean;
}) {
  const config = VIBRATION_PATTERNS[level];
  return (
    <div className={`vibration ${inverse ? "vibration-inverse" : ""}`}>
      <Icon name="vibrate" size={18} />
      <span>{config.label}</span>
      <div className="wave" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
      </div>
    </div>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      className={`toggle ${checked ? "toggle-on" : ""}`}
      onClick={onChange}
      role="switch"
      aria-checked={checked}
      aria-label={label}
    >
      <span className="toggle-track">
        <span />
      </span>
    </button>
  );
}
