import "server-only";
import { fetchSource, missingKey } from "./http";

// National Park Service API – free key: https://www.nps.gov/subjects/developer/
const BASE = "https://developer.nps.gov/api/v1";
const ATTR = "National Park Service (nps.gov)";

function npsUrl(endpoint: string, params: Record<string, string>) {
  const q = new URLSearchParams({ ...params, api_key: process.env.NPS_API_KEY ?? "" });
  return `${BASE}/${endpoint}?${q}`;
}

interface NpsList<T> { total: string; data: T[] }

export interface NpsAlert { id: string; title: string; description: string; category: string; url: string; lastIndexedDate: string }

export function getParkAlerts(parkCode: string) {
  if (!process.env.NPS_API_KEY) return Promise.resolve(missingKey<NpsAlert[]>("nps-alerts", ATTR, "NPS_API_KEY"));
  return fetchSource<NpsList<NpsAlert>, NpsAlert[]>(
    "nps-alerts", ATTR, npsUrl("alerts", { parkCode, limit: "50" }),
    { revalidate: 900 },
    (r) => r.data.map(({ id, title, description, category, url, lastIndexedDate }) => ({ id, title, description, category, url, lastIndexedDate })),
  );
}

/** Climbing closures are published as NPS alerts – filter by keyword. */
export async function getClimbingClosures(parkCode: string) {
  const alerts = await getParkAlerts(parkCode);
  if (!alerts.ok || !alerts.data) return { ...alerts, source: "nps-climbing" };
  const re = /climb|raptor|peregrine|falcon|nesting|route closure/i;
  return { ...alerts, source: "nps-climbing", data: alerts.data.filter((a) => re.test(a.title + " " + a.description)) };
}

export interface Campground {
  id: string; name: string; description: string; url: string; reservationUrl: string;
  latitude: string; longitude: string;
  numberOfSitesReservable: string; numberOfSitesFirstComeFirstServe: string;
  campsites: { totalSites: string; tentOnly: string; rvOnly: string; group: string; walkBoatTo: string };
  operatingHours?: { description: string }[];
}

export function getCampgrounds(parkCode: string) {
  if (!process.env.NPS_API_KEY) return Promise.resolve(missingKey<Campground[]>("nps-campgrounds", ATTR, "NPS_API_KEY"));
  return fetchSource<NpsList<Campground>, Campground[]>(
    "nps-campgrounds", ATTR, npsUrl("campgrounds", { parkCode, limit: "100" }),
    { revalidate: 21600 }, (r) => r.data,
  );
}

export interface Webcam { id: string; title: string; description: string; url: string; isStreaming: boolean; status: string; images: { url: string; altText: string }[] }

export function getWebcams(parkCode: string) {
  if (!process.env.NPS_API_KEY) return Promise.resolve(missingKey<Webcam[]>("nps-webcams", ATTR, "NPS_API_KEY"));
  return fetchSource<NpsList<Webcam>, Webcam[]>(
    "nps-webcams", ATTR, npsUrl("webcams", { parkCode, limit: "50" }),
    { revalidate: 21600 },
    (r) => r.data.map(({ id, title, description, url, isStreaming, status, images }) => ({ id, title, description, url, isStreaming, status, images })),
  );
}

export interface ThingToDo { id: string; title: string; shortDescription: string; url: string; activities: { name: string }[]; duration: string; images: { url: string; altText: string }[] }

export function getThingsToDo(parkCode: string) {
  if (!process.env.NPS_API_KEY) return Promise.resolve(missingKey<ThingToDo[]>("nps-thingstodo", ATTR, "NPS_API_KEY"));
  return fetchSource<NpsList<ThingToDo>, ThingToDo[]>(
    "nps-thingstodo", ATTR, npsUrl("thingstodo", { parkCode, limit: "200" }),
    { revalidate: 86400 }, (r) => r.data,
  );
}

/* ------------------------- Places to do each activity (map pins) ------------------------- */

export interface ParkPlace { id: string; title: string; lat: number; lon: number; url?: string; activities: string[] }

interface NpsThing { id: string; title: string; url?: string; latitude?: string; longitude?: string; activities?: { name: string }[]; tags?: string[]; images?: { url: string; title?: string; altText?: string; caption?: string; credit?: string }[] }

/** Words in a place's name or tags that say which activity it's for (NPS places carry no activity list). */
const PLACE_WORDS: [RegExp, string[]][] = [
  [/overlook|viewpoint|vista|scenic (drive|road|loop)|byway|parkway|skyline drive/i, ["scenic-driving", "photography"]],
  [/\bbeach|swim/i, ["swimming"]],
  [/\bcaves?\b|cavern/i, ["caving"]],
  [/campground/i, ["camping"]],
  [/boat (ramp|launch)|marina/i, ["boating", "fishing"]],
  [/canoe|kayak|paddl/i, ["kayaking"]],
  [/snorkel|dive site/i, ["snorkeling"]],
  [/stargaz|night sky|astronom/i, ["stargazing"]],
];

/**
 * NPS "things to do" and "places" with a location, tagged with TrailsTV activity slugs,
 * so activities like scenic driving, stargazing or caving have real spots on the park map.
 */
export async function getParkPlaces(parkCode: string, activityMap: { slug: string; npsActivities?: string[] }[]) {
  const ATTR_P = "National Park Service (nps.gov)";
  if (!process.env.NPS_API_KEY) return missingKey<ParkPlace[]>("nps-places", ATTR_P, "NPS_API_KEY");
  const pick = (list: NpsThing[]) => list ?? [];
  const [todo, places] = await Promise.all([
    fetchSource<NpsList<NpsThing>, NpsThing[]>("nps-thingstodo", ATTR_P, npsUrl("thingstodo", { parkCode, limit: "300" }), { revalidate: 86400, timeoutMs: 12000, retries: 1 }, (r) => pick(r.data)),
    fetchSource<NpsList<NpsThing>, NpsThing[]>("nps-places", ATTR_P, npsUrl("places", { parkCode, limit: "300" }), { revalidate: 86400, timeoutMs: 12000, retries: 1 }, (r) => pick(r.data)),
  ]);
  const byNpsName = new Map<string, string[]>();
  for (const a of activityMap) for (const n of a.npsActivities ?? []) byNpsName.set(n.toLowerCase(), [...(byNpsName.get(n.toLowerCase()) ?? []), a.slug]);

  const out: ParkPlace[] = [];
  for (const t of [...(todo.data ?? []), ...(places.data ?? [])]) {
    const lat = Number(t.latitude), lon = Number(t.longitude);
    if (!t.latitude || !t.longitude || !Number.isFinite(lat) || !Number.isFinite(lon) || (lat === 0 && lon === 0)) continue;
    const acts = new Set<string>();
    for (const a of t.activities ?? []) for (const s of byNpsName.get(a.name.toLowerCase()) ?? []) acts.add(s);
    const words = [t.title, ...(t.tags ?? [])].join(" ");
    for (const [re, slugs] of PLACE_WORDS) if (re.test(words)) slugs.forEach((s) => acts.add(s));
    if (!acts.size) continue;
    out.push({ id: t.id, title: t.title, lat, lon, url: t.url || undefined, activities: [...acts] });
  }
  const ok = todo.ok || places.ok;
  return { source: "nps-places", ok, fetchedAt: new Date().toISOString(), attribution: ATTR_P, data: out, error: ok ? undefined : todo.error };
}

/* ------------------------------ Photos by activity ------------------------------ */

export interface ActivityPhoto { src: string; alt: string; caption: string; credit: string; activities: string[]; source: "nps" | "trailstv"; id: string }

/** NPS "things to do" photos, tagged with TrailsTV activity slugs (public domain unless credited otherwise). */
export async function getNpsActivityPhotos(parkCode: string, activityMap: { slug: string; npsActivities?: string[] }[]): Promise<ActivityPhoto[]> {
  if (!process.env.NPS_API_KEY) return [];
  const todo = await fetchSource<NpsList<NpsThing>, NpsThing[]>("nps-thingstodo", "National Park Service (nps.gov)", npsUrl("thingstodo", { parkCode, limit: "300" }), { revalidate: 86400, timeoutMs: 12000, retries: 1 }, (r) => r.data ?? []);
  const byNpsName = new Map<string, string[]>();
  for (const a of activityMap) for (const n of a.npsActivities ?? []) byNpsName.set(n.toLowerCase(), [...(byNpsName.get(n.toLowerCase()) ?? []), a.slug]);
  const seen = new Set<string>();
  const out: ActivityPhoto[] = [];
  for (const t of todo.data ?? []) {
    const acts = [...new Set((t.activities ?? []).flatMap((a) => byNpsName.get(a.name.toLowerCase()) ?? []))];
    if (!acts.length) continue;
    for (const img of (t.images ?? []).slice(0, 2)) {
      if (!img.url || seen.has(img.url)) continue;
      seen.add(img.url);
      out.push({
        id: img.url, src: img.url, activities: acts, source: "nps",
        alt: img.altText || img.title || t.title,
        caption: img.title && img.title !== t.title ? `${t.title}: ${img.title}` : t.title,
        credit: img.credit ? (/nps/i.test(img.credit) ? img.credit : `${img.credit} (via NPS)`) : "NPS Photo",
      });
    }
  }
  return out;
}
