import stateParks from "../../content/state-parks.json";
import nearby from "../../content/nearby-state-parks.json";

export interface StatePark { id: string; name: string; state: string; lat: number; lon: number; acres: number; designation: string }
export interface NearbyStatePark extends StatePark { miles: number; mapsUrl: string }

const byId = new Map((stateParks.parks as StatePark[]).map((p) => [p.id, p]));

/** The state parks nearest a national park (closest first), refreshed from USGS PAD-US on each deploy. */
export function getNearbyStateParks(code: string): NearbyStatePark[] {
  const list = (nearby.parks as Record<string, { id: string; miles: number }[]>)[code] ?? [];
  return list.flatMap(({ id, miles }) => {
    const p = byId.get(id);
    if (!p) return [];
    return [{ ...p, miles, mapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${p.name}, ${p.state}`)}` }];
  });
}

export const stateParksAsOf = () => stateParks.asOf as string | null;
