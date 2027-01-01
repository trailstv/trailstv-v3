"use client";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";

/** Shown to signed-in members whose email isn't confirmed yet, with a resend button. */
export function VerifyEmailNotice({ email }: { email: string }) {
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  async function resend() {
    setState("sending");
    const res = await authClient.sendVerificationEmail({ email, callbackURL: "/me?verified=1" });
    if (res.error) console.error("[verify] resend failed:", res.error);
    setState(res.error ? "error" : "sent");
  }
  return (
    <div className="notice warn" role="status" style={{ marginTop: "1rem" }}>
      <b>Confirm your email.</b> Confirming {email} lets you post trip reports and reset your password.{" "}
      {state === "sent" ? (
        <span>Link sent to {email}. Check your inbox and spam folder; it works for 24 hours.</span>
      ) : (
        <button type="button" className="linkish" onClick={resend} disabled={state === "sending"}>
          {state === "sending" ? "Sending…" : state === "error" ? "Couldn't send. Try again" : "Email me a confirmation link"}
        </button>
      )}
    </div>
  );
}
