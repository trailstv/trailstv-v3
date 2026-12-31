import "server-only";

/**
 * Sends email through Resend (resend.com) with its REST API, no extra package needed.
 * Needs RESEND_API_KEY. EMAIL_FROM sets the sender (default "TrailsTV <hello@trailstv.com>");
 * its domain must be verified in Resend.
 */
export const emailEnabled = () => Boolean(process.env.RESEND_API_KEY);

const FROM = () => process.env.EMAIL_FROM || "TrailsTV <hello@trailstv.com>";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export async function sendEmail({ to, subject, html, text }: { to: string; subject: string; html: string; text: string }) {
  if (!emailEnabled()) throw new Error("RESEND_API_KEY is not set");
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: FROM(), to: [to], subject, html, text }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`Resend answered HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`);
}

/** A plain, branded email with one button. */
function layout({ heading, intro, button, url, footer }: { heading: string; intro: string; button: string; url: string; footer: string }) {
  const u = esc(url);
  const html = `<!doctype html><html><body style="margin:0;background:#f2f5f8;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#17222d">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:14px;border:1px solid #dce3ea">
<tr><td style="background:#1e3a52;border-radius:14px 14px 0 0;padding:18px 24px;font-family:Georgia,serif;font-size:24px;font-weight:700;color:#ffffff">Trails<span style="color:#c27a3a">TV</span></td></tr>
<tr><td style="padding:24px">
<h1 style="margin:0 0 12px;font-family:Georgia,serif;font-size:22px">${esc(heading)}</h1>
<p style="margin:0 0 20px;font-size:16px;line-height:1.5">${esc(intro)}</p>
<p style="margin:0 0 20px"><a href="${u}" style="display:inline-block;background:#1e3a52;color:#ffffff;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:10px">${esc(button)}</a></p>
<p style="margin:0 0 8px;font-size:13px;color:#5a6877">Or paste this link into your browser:<br><a href="${u}" style="color:#3a6a8c;word-break:break-all">${u}</a></p>
<p style="margin:16px 0 0;font-size:13px;color:#5a6877">${esc(footer)}</p>
</td></tr></table></td></tr></table></body></html>`;
  const text = `${heading}\n\n${intro}\n\n${button}: ${url}\n\n${footer}`;
  return { html, text };
}

export function resetPasswordEmail(name: string, url: string) {
  return {
    subject: "Reset your TrailsTV password",
    ...layout({
      heading: "Reset your password",
      intro: `Hi ${name || "there"}, someone asked to reset the password for your TrailsTV account. The link works for one hour.`,
      button: "Choose a new password",
      url,
      footer: "Didn't ask for this? Ignore this email and your password stays the same.",
    }),
  };
}

export function verifyEmail(name: string, url: string) {
  return {
    subject: "Confirm your email for TrailsTV",
    ...layout({
      heading: "Confirm your email",
      intro: `Hi ${name || "there"}, welcome to TrailsTV. Confirm this is your email address so you can post trip reports and recover your account.`,
      button: "Confirm my email",
      url,
      footer: "Didn't create a TrailsTV account? You can ignore this email.",
    }),
  };
}
