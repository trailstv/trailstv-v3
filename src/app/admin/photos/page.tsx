import Link from "next/link";
import { getActivities, getActivity, getPark, getParks } from "@/lib/content";
import { blobEnabled, listPhotos } from "@/lib/photos";
import { Notice } from "../Notice";
import { PhotoUploader } from "./PhotoUploader";

export default async function AdminPhotos({ searchParams }: { searchParams: Promise<{ park?: string; notice?: string; error?: string }> }) {
  const { park, notice, error } = await searchParams;
  const parkCode = park && getPark(park) ? park : undefined;
  const rows = await listPhotos(parkCode);
  const parks = getParks().map((p) => ({ code: p.code, name: p.name })).sort((a, b) => a.name.localeCompare(b.name));
  const here = `/admin/photos${parkCode ? `?park=${parkCode}` : ""}`;
  return (
    <>
      <h1>Photos</h1>
      <p className="muted">Your photos show first in each park&rsquo;s Photos strip, above Trip Reports, ahead of Park Service photos. Tag an activity so it shows when that activity is picked.</p>
      <Notice notice={notice} error={error} />
      {blobEnabled() ? (
        <PhotoUploader parks={parks} activities={getActivities().map((a) => ({ slug: a.slug, name: a.name }))} defaultPark={parkCode} />
      ) : (
        <div className="notice warn">Turn on Vercel Blob to upload photos: Vercel → Storage → Create → Blob, connect it to this project, then redeploy.</div>
      )}
      <form method="get" className="chips" style={{ margin: "1.25rem 0 .75rem", alignItems: "center" }}>
        <label className="small">Show park{" "}
          <select name="park" defaultValue={parkCode ?? ""}>
            <option value="">All parks</option>
            {parks.map((p) => <option key={p.code} value={p.code}>{p.name}</option>)}
          </select>
        </label>
        <button type="submit" className="btn-outline">Show</button>
      </form>
      {!rows.length && <p className="muted">No photos yet{parkCode ? " for this park" : ""}.</p>}
      <div className="admin-photo-grid">
        {rows.map((p) => (
          <article key={p.id} className={`card ${p.hidden ? "is-hidden" : ""}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.url} alt={p.alt} loading="lazy" />
            <b className="small">{p.caption}</b>
            <span className="small muted">
              <Link href={`/parks/${p.parkCode}${p.activity ? `?activity=${p.activity}` : ""}`}>{getPark(p.parkCode)?.name ?? p.parkCode}</Link>
              {" · "}{p.activity ? getActivity(p.activity)?.name ?? p.activity : "Any activity"}{p.hidden ? " · Hidden" : ""}
            </span>
            <span className="small muted">{p.credit}</span>
            <form method="post" action={`/api/admin/photos/${p.id}`} className="inquiry-actions">
              <input type="hidden" name="returnTo" value={here} />
              {p.hidden ? <button name="action" value="show" className="btn-outline">Show</button> : <button name="action" value="hide" className="btn-outline">Hide</button>}
              <label className="small"><input type="checkbox" name="confirm" value="1" /> Confirm</label>
              <button name="action" value="delete" className="btn-outline danger">Delete</button>
            </form>
          </article>
        ))}
      </div>
    </>
  );
}
