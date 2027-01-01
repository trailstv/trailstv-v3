import Link from "next/link";

export const metadata = { title: "Page not found" };

/** Shown for any address that doesn't exist (a wrong link, a removed trail…). */
export default function NotFound() {
  return (
    <div className="container" style={{ maxWidth: 640, padding: "4rem 1rem", textAlign: "center" }}>
      <p className="muted small" style={{ letterSpacing: ".08em", textTransform: "uppercase", fontWeight: 700 }}>404 · Off Trail</p>
      <h1>We Can&rsquo;t Find That Page</h1>
      <p className="muted">The link may be old, or the page may have moved. These will get you back on the map:</p>
      <p className="chips" style={{ justifyContent: "center" }}>
        <Link className="chip" href="/">Home</Link>
        <Link className="chip" href="/parks">All parks</Link>
        <Link className="chip" href="/activities">Activities</Link>
        <Link className="chip" href="/conditions">Conditions</Link>
      </p>
    </div>
  );
}
