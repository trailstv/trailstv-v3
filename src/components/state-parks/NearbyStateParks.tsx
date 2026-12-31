import { getNearbyStateParks } from "@/lib/state-parks";
import { ShowMoreList } from "./ShowMoreList";

/** "Nearby State Parks" on a national park page. Hidden when none are within reach. */
export function NearbyStateParks({ parkCode, parkName }: { parkCode: string; parkName: string }) {
  const parks = getNearbyStateParks(parkCode);
  if (!parks.length) return null;
  return (
    <section aria-labelledby="nearby-state-parks">
      <h2 id="nearby-state-parks">Nearby State Parks</h2>
      <p className="small muted" style={{ marginTop: 0 }}>State parks within driving distance of {parkName}, closest first. Straight-line miles.</p>
      <ShowMoreList
        items={parks.map((p) => (
          <a key={p.id} href={p.mapsUrl} target="_blank" rel="noopener noreferrer">
            <b>{p.name}</b> <span className="small muted">· {p.state} · {p.miles} mi</span>
          </a>
        ))}
      />
      <p className="small muted">Source: USGS Protected Areas Database (PAD-US).</p>
    </section>
  );
}
