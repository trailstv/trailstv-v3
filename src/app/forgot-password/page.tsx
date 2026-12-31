import type { Metadata } from "next";
import Link from "next/link";
import { PageHero } from "@/components/hero/PageHero";
import { allParkHeroes } from "@/lib/hero";
import { emailEnabled } from "@/lib/email";
import { ForgotForm } from "./ForgotForm";

export const metadata: Metadata = { title: "Forgot password", robots: { index: false } };
// Checks RESEND_API_KEY on each visit, not just at build time.
export const dynamic = "force-dynamic";

export default async function ForgotPasswordPage() {
  return (
    <>
      <PageHero random={await allParkHeroes()} eyebrow="TrailsTV" title="Forgot Your Password?" subtitle="We'll email you a link to choose a new one." />
      <div className="container" style={{ maxWidth: 440 }}>
        {emailEnabled() ? <ForgotForm /> : <div className="notice warn">Password reset isn&rsquo;t switched on yet. Email trailstv@gmail.com for help.</div>}
        <p className="small" style={{ marginTop: "1rem" }}><Link href="/login">Back to sign in</Link></p>
      </div>
    </>
  );
}
