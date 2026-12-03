"use client";

import { useState } from "react";
import { Button, Icon, StepHeader } from "@/components/ui";
import { useJourney } from "@/context/JourneyContext";
import { useSettings } from "@/context/SettingsContext";
import {
  STATIONS,
  getJourneyMetrics,
  getStationById,
  getStationDisplayName,
} from "@/lib/stations";
import type { LanguageCode } from "@/lib/types";

function StationSelect({
  label,
  valueId,
  language,
  open,
  onOpen,
  onSelect,
}: {
  label: string;
  valueId: string;
  language: LanguageCode;
  open: boolean;
  onOpen: () => void;
  onSelect: (stationId: string) => void;
}) {
  const selectedStation = getStationById(valueId);
  const displayName = selectedStation
    ? getStationDisplayName(selectedStation, language)
    : "Select station";

  return (
    <div className="station-control">
      <button
        type="button"
        className="station-button"
        onClick={onOpen}
        aria-expanded={open}
      >
        <span className="station-node" />
        <span>
          <small>{label}</small>
          <strong>{displayName}</strong>
        </span>
        <Icon name="chevron" size={20} />
      </button>
      {open && (
        <div className="station-menu" role="listbox" aria-label={label}>
          {STATIONS.map((station) => {
            const name = getStationDisplayName(station, language);
            const active = station.id === valueId;
            return (
              <button
                key={station.id}
                type="button"
                role="option"
                aria-selected={active}
                className={active ? "active" : ""}
                onClick={() => onSelect(station.id)}
              >
                <span>{name}</span>
                {active && <Icon name="check" size={18} />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function JourneySetup({
  onStart,
  onBack,
}: {
  onStart: () => void;
  onBack: () => void;
}) {
  const { language } = useSettings();
  const { fromStationId, toStationId, setFromStationId, setToStationId } = useJourney();
  const [open, setOpen] = useState<"from" | "to" | null>(null);

  const fromStation = getStationById(fromStationId);
  const toStation = getStationById(toStationId);
  const fromName = fromStation ? getStationDisplayName(fromStation, language) : fromStationId;
  const toName = toStation ? getStationDisplayName(toStation, language) : toStationId;
  const { stationCount, estimatedMinutes } = getJourneyMetrics(fromStationId, toStationId);

  return (
    <main className="flow-page setup-page">
      <StepHeader step="2 of 2" title="Plan your journey" onBack={onBack} />
      <section className="flow-content">
        <div className="line-chip">
          <span />
          <strong>Pune Metro</strong>
          <small>Pink Line</small>
        </div>
        <div className="station-selectors">
          <div className="route-rail" aria-hidden="true" />
          <StationSelect
            label="FROM"
            valueId={fromStationId}
            language={language}
            open={open === "from"}
            onOpen={() => setOpen(open === "from" ? null : "from")}
            onSelect={(id) => {
              setFromStationId(id);
              setOpen(null);
            }}
          />
          <StationSelect
            label="TO"
            valueId={toStationId}
            language={language}
            open={open === "to"}
            onOpen={() => setOpen(open === "to" ? null : "to")}
            onSelect={(id) => {
              setToStationId(id);
              setOpen(null);
            }}
          />
        </div>
        <div className="journey-summary">
          <div className="summary-top">
            <span>JOURNEY SUMMARY</span>
            <span>
              {stationCount} {stationCount === 1 ? "station" : "stations"}
            </span>
          </div>
          <div className="summary-route">
            <div>
              <strong>{fromName}</strong>
              <small>Start</small>
            </div>
            <div className="summary-line" aria-hidden="true">
              <span />
              <i />
              <i />
              <i />
              <span />
            </div>
            <div className="align-right">
              <strong>{toName}</strong>
              <small>Destination</small>
            </div>
          </div>
          <div className="summary-meta">
            {estimatedMinutes !== null && (
              <span>
                <Icon name="clock" size={17} />
                Approx. {estimatedMinutes} min
              </span>
            )}
            <span>
              <Icon name="signal" size={17} />
              Civil Court ↔ Maan
            </span>
          </div>
        </div>
        <div className="trust-card">
          <Icon name="shield" />
          <p>
            <strong>We listen only during your journey.</strong>
            <span>Audio is processed in short clips and never stored.</span>
          </p>
        </div>
      </section>
      <div className="sticky-action">
        <Button onClick={onStart} icon="arrow" disabled={fromStationId === toStationId}>
          Start journey
        </Button>
      </div>
    </main>
  );
}
