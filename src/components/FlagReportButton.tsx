"use client";
import { useState } from "react";

const REASONS: [string, string][] = [
  ["spam", "Spam or advertising"],
  ["offensive", "Offensive or abusive"],
  ["wrong-info", "Wrong or dangerous information"],
  ["other", "Something else"],
];

/** "Report" link under a trip report: pick a reason, and the admins see it in Admin → Reports. */
export function FlagReportButton({ reportId }: { reportId: string }) {
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [msg, setMsg] = useState("");

  async function send(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setState("sending");
    const res = await fetch(`/api/reports/${reportId}/flag`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason: f.get("reason"), note: String(f.get("note") || "") || undefined }),
    });
    const j = await res.json().catch(() => ({}));
    if (res.ok) { setState("done"); setMsg(j.already ? "You already reported this. Thanks." : "Thanks. An admin will take a look."); return; }
    setState("error");
    setMsg(res.status === 401 ? "Sign in to report a trip report." : typeof j.error === "string" ? j.error : "Couldn't send. Try again.");
  }

  if (state === "done") return <p className="small muted" role="status" style={{ margin: 0 }}>{msg}</p>;
  if (!open) return <button type="button" className="linkish small flag-link" onClick={() => setOpen(true)}>Report</button>;
  return (
    <form onSubmit={send} className="flag-form">
      <fieldset>
        <legend className="small"><b>What&rsquo;s wrong with this report?</b></legend>
        {REASONS.map(([v, l], i) => (
          <label key={v} className="small"><input type="radio" name="reason" value={v} required defaultChecked={i === 0} /> {l}</label>
        ))}
      </fieldset>
      <input name="note" maxLength={500} placeholder="Anything else we should know? (optional)" aria-label="Note for the admins" />
      <div className="flag-actions">
        <button type="submit" className="btn-outline" disabled={state === "sending"}>{state === "sending" ? "Sending…" : "Send report"}</button>
        <button type="button" className="linkish small" onClick={() => setOpen(false)}>Cancel</button>
      </div>
      {state === "error" && <p className="small" style={{ color: "var(--danger)", margin: 0 }} role="alert">{msg}</p>}
    </form>
  );
}
