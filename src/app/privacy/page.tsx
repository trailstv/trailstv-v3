import type { Metadata } from "next";
import { CONTACT_EMAIL, LegalPage } from "@/components/legal/LegalPage";

export const metadata: Metadata = { title: "Privacy Policy", description: "What TrailsTV collects, why, and your choices." };

const PROVIDERS: [string, string][] = [
  ["Vercel", "Hosts the website"],
  ["Neon", "Stores account data, saved items, trips and trip reports"],
  ["Stripe", "Takes payments and stores card details (TrailsTV never sees your full card number)"],
  ["Google", "\u201cContinue with Google\u201d sign-in, and Google Analytics for visit statistics"],
  ["Resend", "Sends account emails such as password resets and email confirmations"],
  ["Cloudflare Turnstile", "Checks that sign-ins come from people, not bots"],
  ["YouTube and Vimeo", "Play embedded videos"],
];

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy" intro="This explains what information TrailsTV collects when you use trailstv.com, why we collect it, who helps us handle it, and the choices you have. We don't sell your personal information.">
      <h2>What We Collect</h2>
      <ul>
        <li><b>Account details:</b> your name, email address and password (stored scrambled, never readable), or your Google account name and email if you sign in with Google.</li>
        <li><b>What you save and post:</b> favorites, saved trails, trips you plan, parks you&rsquo;ve visited, and trip reports.</li>
        <li><b>Purchases:</b> what you bought, when, and your Stripe customer record. Stripe handles your card details.</li>
        <li><b>Messages you send us,</b> such as the Work with TrailsTV form.</li>
        <li><b>Usage data:</b> pages visited, the type of device and browser, and approximate location from your IP address, through Google Analytics and our hosting logs.</li>
      </ul>
      <p>We don&rsquo;t collect your precise location.</p>

      <h2>How We Use It</h2>
      <ul>
        <li>To run your account and the features you use.</li>
        <li>To process payments and give you access to what you bought.</li>
        <li>To send account emails: confirmations, password resets, receipts and important changes.</li>
        <li>To keep the site safe and stop spam and abuse.</li>
        <li>To understand which pages are useful and improve the site.</li>
      </ul>

      <h2>What&rsquo;s Public</h2>
      <p>Trip reports are public and show the name on your account, along with the park, trail, date and what you wrote. Everything else in your account is private.</p>

      <h2>Who Helps Us</h2>
      <p>These companies process information for us, only to provide their service:</p>
      <ul>{PROVIDERS.map(([n, w]) => <li key={n}><b>{n}:</b> {w}.</li>)}</ul>
      <p>We may also share information if the law requires it, or to protect people&rsquo;s safety or TrailsTV&rsquo;s rights.</p>

      <h2>Cookies</h2>
      <p>We use a sign-in cookie to keep you signed in, and Google Analytics cookies to count visits. You can block or delete cookies in your browser; you&rsquo;ll need to sign in again, and the site still works.</p>

      <h2>How Long We Keep It</h2>
      <p>We keep account information while your account is open. When you ask us to delete your account, we delete your profile, saved items and trips within 30 days. Trip reports are deleted too unless you ask us to keep them anonymously. Payment records are kept as long as tax law requires, usually 7 years.</p>

      <h2>Your Choices</h2>
      <ul>
        <li>See, correct or delete your information, or get a copy of it: email us and we&rsquo;ll reply within 30 days.</li>
        <li>Delete any trip report you posted by emailing us.</li>
        <li>Opt out of Google Analytics with Google&rsquo;s browser add-on (tools.google.com/dlpage/gaoptout).</li>
      </ul>
      <p>If you live in California, Nevada or another state with privacy laws, you have these rights too. We don&rsquo;t sell or share personal information for advertising, so there is nothing to opt out of.</p>

      <h2>Children</h2>
      <p>TrailsTV accounts are for people 13 and older. We don&rsquo;t knowingly collect information from children under 13; if you think we have, email us and we&rsquo;ll delete it.</p>

      <h2>Security</h2>
      <p>We use encrypted connections, scrambled passwords and limited admin access. No system is perfectly secure, so use a strong password you don&rsquo;t use elsewhere.</p>

      <h2>Changes</h2>
      <p>If we change this policy in a way that matters, we&rsquo;ll update the date above and email members.</p>

      <h2>Contact</h2>
      <p>TrailsTV, Reno, Nevada, USA. Email <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.</p>
    </LegalPage>
  );
}
