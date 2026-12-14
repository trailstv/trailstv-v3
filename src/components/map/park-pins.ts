import type { MapMarker } from "./LeafletMap";
import { ACTIVITY_PIN, type MarkerKind } from "./pins";
import { ACTIVITY_TRAILS, matchesActivity, TRAIL_USES, type OsmTrailFeature, type OsmTrailProps } from "@/lib/osm-trails";

/** Names of the live layers loaded for a park page (see OsmTrailsProvider). */
export const LAYER = {
  campgrounds: "Campgrounds",
  paddle: "Kayak & Canoe Launches (OSM)",
  boat: "Boat Launches",
  rivers: "River Gauges",
  places: "Places",
} as const;

type Pool = "campgrounds" | "paddle" | "boat";

/** Live layers that hold places for an activity (besides trails and NPS places, which every activity uses). */
const ACTIVITY_POOLS: Record<string, Pool[]> = {
  camping: ["campgrounds"],
  kayaking: ["paddle"],
  paddleboarding: ["paddle"],
  rafting: ["paddle"],
  boating: ["boat"],
  fishing: ["boat", "paddle"],
};

/** A trail summary, enough to decide whether it suits an activity. */
export interface TrailInfo { uses: string[]; activities?: string[]; trailType?: "terra" | "snow" | "water" }

const asProps = (t: TrailInfo): OsmTrailProps => ({
  id: "", name: "", lengthMi: 0, difficulty: null, surface: null, osmWays: [], trailType: t.trailType, activities: t.activities,
  uses: Object.fromEntries(TRAIL_USES.map((u) => [u, t.uses.includes(u) ? "yes" : null])) as OsmTrailProps["uses"],
});

/** Does a trail belong on the map for this activity? Trail activities use their trail rule; others only trails tagged with them. */
export function trailSuits(t: TrailInfo, activity: string): boolean {
  if (ACTIVITY_TRAILS[activity]) return matchesActivity(asProps(t), activity);
  return Boolean(t.activities?.includes(activity));
}
const lineSuits = (f: OsmTrailFeature, activity: string) =>
  ACTIVITY_TRAILS[activity] ? matchesActivity(f.properties, activity) : Boolean(f.properties.activities?.includes(activity));

/** Start of a trail line as a pin. */
function trailStart(f: OsmTrailFeature, kind: MarkerKind): MapMarker | null {
  const first = f.geometry.coordinates[0]?.[0];
  if (!first) return null;
  const p = f.properties;
  return {
    id: `line-${p.id}`, lat: first[1], lon: first[0], kind,
    label: p.name, href: p.href, difficulty: p.difficulty ?? undefined,
    detail: [p.lengthMi ? `${p.lengthMi} mi` : "", p.trailType === "snow" ? "Snow route" : p.trailType === "water" ? "Water trail" : ""].filter(Boolean).join(" · "),
  };
}

const near = (a: MapMarker, b: MapMarker) => Math.abs(a.lat - b.lat) < 0.002 && Math.abs(a.lon - b.lon) < 0.002;

/** Add pins, skipping any already in the list (same name, or the same spot). */
function addUnique(out: MapMarker[], more: MapMarker[]) {
  for (const m of more) {
    if (!out.some((o) => (o.label && o.label === m.label) || near(o, m))) out.push(m);
  }
}

export interface PinSources {
  featured: MapMarker[]; // the page's trailhead pins (trail-use filter already applied)
  campgrounds: MapMarker[]; // the page's campground pins
  trails: OsmTrailFeature[]; // the park's trail lines (trail-use filter already applied)
  overlays: Record<string, MapMarker[]>; // live layers, keyed by LAYER names
}

/**
 * Every place in the park for one activity, each drawn with that activity's own pin
 * (biking = bike pins, kayaking = kayak pins…). Empty when the park has nothing mapped for it.
 */
export function placesForActivity(activity: string, src: PinSources): MapMarker[] {
  const kind = ACTIVITY_PIN[activity] ?? "trailhead";
  const out: MapMarker[] = [];
  addUnique(out, src.featured.filter((m) => trailSuits({ uses: m.uses ?? [], activities: m.activities, trailType: m.trailType }, activity)));
  addUnique(out, src.trails.filter((f) => lineSuits(f, activity)).map((f) => trailStart(f, kind)).filter(Boolean) as MapMarker[]);
  for (const pool of ACTIVITY_POOLS[activity] ?? []) {
    if (pool === "campgrounds") { addUnique(out, src.campgrounds); addUnique(out, src.overlays[LAYER.campgrounds] ?? []); }
    if (pool === "paddle") addUnique(out, src.overlays[LAYER.paddle] ?? []);
    if (pool === "boat") addUnique(out, src.overlays[LAYER.boat] ?? []);
  }
  addUnique(out, (src.overlays[LAYER.places] ?? []).filter((m) => m.activities?.includes(activity)));
  // One icon per activity. Hiking keeps its difficulty colors.
  return out.map((m) => ({ ...m, kind, difficulty: kind === "trailhead" ? m.difficulty : undefined }));
}

/** Park map pins: the overview shows trailheads; an activity shows all of its own places. */
export function pinsForActivity(activity: string | null, src: PinSources): MapMarker[] {
  if (activity) return placesForActivity(activity, src);
  const out: MapMarker[] = src.featured.map((m) => ({ ...m, kind: m.trailType === "snow" ? "ski" : m.trailType === "water" ? "paddleSpot" : "trailhead" }));
  addUnique(out, src.trails.filter((f) => matchesActivity(f.properties, null)).map((f) => trailStart(f, "trailhead")).filter(Boolean) as MapMarker[]);
  return out;
}

/** How many places a park has for an activity, without building pins (used to hide empty activity buttons). */
export function countForActivity(activity: string, src: { featured: TrailInfo[]; campgrounds: number; trails: OsmTrailFeature[]; overlays: Record<string, MapMarker[]> }): number {
  let n = src.featured.filter((t) => trailSuits(t, activity)).length + src.trails.filter((f) => lineSuits(f, activity)).length;
  for (const pool of ACTIVITY_POOLS[activity] ?? []) {
    if (pool === "campgrounds") n += src.campgrounds + (src.overlays[LAYER.campgrounds]?.length ?? 0);
    if (pool === "paddle") n += src.overlays[LAYER.paddle]?.length ?? 0;
    if (pool === "boat") n += src.overlays[LAYER.boat]?.length ?? 0;
  }
  n += (src.overlays[LAYER.places] ?? []).filter((m) => m.activities?.includes(activity)).length;
  return n;
}

/** Did every source this activity draws on answer? (A source that failed is missing from `overlays`.) */
export function sourcesAnswered(activity: string, overlays: Record<string, MapMarker[]>): boolean {
  const need: string[] = [LAYER.places];
  for (const pool of ACTIVITY_POOLS[activity] ?? []) need.push(pool === "campgrounds" ? LAYER.campgrounds : pool === "paddle" ? LAYER.paddle : LAYER.boat);
  return need.every((n) => overlays[n] !== undefined);
}
