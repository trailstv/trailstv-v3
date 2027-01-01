"use client";
import { useEffect } from "react";
import Link from "next/link";

/** Shown when a page fails while loading. The header and footer stay; this replaces the page body. */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <div className="container" style={{ maxWidth: 640, padding: "4rem 1rem", textAlign: "center" }}>
      <p className="muted small" style={{ letterSpacing: ".08em", textTransform: "uppercase", fontWeight: 700 }}>Something went wrong</p>
      <h1>This Page Didn&rsquo;t Load</h1>
      <p className="muted">It&rsquo;s usually a slow data source and clears up quickly. We&rsquo;ve been told about it.</p>
      <p style={{ display: "flex", gap: ".75rem", justifyContent: "center", flexWrap: "wrap" }}>
        <button type="button" onClick={reset}>Try again</button>
        <Link href="/" className="btn-outline">Go home</Link>
      </p>
      {error.digest && <p className="small muted">Error code: {error.digest}</p>}
    </div>
  );
}
