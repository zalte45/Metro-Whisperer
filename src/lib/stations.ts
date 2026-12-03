import type { LanguageCode } from "./types";

export interface Station {
  id: string;
  en: string;
  mr: string;
  hi: string;
  aliases: string[];
  order: number;
  minutesFromPrevious?: number;
  verified: boolean;
}

/**
 * Pune Metro Line 3 (Pink Line): Civil Court (District Court) <-> Maan (Hinjewadi).
 * Stations marked `verified: false` have unconfirmed order, spellings, or intermediate stops.
 * Do not invent Marathi/Hindi spellings or travel times; fill them once verified.
 */
export const STATIONS: Station[] = [
  {
    id: "civil-court",
    en: "Civil Court / District Court",
    mr: "", // TODO: verify
    hi: "", // TODO: verify
    aliases: ["Civil Court", "District Court"],
    order: 1,
    // TODO: verify minutesFromPrevious
    verified: false,
  },
  {
    id: "shivajinagar",
    en: "Shivajinagar",
    mr: "", // TODO: verify
    hi: "", // TODO: verify
    aliases: ["Shivaji Nagar"],
    order: 2,
    // TODO: verify minutesFromPrevious
    verified: false,
  },
  {
    id: "agriculture-college",
    en: "Agriculture College",
    mr: "", // TODO: verify
    hi: "", // TODO: verify
    aliases: [],
    order: 3,
    // TODO: verify minutesFromPrevious
    verified: false,
  },
  {
    id: "rbi",
    en: "RBI",
    mr: "", // TODO: verify
    hi: "", // TODO: verify
    aliases: [],
    order: 4,
    // TODO: verify minutesFromPrevious
    verified: false,
  },
  {
    id: "sppu",
    en: "Savitribai Phule Pune University",
    mr: "", // TODO: verify
    hi: "", // TODO: verify
    aliases: [],
    order: 5,
    // TODO: verify minutesFromPrevious
    verified: false,
  },
  {
    id: "krushi-anusandhan",
    en: "Krushi Anusandhan",
    mr: "", // TODO: verify
    hi: "", // TODO: verify
    aliases: [],
    order: 6,
    // TODO: verify minutesFromPrevious
    verified: false,
  },
  {
    id: "baner",
    en: "Baner",
    mr: "", // TODO: verify
    hi: "", // TODO: verify
    aliases: [],
    order: 7,
    // TODO: verify minutesFromPrevious
    verified: false,
  },
  {
    id: "baner-gaon",
    en: "Baner Gaon",
    mr: "", // TODO: verify
    hi: "", // TODO: verify
    aliases: [],
    order: 8,
    // TODO: verify minutesFromPrevious
    verified: false,
  },
  {
    id: "balewadi-stadium",
    en: "Balewadi Stadium",
    mr: "", // TODO: verify
    hi: "", // TODO: verify
    aliases: [],
    order: 9,
    // TODO: verify minutesFromPrevious
    verified: false,
  },
  {
    id: "wakad-chowk",
    en: "Wakad Chowk",
    mr: "", // TODO: verify
    hi: "", // TODO: verify
    aliases: [],
    order: 10,
    // TODO: verify minutesFromPrevious
    verified: false,
  },
  {
    id: "shivaji-chowk-hinjewadi",
    en: "Shivaji Chowk Hinjewadi",
    mr: "", // TODO: verify
    hi: "", // TODO: verify
    aliases: [],
    order: 11,
    // TODO: verify minutesFromPrevious
    verified: false,
  },
  {
    id: "pal-india",
    en: "Pal India",
    mr: "", // TODO: verify
    hi: "", // TODO: verify
    aliases: [],
    order: 12,
    // TODO: verify minutesFromPrevious
    verified: false,
  },
  {
    id: "wipro-phase-2",
    en: "Wipro Phase 2",
    mr: "", // TODO: verify
    hi: "", // TODO: verify
    aliases: [],
    order: 13,
    // TODO: verify minutesFromPrevious
    verified: false,
  },
  {
    id: "infosys-phase-2",
    en: "Infosys Phase 2",
    mr: "", // TODO: verify
    hi: "", // TODO: verify
    aliases: [],
    order: 14,
    // TODO: verify minutesFromPrevious
    verified: false,
  },
  {
    id: "doehler",
    en: "Doehler",
    mr: "", // TODO: verify
    hi: "", // TODO: verify
    aliases: [],
    order: 15,
    // TODO: verify minutesFromPrevious
    verified: false,
  },
  {
    id: "embassy-quadron",
    en: "Embassy Quadron Business Park",
    mr: "", // TODO: verify
    hi: "", // TODO: verify
    aliases: [],
    order: 16,
    // TODO: verify minutesFromPrevious
    verified: false,
  },
  {
    id: "megapolis-circle",
    en: "Megapolis Circle",
    mr: "", // TODO: verify
    hi: "", // TODO: verify
    aliases: [],
    order: 17,
    // TODO: verify minutesFromPrevious
    verified: false,
  },
  // TODO: verify intermediate stations between Megapolis Circle / line stops and Maan
  {
    id: "maan",
    en: "Maan (Hinjewadi)",
    mr: "", // TODO: verify
    hi: "", // TODO: verify
    aliases: ["Maan"],
    order: 18,
    // TODO: verify minutesFromPrevious and exact position in line order
    verified: false,
  },
];

export function getStationById(id: string): Station | undefined {
  return STATIONS.find((station) => station.id === id);
}

export function getStationDisplayName(station: Station, language: LanguageCode): string {
  const localized = station[language].trim();
  return localized.length > 0 ? localized : station.en;
}

export function getRouteStations(fromId: string, toId: string): Station[] {
  const fromIndex = STATIONS.findIndex((s) => s.id === fromId);
  const toIndex = STATIONS.findIndex((s) => s.id === toId);
  if (fromIndex === -1 || toIndex === -1) return [];
  if (fromIndex <= toIndex) {
    return STATIONS.slice(fromIndex, toIndex + 1);
  }
  return STATIONS.slice(toIndex, fromIndex + 1).reverse();
}

export function getJourneyMetrics(fromId: string, toId: string): {
  stationCount: number;
  estimatedMinutes: number | null;
} {
  const route = getRouteStations(fromId, toId);
  const stationCount = Math.max(0, route.length - 1);
  if (route.length <= 1) {
    return { stationCount: 0, estimatedMinutes: null };
  }

  const fromIndex = STATIONS.findIndex((s) => s.id === fromId);
  const toIndex = STATIONS.findIndex((s) => s.id === toId);
  const low = Math.min(fromIndex, toIndex);
  const high = Math.max(fromIndex, toIndex);
  let totalMinutes = 0;
  for (let i = low + 1; i <= high; i += 1) {
    const mins = STATIONS[i]?.minutesFromPrevious;
    if (typeof mins !== "number") {
      return { stationCount, estimatedMinutes: null };
    }
    totalMinutes += mins;
  }

  return { stationCount, estimatedMinutes: totalMinutes };
}
