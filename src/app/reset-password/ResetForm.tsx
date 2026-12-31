"use client";
import { useState } from "react";
import Link from "next/link";
import { authClient } from "@/lib/auth-client";

export function ResetForm({ token }: { token: string }) {
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const newPassword = String(f.get("password"));
    if (newPassword !== String(f.get("confirm"))) return setError("The two passwords don't match.");
    setBusy(true);
    setError(null);
    const res = await authClient.resetPassword({ newPassword, token });
    setBusy(false);
    if (res.error) return setError(res.error.status === 400 ? "This reset link has expired or was already used. Request a new one." : res.error.message ?? "Something went wrong");
    setDone(true);
  }

  if (done) {
    return (
      <div className="card" style={{ marginTop: "1rem" }} role="status">
        <b>Your password is changed.</b>
        <p className="small muted">You&rsquo;ve been signed out everywhere else. Sign in with your new password.</p>
        <Link href="/login" className="btn">Sign in</Link>
      </div>
    );
  }
  return (
    <div className="card" style={{ marginTop: "1rem" }}>
      <form className="report" onSubmit={submit}>
        <input name="password" type="password" placeholder="New password (8+ characters)" required minLength={8} autoComplete="new-password" aria-label="New password" />
        <input name="confirm" type="password" placeholder="Type it again" required minLength={8} autoComplete="new-password" aria-label="Confirm new password" />
        <button disabled={busy}>{busy ? "Saving…" : "Save new password"}</button>
        {error && <p className="small" style={{ color: "var(--danger)" }} role="alert">{error} {error.includes("expired") && <Link href="/forgot-password">Send a new link</Link>}</p>}
      </form>
    </div>
  );
}
