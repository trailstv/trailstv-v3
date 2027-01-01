import type { Metadata } from "next";
import Link from "next/link";
import { CONTACT_EMAIL, LegalPage } from "@/components/legal/LegalPage";

export const metadata: Metadata = { title: "Refund Policy", description: "Cancelling TrailsTV+ and getting a refund." };

export default function RefundsPage() {
  return (
    <LegalPage title="Refund Policy" intro="You can cancel TrailsTV+ any time, and if something isn't right we'll make it right. Here's how cancelling and refunds work.">
      <h2>Free Trial</h2>
      <p>New members get a 7-day free trial. Cancel before it ends and you won&rsquo;t be charged.</p>

      <h2>Cancelling TrailsTV+</h2>
      <p>Cancel any time from <Link href="/account">Billing &amp; downloads</Link>. You keep TrailsTV+ until the end of the month or year you&rsquo;ve paid for, and you won&rsquo;t be charged again.</p>

      <h2>Subscription Refunds</h2>
      <ul>
        <li>Changed your mind? Email us within <b>7 days of any charge</b>, first payment or renewal, and we&rsquo;ll refund that charge in full.</li>
        <li>After 7 days, we don&rsquo;t refund part of a month or year, but you keep access until the period ends.</li>
        <li>Forgot to cancel a yearly renewal? Email us within 30 days of the renewal and we&rsquo;ll refund it.</li>
      </ul>

      <h2>Park Packs</h2>
      <p>Park packs are one-time purchases. Email us within <b>14 days</b> of buying one for a full refund.</p>

      <h2>Mistakes and Problems</h2>
      <p>Charged twice, charged after cancelling, or a feature you paid for isn&rsquo;t working? We always refund billing mistakes, whenever you notice them.</p>

      <h2>How Refunds Work</h2>
      <ul>
        <li>Email <a href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("Refund request")}`}>{CONTACT_EMAIL}</a> from your account email, and say what the refund is for.</li>
        <li>Refunds go back to the card you paid with, usually within 5 to 10 business days, depending on your bank.</li>
        <li>When a charge is refunded, the access it paid for ends.</li>
      </ul>
    </LegalPage>
  );
}
