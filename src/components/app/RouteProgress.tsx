"use client";

import { useJourney } from "@/context/JourneyContext";
import { useSettings } from "@/context/SettingsContext";
import {
  getJourneyMetrics,
  getRouteStations,
  getStationDisplayName,
} from "@/lib/stations";

export function RouteProgress() {
  const { language } = useSettings();
  const { fromStationId, toStationId, activeCaption } = useJourney();

  const route = getRouteStations(fromStationId, toStationId);
  const { stationCount, estimatedMinutes } = getJourneyMetrics(fromStationId, toStationId);

  const fromStation = route[0];
  const toStation = route[route.length - 1];
  const fromName = fromStation ? getStationDisplayName(fromStation, language) : "";
  const toName = toStation ? getStationDisplayName(toStation, language) : "";

  // Highlight a mentioned station along the route if detected, otherwise second station.
  let currentIndex = route.length > 2 ? 1 : 0;
  if (activeCaption?.stationsMentioned.length) {
    const mentioned = activeCaption.stationsMentioned.map((s) => s.toLowerCase());
    const matchIndex = route.findIndex((st) =>
      [st.en, st.mr, st.hi, ...st.aliases].some(
        (name) => name && mentioned.some((m) => m.includes(name.toLowerCase())),
      ),
    );
    if (matchIndex !== -1) {
      currentIndex = matchIndex;
    }
  }

  const currentStation = route[currentIndex] ?? fromStation;
  const currentName = currentStation ? getStationDisplayName(currentStation, language) : "";

  const displayNodes = route.slice(0, Math.min(route.length, 9));
  const scaledCurrentIndex =
    route.length > 1
      ? Math.round((currentIndex / (route.length - 1)) * (displayNodes.length - 1))
      : 0;

  return (
    <section className="route-card">
      <div className="route-head">
        <div>
          <span>ON THE WAY TO</span>
          <h2>{toName}</h2>
        </div>
        <span className="time-badge">
          {estimatedMinutes !== null
            ? `${estimatedMinutes} min`
            : `${stationCount} ${stationCount === 1 ? "station" : "stations"}`}
        </span>
      </div>

      <div
        className="route-track"
        aria-label={`Journey from ${fromName} to ${toName}, ${stationCount} stations`}
      >
        {displayNodes.map((station, idx) => (
          <div
            key={station.id}
            style={{
              display: "contents",
            }}
          >
            {idx > 0 && (
              <span
                className={`route-track-segment ${idx <= scaledCurrentIndex ? "done" : ""}`}
              />
            )}
            <span
              className={`route-track-node ${
                idx < scaledCurrentIndex
                  ? "done"
                  : idx === scaledCurrentIndex
                    ? "current"
                    : ""
              }`}
              title={getStationDisplayName(station, language)}
            >
              {idx === scaledCurrentIndex && <i />}
            </span>
          </div>
        ))}
      </div>

      <div className="route-labels">
        <span>{fromName}</span>
        <strong>
          {currentName}
          <small>{currentIndex === 0 ? "Origin" : "Current / Mentioned"}</small>
        </strong>
        <span>{toName}</span>
      </div>
    </section>
  );
}
