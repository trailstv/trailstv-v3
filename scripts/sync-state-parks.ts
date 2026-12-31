/**
 * Nearby state parks for every national park, from USGS PAD-US (public domain).
 * Runs on every deploy (scripts/prebuild.mjs). If the download fails, the files already in the
 * project are kept, so the deploy still succeeds.
 *
 *   npm run sync:state-parks                 download from PAD-US
 *   npm run sync:state-parks -- --from-file f.json   use a saved PAD-US query result (testing)
 *
 * Writes content/state-parks.json (every state park, one entry per park) and
 * content/nearby-state-parks.json (the 15 nearest to each national park).
 */
import fs from "node:fs";
import path from "node:path";

const SERVICE = "https://services.arcgis.com/v01gqwM5QqNysAAi/ArcGIS/rest/services/Fee_Managers_PADUS/FeatureServer/0/query";
const ROOT = path.join(__dirname, "..");
const MAX_NEARBY = 15;
const PAGE = 2000;

export interface StatePark { id: string; name: string; state: string; lat: number; lon: number; acres: number; designation: string }

type Feature = { attributes: Record<string, any>; centroid?: { x: number; y: number }; geometry?: { rings?: number[][][] } };

const STATE_CODES: Record<string, string> = {
  Alabama: "AL", Alaska: "AK", Arizona: "AZ", Arkansas: "AR", California: "CA", Colorado: "CO", Connecticut: "CT", Delaware: "DE",
  Florida: "FL", Georgia: "GA", Hawaii: "HI", Idaho: "ID", Illinois: "IL", Indiana: "IN", Iowa: "IA", Kansas: "KS", Kentucky: "KY",
  Louisiana: "LA", Maine: "ME", Maryland: "MD", Massachusetts: "MA", Michigan: "MI", Minnesota: "MN", Mississippi: "MS", Missouri: "MO",
  Montana: "MT", Nebraska: "NE", Nevada: "NV", "New Hampshire": "NH", "New Jersey": "NJ", "New Mexico": "NM", "New York": "NY",
  "North Carolina": "NC", "North Dakota": "ND", Ohio: "OH", Oklahoma: "OK", Oregon: "OR", Pennsylvania: "PA", "Rhode Island": "RI",
  "South Carolina": "SC", "South Dakota": "SD", Tennessee: "TN", Texas: "TX", Utah: "UT", Vermont: "VT", Virginia: "VA",
  Washington: "WA", "West Virginia": "WV", Wisconsin: "WI", Wyoming: "WY",
};
const stateCode = (s: string) => (s?.length === 2 ? s.toUpperCase() : STATE_CODES[s] ?? s);

/** "VALLEY OF FIRE STATE PARK" → "Valley of Fire State Park" */
export function tidyName(name: string): string {
  const n = name.trim().replace(/\s+/g, " ");
  if (n !== n.toUpperCase()) return n;
  const small = new Set(["of", "the", "and", "at", "on", "in", "de", "la", "del"]);
  return n.toLowerCase().split(" ").map((w, i) => (i > 0 && small.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1))).join(" ");
}

const NAMED = /state (park|recreation area|beach|historic park|natural area|seashore|forest|reserve)|\bsp\b|\bsra\b/i;

/** Rough center of a polygon (the average of its outer ring), used when the service sends no centroid. */
function center(f: Feature): { lat: number; lon: number } | null {
  if (f.centroid) return { lat: f.centroid.y, lon: f.centroid.x };
  const ring = f.geometry?.rings?.[0];
  if (!ring?.length) return null;
  const [sx, sy] = ring.reduce(([a, b], [x, y]) => [a + x, b + y], [0, 0]);
  return { lat: sy / ring.length, lon: sx / ring.length };
}

/** Merge PAD-US parcels into one entry per park (same state + name), weighted by acreage. */
export function buildStateParks(features: Feature[]): StatePark[] {
  const by = new Map<string, StatePark & { w: number }>();
  for (const f of features) {
    const a = f.attributes;
    const rawName = String(a.Unit_Nm ?? "").trim();
    if (!rawName || a.Pub_Access === "XA") continue; // closed to the public
    const des = String(a.Des_Tp ?? "");
    if (!NAMED.test(rawName) && des !== "SP" && des !== "SREC") continue;
    const c = center(f);
    if (!c || !Number.isFinite(c.lat) || !Number.isFinite(c.lon)) continue;
    const state = stateCode(String(a.State_Nm ?? ""));
    const name = tidyName(rawName);
    const key = `${state}|${name.toLowerCase()}`;
    const acres = Number(a.GIS_Acres) || 1;
    const cur = by.get(key);
    if (!cur) {
      by.set(key, { id: key.replace(/[^a-z0-9|]+/gi, "-").replace("|", "-").toLowerCase(), name, state, lat: c.lat, lon: c.lon, acres, designation: des, w: acres });
    } else {
      const w = cur.w + acres;
      cur.lat = (cur.lat * cur.w + c.lat * acres) / w;
      cur.lon = (cur.lon * cur.w + c.lon * acres) / w;
      cur.w = w; cur.acres += acres;
    }
  }
  return [...by.values()].map(({ w: _w, ...p }) => ({ ...p, lat: +p.lat.toFixed(5), lon: +p.lon.toFixed(5), acres: Math.round(p.acres) }))
    .sort((a, b) => a.state.localeCompare(b.state) || a.name.localeCompare(b.name));
}

const toRad = (d: number) => (d * Math.PI) / 180;
export function miles(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  const h = Math.sin(toRad(b.lat - a.lat) / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(toRad(b.lon - a.lon) / 2) ** 2;
  return 3958.8 * 2 * Math.asin(Math.sqrt(h));
}

/** The nearest state parks to each national park: within the park's own radius plus 75 miles. */
export function nearestForParks(parks: { code: string; lat: number; lon: number; radiusKm: number }[], all: StatePark[]) {
  const out: Record<string, { id: string; miles: number }[]> = {};
  for (const p of parks) {
    const reach = p.radiusKm / 1.609 + 75;
    const list = all.map((s) => ({ id: s.id, miles: Math.round(miles(p, s)) })).filter((s) => s.miles <= reach).sort((a, b) => a.miles - b.miles).slice(0, MAX_NEARBY);
    if (list.length) out[p.code] = list;
  }
  return out;
}

async function download(): Promise<Feature[]> {
  const all: Feature[] = [];
  for (let offset = 0; offset < 200_000; offset += PAGE) {
    const q = new URLSearchParams({
      where: "Mang_Name = 'SPR' AND GIS_Acres >= 20",
      outFields: "Unit_Nm,State_Nm,Des_Tp,GIS_Acres,Pub_Access",
      returnGeometry: "true", returnCentroid: "true", maxAllowableOffset: "0.01", outSR: "4326",
      resultOffset: String(offset), resultRecordCount: String(PAGE), f: "json",
    });
    const res = await fetch(`${SERVICE}?${q}`, { headers: { "User-Agent": "TrailsTV/1.0 (https://trailstv.com; trailstv@gmail.com)" }, signal: AbortSignal.timeout(60_000) });
    if (!res.ok) throw new Error(`PAD-US answered HTTP ${res.status}`);
    const j = (await res.json()) as { features?: Feature[]; exceededTransferLimit?: boolean; error?: { message: string } };
    if (j.error) throw new Error(`PAD-US: ${j.error.message}`);
    all.push(...(j.features ?? []));
    if (!j.exceededTransferLimit && (j.features?.length ?? 0) < PAGE) break;
  }
  return all;
}

function loadParks() {
  const dir = path.join(ROOT, "content/parks");
  return fs.readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")));
}

async function main() {
  const i = process.argv.indexOf("--from-file");
  const features: Feature[] = i > 0 ? JSON.parse(fs.readFileSync(process.argv[i + 1], "utf8")).features : await download();
  const all = buildStateParks(features);
  if (all.length < 100 && i < 0) throw new Error(`Only ${all.length} state parks came back; keeping the existing files.`);
  const nearby = nearestForParks(loadParks(), all);
  const asOf = new Date().toISOString().slice(0, 10);
  fs.writeFileSync(path.join(ROOT, "content/state-parks.json"), JSON.stringify({ asOf, source: "USGS PAD-US", parks: all }, null, 1));
  fs.writeFileSync(path.join(ROOT, "content/nearby-state-parks.json"), JSON.stringify({ asOf, parks: nearby }, null, 1));
  console.log(`✓ ${all.length} state parks · nearby lists for ${Object.keys(nearby).length} national parks`);
}

if (require.main === module) main().catch((e) => { console.error(`⚠ State parks not updated: ${(e as Error).message}`); process.exit(1); });
