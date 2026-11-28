import type { MapMarker } from "./LeafletMap";
import type { MarkerKind } from "./pins";
import type { OsmTrailFeature } from "@/lib/osm-trails";

type Pool = "trailheads" | "campgrounds" | "paddle" | "boat" | "rivers";

/** Which places each activity pill shows on a park map. Anything not listed shows its trails. */
const ACTIVITY_POOLS: Record<string, Pool[]> = {
  camping: ["campgrounds"],
  kayaking: ["paddle"],
  paddleboarding: ["paddle"],
  swimming: ["paddle"],
  rafting: ["paddle", "rivers"],
  boating: ["boat", "paddle"],
  fishing: ["boat", "paddle", "rivers"],
};

/** Each trail activity gets its own pin, so you can tell bike trails from hiking trails at a glance. */
const TRAIL_PIN: Record<string, MarkerKind> = {
  "mountain-biking": "bike",
  "horseback-riding": "horse",
  snowshoeing: "ski",
  "cross-country-skiing": "ski",
  "rock-climbing": "climbing",
};

/** Start of a trail line as a pin. */
function trailStart(f: OsmTrailFeature, kind: MarkerKind): MapMarker | null {
  const first = f.geometry.coordinates[0]?.[0];
  if (!first) return null;
  const p = f.properties;
  return {
    id: `line-${p.id}`, lat: first[1], lon: first[0],
    kind: p.trailType === "water" ? "paddleSpot" : p.trailType === "snow" ? "ski" : kind,
    label: p.name, href: p.href, difficulty: p.difficulty ?? undefined,
    detail: [p.lengthMi ? `${p.lengthMi} mi` : "", p.trailType === "snow" ? "Snow route" : p.trailType === "water" ? "Water trail" : ""].filter(Boolean).join(" · "),
  };
}

const near = (a: MapMarker, b: MapMarker) => Math.abs(a.lat - b.lat) < 0.002 && Math.abs(a.lon - b.lon) < 0.002;

/** Add pins, skipping any already in the list (same name, or the same spot). */
function addUnique(out: MapMarker[], more: MapMarker[]) {
  for (const m of more) {
    if (!out.some((o) => (o.label && o.label === m.label) || (o.kind === m.kind && near(o, m)))) out.push(m);
  }
}

/**
 * Every place that suits the selected activity pill, each with that activity's own pin:
 * - trail activities: all matching trails (featured trails first), with a hiker, bike, horse or snow pin
 * - camping: all campgrounds; kayaking & paddling: all launches and water trails;
 *   boating & fishing: all ramps and launches; rafting: put-ins and river gauges
 */
export function pinsForActivity(opts: {
  activity: string | null;
  featured: MapMarker[]; // the page's trailhead pins, already filtered for the activity
  campgrounds: MapMarker[]; // the page's campground pins
  trails: OsmTrailFeature[]; // the park's trail lines for the activity
  overlays: Record<string, MapMarker[]>; // live layers: Campgrounds, Kayak & Canoe Launches (OSM), Boat Launches, River Gauges
}): MapMarker[] {
  const { activity, featured, campgrounds, trails, overlays } = opts;
  const kind: MarkerKind = TRAIL_PIN[activity ?? ""] ?? "trailhead";
  const trailheads = () => {
    const out: MapMarker[] = featured.map((m) => ({ ...m, kind: m.trailType === "snow" ? "ski" : m.trailType === "water" ? "paddleSpot" : kind }));
    addUnique(out, trails.map((f) => trailStart(f, kind)).filter(Boolean) as MapMarker[]);
    return out;
  };
  const pool: Record<Pool, () => MapMarker[]> = {
    trailheads,
    campgrounds: () => { const out = [...campgrounds]; addUnique(out, overlays["Campgrounds"] ?? []); return out; },
    paddle: () => {
      const out = [...(overlays["Kayak & Canoe Launches (OSM)"] ?? [])];
      addUnique(out, trails.filter((f) => f.properties.trailType === "water").map((f) => trailStart(f, "paddleSpot")).filter(Boolean) as MapMarker[]);
      return out;
    },
    boat: () => [...(overlays["Boat Launches"] ?? [])],
    rivers: () => [...(overlays["River Gauges"] ?? [])],
  };
  const out: MapMarker[] = [];
  for (const p of ACTIVITY_POOLS[activity ?? ""] ?? ["trailheads"]) addUnique(out, pool[p]());
  // Nothing of that kind near this park → show its trails so the map is never empty.
  if (!out.length) addUnique(out, trailheads());
  return out;
}
