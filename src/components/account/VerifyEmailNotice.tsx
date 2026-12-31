"use client";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";

/** Shown to signed-in members whose email isn't confirmed yet, with a resend button. */
export function VerifyEmailNotice({ email }: { email: string }) {
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  async function resend() {
    setState("sending");
    const res = await authClient.sendVerificationEmail({ email, callbackURL: "/me?verified=1" });
    setState(res.error ? "error" : "sent");
  }
  return (
    <div className="notice warn" role="status" style={{ marginTop: "1rem" }}>
      <b>Confirm your email.</b> We sent a link to {email}. Confirming lets you post trip reports and reset your password.{" "}
      {state === "sent" ? (
        <span>New link sent. Check your inbox and spam folder.</span>
      ) : (
        <button type="button" className="linkish" onClick={resend} disabled={state === "sending"}>
          {state === "sending" ? "Sending…" : state === "error" ? "Couldn't send. Try again" : "Send the link again"}
        </button>
      )}
    </div>
  );
}
