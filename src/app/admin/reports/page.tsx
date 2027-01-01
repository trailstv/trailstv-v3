import Link from "next/link";
import { getPark, getTrail } from "@/lib/content";
import { AUTO_HIDE_FLAGS, FLAG_REASON_LABEL, listForModeration, REPORTS_PER_DAY, type ModerationFilter } from "@/lib/reports-moderation";
import { Notice } from "../Notice";

const when = (d: Date) => d.toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Los_Angeles" });
const TABS: [ModerationFilter, string][] = [["flagged", "Flagged"], ["hidden", "Hidden"], ["recent", "All recent"]];

export default async function AdminReports({ searchParams }: { searchParams: Promise<{ show?: string; notice?: string; error?: string }> }) {
  const { show, notice, error } = await searchParams;
  const filter: ModerationFilter = show === "hidden" || show === "recent" ? show : "flagged";
  const rows = await listForModeration(filter);
  const here = `/admin/reports${filter === "flagged" ? "" : `?show=${filter}`}`;
  return (
    <>
      <h1>Trip Reports</h1>
      <p className="muted">
        Members can flag a report from the park or trail page. A report hides itself after {AUTO_HIDE_FLAGS} flags until you review it.
        Each member can post up to {REPORTS_PER_DAY} reports a day.
      </p>
      <Notice notice={notice} error={error} />
      <p className="chips">
        {TABS.map(([k, l]) => <Link key={k} className={`chip ${filter === k ? "active" : ""}`} href={k === "flagged" ? "/admin/reports" : `/admin/reports?show=${k}`}>{l}</Link>)}
      </p>
      {!rows.length && <p className="muted">{filter === "flagged" ? "No flagged reports. All clear." : "Nothing here."}</p>}
      <div className="inquiries">
        {rows.map(({ report: r, flags, email, flagList }) => {
          const park = getPark(r.parkCode);
          const trail = r.trailId ? getTrail(r.trailId) : undefined;
          return (
            <article key={r.id} className={`card inquiry ${r.hidden ? "status-spam" : ""}`}>
              <header>
                <div>
                  <b>{r.authorName}</b>{email && <span className="small muted"> · {email}</span>}
                  <div className="small muted">
                    <Link href={trail ? `/trails/${trail.id}` : `/parks/${r.parkCode}`}>{trail?.name ?? park?.name ?? r.parkCode}</Link>
                    {" · "}{"★".repeat(r.rating)} · {r.activity} · posted {when(r.createdAt)}
                  </div>
                </div>
                <span className="tier">{r.hidden ? "Hidden" : "Showing"}{flags ? ` · ${flags} flag${flags > 1 ? "s" : ""}` : ""}</span>
              </header>
              <p className="inquiry-msg">{r.body}</p>
              {flagList.length > 0 && (
                <ul className="small" style={{ margin: ".25rem 0 .5rem", paddingLeft: "1.1rem" }}>
                  {flagList.map((f) => <li key={f.id}>{FLAG_REASON_LABEL[f.reason as keyof typeof FLAG_REASON_LABEL] ?? f.reason}{f.note ? `: “${f.note}”` : ""} <span className="muted">· {when(f.createdAt)}</span></li>)}
                </ul>
              )}
              <form method="post" action={`/api/admin/reports/${r.id}`} className="inquiry-actions">
                <input type="hidden" name="returnTo" value={here} />
                {r.hidden
                  ? <button type="submit" name="action" value="show" className="btn-outline">Show again</button>
                  : <button type="submit" name="action" value="hide" className="btn-outline">Hide</button>}
                {flags > 0 && !r.hidden && <button type="submit" name="action" value="clear-flags" className="btn-outline">Keep it, clear flags</button>}
                <label className="small"><input type="checkbox" name="confirm" value="1" /> Confirm delete</label>
                <button type="submit" name="action" value="delete" className="btn-outline danger">Delete</button>
              </form>
            </article>
          );
        })}
      </div>
    </>
  );
}
