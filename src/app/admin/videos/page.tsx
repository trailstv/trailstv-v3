import Link from "next/link";
import { getActivities, getParks } from "@/lib/content";
import { getFileVideos } from "@/lib/videos";
import { parseVideoUrl } from "@/lib/video-url";
import { HOME, introCoverage, listAdminVideos, placeName, placeOptions } from "@/lib/videos-admin";
import { db } from "@/lib/db";
import { Notice } from "../Notice";

/** Alaska, Hawaii and the territories: outside the lower-48 count. */
const OUTSIDE_48 = ["AK", "HI", "AS", "VI"];

const thumb = (url: string) => {
  const s = parseVideoUrl(url);
  return s?.provider === "youtube" ? `https://i.ytimg.com/vi/${s.videoId}/mqdefault.jpg` : null;
};

interface Row {
  id: string; parkCode: string; title: string; url: string; activity: string | null; access: "free" | "plus";
  live: boolean; updated: Date | null; file?: string;
}

export default async function AdminVideos({ searchParams }: { searchParams: Promise<{ park?: string; show?: string; notice?: string; error?: string }> }) {
  const { park, show, notice, error } = await searchParams;
  const [adminRows, playing] = await Promise.all([listAdminVideos(), introCoverage()]);
  const files = getFileVideos();
  const actName = Object.fromEntries(getActivities().map((a) => [a.slug, a.name]));

  const rows: Row[] = [
    ...adminRows.map((r) => ({ id: r.id, parkCode: r.parkCode, title: r.title, url: r.url, activity: r.activity, access: r.access, live: r.live, updated: r.updatedAt })),
    ...files.filter((f) => !adminRows.some((r) => r.id === f.id)).map((f) => ({
      id: f.id, parkCode: f.parkCode, title: f.title, url: f.url, activity: f.activity ?? null, access: f.access, live: true, updated: null, file: f.file,
    })),
  ]
    .filter((r) => !park || r.parkCode === park)
    .filter((r) => show === "drafts" ? !r.live : show === "live" ? r.live : true)
    .sort((a, b) => placeName(a.parkCode).localeCompare(placeName(b.parkCode)) || (a.activity ?? "").localeCompare(b.activity ?? ""));

  // Coverage: which parks have a park intro playing.
  const parks = getParks();
  const lower48 = parks.filter((p) => !p.states.some((s) => OUTSIDE_48.includes(s)));
  const missing = (list: typeof parks) => list.filter((p) => !playing.has(p.code)).sort((a, b) => a.name.localeCompare(b.name));
  const missing48 = missing(lower48);
  const missingOther = missing(parks.filter((p) => !lower48.includes(p)));
  const here = new URLSearchParams({ ...(park ? { park } : {}), ...(show ? { show } : {}) }).toString();

  return (
    <>
      <div className="admin-head">
        <div>
          <h1>Videos</h1>
          <p className="muted" style={{ margin: 0 }}>Paste YouTube or Vimeo links; they show on the park pages right away, no deploy needed.</p>
        </div>
        <Link className="btn" href={park ? `/admin/videos/new?park=${park}` : "/admin/videos/new"}>+ Add video</Link>
      </div>
      {!db && <div className="notice warn">Connect the database (DATABASE_URL) to add videos here.</div>}
      <Notice notice={notice} error={error} />

      <section className="card coverage">
        <div className="coverage-stats">
          <div><b>{lower48.length - missing48.length}</b><span> of {lower48.length} lower-48 park pages have an intro</span></div>
          <div><b>{parks.length - missing48.length - missingOther.length}</b><span> of {parks.length} park pages in all</span></div>
          <div><b>{playing.has(HOME) ? "✓" : "—"}</b><span> homepage intro {playing.has(HOME) ? "is live" : <Link href={`/admin/videos/new?park=${HOME}`}>add it</Link>}</span></div>
        </div>
        <div className="progress" aria-hidden="true"><span style={{ width: `${Math.round(((lower48.length - missing48.length) / lower48.length) * 100)}%` }} /></div>
        {missing48.length > 0 && (
          <details>
            <summary className="small">Lower-48 parks still needing an intro ({missing48.length})</summary>
            <p className="chips small">
              {missing48.map((p) => <Link key={p.code} className="chip" href={`/admin/videos/new?park=${p.code}`}>+ {p.name.replace(/ National Parks?( and Preserve)?$/, "")}</Link>)}
            </p>
          </details>
        )}
        {missingOther.length > 0 && (
          <details>
            <summary className="small">Alaska, Hawaii and territories ({missingOther.length})</summary>
            <p className="chips small">
              {missingOther.map((p) => <Link key={p.code} className="chip" href={`/admin/videos/new?park=${p.code}`}>+ {p.name.replace(/ National Parks?( and Preserve)?$/, "")}</Link>)}
            </p>
          </details>
        )}
      </section>

      <form method="get" className="admin-filters">
        <select name="park" defaultValue={park ?? ""} aria-label="Park">
          <option value="">All parks</option>
          {placeOptions().map((p) => <option key={p.code} value={p.code}>{p.name}</option>)}
        </select>
        <select name="show" defaultValue={show ?? ""} aria-label="Status">
          <option value="">Live and drafts</option>
          <option value="live">Live only</option>
          <option value="drafts">Drafts only</option>
        </select>
        <button type="submit" className="btn-outline">Show</button>
        {here && <Link href="/admin/videos" className="small">Clear</Link>}
      </form>

      {!rows.length ? (
        <p className="muted">{park ? <>No videos for {placeName(park)} yet. <Link href={`/admin/videos/new?park=${park}`}>Add one</Link>.</> : "No videos yet. Add your first one above."}</p>
      ) : (
        <div className="table-wrap">
          <table className="admin-table video-table">
            <thead><tr><th></th><th>Video</th><th>Where</th><th>Who</th><th>Status</th></tr></thead>
            <tbody>
              {rows.map((r) => {
                const t = thumb(r.url);
                const isPlaying = !r.activity && playing.get(r.parkCode) === r.id;
                const isBackup = !r.activity && r.live && playing.has(r.parkCode) && !isPlaying;
                return (
                  <tr key={r.id} className={r.live ? "" : "inactive"}>
                    <td className="vt-thumb">{t ? <img src={t} alt="" loading="lazy" /> : <span>▶</span>}</td>
                    <td>
                      {r.file ? <b>{r.title}</b> : <Link href={`/admin/videos/${r.id}`}><b>{r.title}</b></Link>}
                      <div className="small muted"><a href={r.url} target="_blank" rel="noopener">{r.url.replace(/^https?:\/\/(www\.)?/, "").slice(0, 48)}</a></div>
                      {r.file && <div className="small muted">From {r.file} (edit it in GitHub)</div>}
                    </td>
                    <td>
                      {r.parkCode === HOME ? "Homepage" : <Link href={`/parks/${r.parkCode}`} target="_blank">{placeName(r.parkCode)}</Link>}
                      <div className="small muted">{r.activity ? `${actName[r.activity] ?? r.activity} only` : r.parkCode === HOME ? "Below the map" : "Park intro"}</div>
                    </td>
                    <td>{r.access === "plus" ? <span className="tag tag-plus">TrailsTV+</span> : "Everyone"}</td>
                    <td>
                      {!r.live ? <span className="tag">Draft</span> : isPlaying ? <span className="tag tag-live">Playing</span> : isBackup ? <span className="tag" title="Another intro for this park plays first. Change Order to swap them.">Live · not first</span> : <span className="tag tag-live">Live</span>}
                      {r.updated && <div className="small muted">{r.updated.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "America/Los_Angeles" })}</div>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
