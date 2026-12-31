import type { Metadata } from "next";
import Link from "next/link";
import { PageHero } from "@/components/hero/PageHero";
import { allParkHeroes } from "@/lib/hero";
import { ResetForm } from "./ResetForm";

export const metadata: Metadata = { title: "Choose a new password", robots: { index: false } };

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string; error?: string }> }) {
  const { token, error } = await searchParams;
  return (
    <>
      <PageHero random={await allParkHeroes()} eyebrow="TrailsTV" title="Choose a New Password" />
      <div className="container" style={{ maxWidth: 440 }}>
        {token && !error ? (
          <ResetForm token={token} />
        ) : (
          <div className="card" style={{ marginTop: "1rem" }}>
            <b>This reset link has expired or was already used.</b>
            <p className="small muted">Reset links work once, for one hour.</p>
            <Link href="/forgot-password" className="btn">Send a new link</Link>
          </div>
        )}
      </div>
    </>
  );
}
