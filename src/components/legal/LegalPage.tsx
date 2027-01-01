import Link from "next/link";

export const LEGAL_UPDATED = "December 31, 2026";
export const CONTACT_EMAIL = "trailstv@gmail.com";

/** Shared layout for Terms, Privacy and Refunds: plain text, readable width, links between them. */
export function LegalPage({ title, intro, children }: { title: string; intro: string; children: React.ReactNode }) {
  return (
    <div className="container legal" style={{ maxWidth: 760, paddingTop: "2rem", paddingBottom: "3rem" }}>
      <h1>{title}</h1>
      <p className="muted small">Last updated {LEGAL_UPDATED}</p>
      <p className="lead">{intro}</p>
      {children}
      <hr />
      <p className="small muted">
        Questions? Email <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>. See also our{" "}
        <Link href="/terms">Terms of Service</Link>, <Link href="/privacy">Privacy Policy</Link> and <Link href="/refunds">Refund Policy</Link>.
      </p>
    </div>
  );
}
