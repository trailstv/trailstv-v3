"use client";

/** Last-resort page when even the site's layout fails. Must include its own <html> and <body>. */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: "-apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif", background: "#f2f5f8", color: "#17222d" }}>
        <div style={{ maxWidth: 560, margin: "0 auto", padding: "5rem 1.25rem", textAlign: "center" }}>
          <div style={{ fontFamily: "Georgia, serif", fontSize: 32, fontWeight: 700 }}>Trails<span style={{ color: "#c27a3a" }}>TV</span></div>
          <h1 style={{ fontFamily: "Georgia, serif" }}>We Hit a Snag</h1>
          <p style={{ color: "#5a6877" }}>The site had a problem loading. Please try again in a moment.</p>
          <button type="button" onClick={reset} style={{ minHeight: 44, padding: "10px 20px", borderRadius: 10, border: 0, background: "#1e3a52", color: "#fff", fontWeight: 700, cursor: "pointer" }}>Try again</button>
          {error.digest && <p style={{ color: "#8c9aab", fontSize: 13 }}>Error code: {error.digest}</p>}
        </div>
      </body>
    </html>
  );
}
