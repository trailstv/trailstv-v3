"use client";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";

export function ForgotForm() {
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const email = String(new FormData(e.currentTarget).get("email"));
    const res = await authClient.requestPasswordReset({ email, redirectTo: "/reset-password" });
    setBusy(false);
    if (res.error?.status === 429) return setError("Too many requests. Please wait a while and try again.");
    // Same message whether or not the account exists, so the form can't be used to look up emails.
    setSent(true);
  }

  if (sent) {
    return (
      <div className="card" style={{ marginTop: "1rem" }} role="status">
        <b>Check your email.</b>
        <p className="small muted" style={{ marginBottom: 0 }}>If there&rsquo;s a TrailsTV account for that address, a reset link is on its way. It works for one hour. Check your spam folder if it doesn&rsquo;t arrive in a few minutes.</p>
      </div>
    );
  }
  return (
    <div className="card" style={{ marginTop: "1rem" }}>
      <form className="report" onSubmit={submit}>
        <label className="small muted" htmlFor="forgot-email">Your account email</label>
        <input id="forgot-email" name="email" type="email" required autoComplete="email" placeholder="you@example.com" />
        <button disabled={busy}>{busy ? "Sending…" : "Email me a reset link"}</button>
        {error && <p className="small" style={{ color: "var(--danger)" }} role="alert">{error}</p>}
      </form>
      <p className="small muted" style={{ marginBottom: 0 }}>Signed up with Google? Use &ldquo;Continue with Google&rdquo; on the sign-in page instead.</p>
    </div>
  );
}
