"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { PERMIT_TYPE_LABEL, PERMITS_AS_OF, permitsForActivity, recGovSearch, type Permit } from "@/lib/permits";

const asOf = new Date(`${PERMITS_AS_OF}T12:00:00`).toLocaleDateString("en-US", { month: "long", year: "numeric" });

function PermitRow({ p }: { p: Permit }) {
  return (
    <li className="permit">
      <div className="permit-head">
        <span className={`permit-type t-${p.type}`}>{PERMIT_TYPE_LABEL[p.type]}</span>
        <b>{p.title}</b>
      </div>
      <div className="small muted">{p.when}</div>
      <p className="small" style={{ margin: ".25rem 0 .35rem" }}>{p.how}</p>
      <a className="small permit-link" href={p.url} target="_blank" rel="noopener">How to get it ↗</a>
    </li>
  );
}

function Panel({ parkCode, parkName, activityNames }: { parkCode: string; parkName: string; activityNames: Record<string, string> }) {
  const activity = useSearchParams().get("activity");
  const { relevant, other } = permitsForActivity(parkCode, activity);
  const actName = activity ? activityNames[activity] : null;
  const none = !relevant.length && !other.length;

  return (
    <section className="permits card" id="permits" aria-labelledby="permits-h">
      <h2 id="permits-h" style={{ marginTop: 0 }}>🎟 Permits &amp; Reservations{actName && <span className="muted" style={{ fontWeight: 400 }}> · {actName}</span>}</h2>
      {none ? (
        <p className="small" style={{ margin: 0 }}>No lotteries, timed entry or special tickets needed here. Overnight backpacking may still need a backcountry permit from the park.</p>
      ) : !relevant.length ? (
        <p className="small" style={{ margin: 0 }}>Nothing extra needed for {actName?.toLowerCase()} here.</p>
      ) : (
        <ul className="permit-list">{relevant.map((p) => <PermitRow key={p.id} p={p} />)}</ul>
      )}
      {other.length > 0 && (
        <details>
          <summary className="small">Other permits in this park ({other.length})</summary>
          <ul className="permit-list">{other.map((p) => <PermitRow key={p.id} p={p} />)}</ul>
        </details>
      )}
      <p className="small muted" style={{ margin: ".6rem 0 0" }}>
        Checked {asOf}. Rules change each year, so confirm on the official page before you go. ·{" "}
        <a href={recGovSearch(parkName)} target="_blank" rel="noopener">All {parkName} permits &amp; campsites on Recreation.gov ↗</a>
      </p>
    </section>
  );
}

/** Permits & reservations for a park, following the activity pills (?activity=…). */
export function PermitsPanel(props: { parkCode: string; parkName: string; activityNames: Record<string, string> }) {
  return <Suspense fallback={null}><Panel {...props} /></Suspense>;
}

/** Small "Permit required" tag for trail rows and headers. */
export function PermitBadge({ p }: { p: Permit | null }) {
  if (!p) return null;
  return <span className={`permit-badge t-${p.type}`} title={`${p.title}: ${p.when}`}>🎟 {p.trailNote ?? (p.type === "lottery" ? "Permit by lottery" : p.type === "tickets" ? "Tickets required" : "Permit required")}</span>;
}
