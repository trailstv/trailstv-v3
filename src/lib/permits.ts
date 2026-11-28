import data from "../../content/permits.json";

/**
 * Permits, lotteries, timed entry and tickets by park (content/permits.json).
 * Plain data, so it's safe in both server and browser components.
 */
export type PermitType = "lottery" | "timed-entry" | "permit" | "tickets" | "reservation" | "parking";

export interface Permit {
  id: string;
  type: PermitType;
  title: string;
  /** Activity slugs it matters for; empty = everyone visiting the park. */
  activities: string[];
  /** Words that identify trails needing it, matched case-insensitively against trail names. */
  trails?: string[];
  /** Shown instead of "Permit required" on matching trails, e.g. "Permit for the top-down hike only". */
  trailNote?: string;
  when: string;
  how: string;
  url: string;
}

export const PERMITS_AS_OF: string = data.asOf;

export const PERMIT_TYPE_LABEL: Record<PermitType, string> = {
  lottery: "Lottery",
  "timed-entry": "Timed entry",
  permit: "Permit",
  tickets: "Tickets",
  reservation: "Reservation",
  parking: "Parking tag",
};

export function getPermits(parkCode: string): Permit[] {
  return ((data.parks as Record<string, Permit[]>)[parkCode] ?? []).map((p) => ({ ...p, activities: p.activities ?? [] }));
}

/** Permits that matter for an activity: its own plus park-wide ones (timed entry, parking). */
export function permitsForActivity(parkCode: string, activity?: string | null) {
  const all = getPermits(parkCode);
  if (!activity) return { relevant: all, other: [] as Permit[] };
  const relevant = all.filter((p) => !p.activities.length || p.activities.includes(activity));
  return { relevant, other: all.filter((p) => !relevant.includes(p)) };
}

/** The permit a trail needs, if any, matched by trail name. */
export function permitForTrail(parkCode: string, trailName: string): Permit | null {
  const name = trailName.toLowerCase();
  return getPermits(parkCode).find((p) => p.trails?.some((t) => name.includes(t.toLowerCase()))) ?? null;
}

/** Recreation.gov search for everything else a park offers (campgrounds, tours, permits). */
export const recGovSearch = (parkName: string) => `https://www.recreation.gov/search?q=${encodeURIComponent(parkName)}`;
