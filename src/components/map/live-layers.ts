import type { MapMarker } from "./LeafletMap";
import { LAYER } from "./park-pins";

/**
 * Loads a park's live map layers from our own API (keys stay server-side).
 * Each layer is handed over as soon as its own data arrives; `done` runs once all have answered.
 */
export function loadParkLayers(parkCode: string, put: (name: string, ms: MapMarker[]) => void, done?: () => void): () => void {
  let cancelled = false;
  const get = (src: string) => fetch(`/api/parks/${parkCode}/${src}`).then((r) => r.json()).catch(() => null);
  const set = (name: string, ms: MapMarker[]) => { if (!cancelled) put(name, ms); };
  // A source that failed is left out, so the activity buttons know not to hide on its account.
  const ok = (r: any) => r && r.ok !== false && Array.isArray(r.data);
  const jobs = [
    get("campgrounds").then((camps) => ok(camps) && set(LAYER.campgrounds, (camps?.data ?? [])
      .filter((c: any) => c.latitude && c.longitude)
      .map((c: any) => ({ lat: +c.latitude, lon: +c.longitude, kind: "campground", label: c.name, href: c.reservationUrl || undefined, detail: `${c.campsites?.totalSites ?? "?"} sites` })))),
    get("rivers").then((rivers) => {
      if (!ok(rivers)) return;
      const bySite = new Map<string, MapMarker>();
      for (const g of rivers?.data ?? []) {
        if (g.lat == null) continue;
        const m = bySite.get(g.siteId) ?? { lat: g.lat, lon: g.lon, kind: "riverGauge" as const, label: g.siteId, href: `https://waterdata.usgs.gov/monitoring-location/${g.siteId}/`, detail: "" };
        m.detail = [m.detail, `${g.value} ${g.unit}`].filter(Boolean).join(" · ");
        bySite.set(g.siteId, m);
      }
      set(LAYER.rivers, [...bySite.values()]);
    }),
    get("boatLaunches").then((boats) => ok(boats) && set(LAYER.boat, (boats?.data ?? []).map((f: any) => ({ lat: f.lat, lon: f.lon, kind: "boatLaunch", label: f.name })))),
    get("paddleSpots").then((paddle) => ok(paddle) && set(LAYER.paddle, (paddle?.data ?? []).map((s: any) => ({ lat: s.lat, lon: s.lon, kind: "paddleSpot", label: s.name, detail: [s.typeLabel, s.detail].filter(Boolean).join(" · "), href: s.website || undefined })))),
    // NPS things to do and places, tagged by activity (scenic drives, stargazing spots, caves…)
    get("places").then((places) => ok(places) && set(LAYER.places, (places?.data ?? []).map((p: any) => ({ id: `place-${p.id}`, lat: p.lat, lon: p.lon, kind: "viewpoint", label: p.title, href: p.url, activities: p.activities })))),
  ];
  Promise.allSettled(jobs).then(() => { if (!cancelled) done?.(); });
  return () => { cancelled = true; };
}
