/**
 * Error alerts: when a page or API route fails on the live site, email the owner.
 * Needs RESEND_API_KEY (see src/lib/email.ts). ALERT_EMAIL sets the recipient (default trailstv@gmail.com).
 * At most one email per kind of error per 30 minutes per server, and 20 an hour in total, so a bad
 * deploy can't flood your inbox. Every error is also in Vercel → Logs.
 */
export async function register() {}

const sent = new Map<string, number>();
let hourStart = 0;
let hourCount = 0;

export async function onRequestError(
  err: unknown,
  request: { path: string; method: string },
  context: { routerKind: string; routePath: string; routeType: string },
) {
  if (process.env.NODE_ENV !== "production" || !process.env.RESEND_API_KEY) return;
  if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production") return; // previews stay quiet
  const e = err as Error & { digest?: string };
  const key = `${context.routePath}|${e?.message?.slice(0, 120)}`;
  const now = Date.now();
  if ((sent.get(key) ?? 0) > now - 30 * 60_000) return;
  if (now - hourStart > 3600_000) { hourStart = now; hourCount = 0; }
  if (++hourCount > 20) return;
  sent.set(key, now);
  try {
    const lines = [
      `Page: ${request.method} ${request.path}`,
      `Route: ${context.routePath} (${context.routeType})`,
      `Error: ${e?.message ?? String(err)}`,
      e?.digest ? `Code: ${e.digest}` : "",
      `When: ${new Date().toISOString()}`,
      "",
      (e?.stack ?? "").split("\n").slice(0, 12).join("\n"),
      "",
      "Full details: Vercel → your project → Logs. Search for the code above.",
    ].filter((l) => l !== undefined);
    const text = lines.join("\n");
    const esc = (s: string) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]!);
    // Straight to Resend's API (same as src/lib/email.ts), kept here so this file has no app imports.
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM || "TrailsTV <hello@trailstv.com>",
        to: [process.env.ALERT_EMAIL || "trailstv@gmail.com"],
        subject: `TrailsTV error: ${context.routePath}`.slice(0, 120),
        text,
        html: `<pre style="font:13px/1.45 ui-monospace,Menlo,monospace;white-space:pre-wrap">${esc(text)}</pre>`,
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) console.error("[alerts] Resend answered", res.status);
  } catch (mailErr) {
    console.error("[alerts] could not send error email", mailErr);
  }
}
