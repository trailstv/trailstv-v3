import type { Metadata } from "next";
import Link from "next/link";
import { CONTACT_EMAIL, LegalPage } from "@/components/legal/LegalPage";

export const metadata: Metadata = { title: "Terms of Service", description: "The rules for using TrailsTV and TrailsTV+." };

export default function TermsPage() {
  return (
    <LegalPage title="Terms of Service" intro="These terms are the agreement between you and TrailsTV for using trailstv.com. By using the site or creating an account, you agree to them.">
      <h2>Who We Are</h2>
      <p>TrailsTV is run by Ted Moore in Reno, Nevada, USA (&ldquo;TrailsTV&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;). TrailsTV is an independent guide and is not part of, or endorsed by, the National Park Service or any government agency.</p>

      <h2>Your Account</h2>
      <ul>
        <li>You must be at least 13 years old to create an account.</li>
        <li>Give an email address you own, keep your password private, and tell us right away if you think someone else is using your account.</li>
        <li>You&rsquo;re responsible for what happens under your account.</li>
      </ul>

      <h2>Trip Safety</h2>
      <p>Outdoor trips carry real risk. Trail details, maps, weather, fire, snow, air quality, permit information and other conditions on TrailsTV come from public sources and our own work, and can be late, incomplete or wrong. Always check with the park itself (nps.gov, ranger stations, posted signs) before and during your trip, carry the right gear, and turn back when conditions call for it. You are responsible for your own safety and decisions.</p>

      <h2>TrailsTV+ and Purchases</h2>
      <ul>
        <li><b>Subscriptions.</b> TrailsTV+ is billed monthly or yearly through Stripe and renews automatically at the end of each period until you cancel.</li>
        <li><b>Free trial.</b> New members may get a free trial. If you don&rsquo;t cancel before it ends, your first payment is charged automatically.</li>
        <li><b>Cancelling.</b> Cancel any time from <Link href="/account">Billing &amp; downloads</Link>. You keep access until the end of the period you&rsquo;ve paid for.</li>
        <li><b>Park packs</b> are one-time purchases for a single park, yours to keep.</li>
        <li><b>Price changes.</b> We&rsquo;ll email you at least 30 days before a price change takes effect on your subscription. You can cancel before it applies.</li>
        <li><b>Refunds</b> are covered by our <Link href="/refunds">Refund Policy</Link>.</li>
        <li>Prices are in US dollars. Taxes may be added where required.</li>
      </ul>

      <h2>Trip Reports and Other Content You Post</h2>
      <ul>
        <li>You keep ownership of what you post. You give TrailsTV a worldwide, royalty-free license to show, store and share it on TrailsTV and in promoting TrailsTV, for as long as it&rsquo;s on the site.</li>
        <li>Trip reports are public and show the name on your account.</li>
        <li>Post only honest, first-hand reports. No spam, advertising, abuse, harassment, hate, private information about other people, or anything illegal or unsafe.</li>
        <li>We may hide or remove content, and suspend accounts, that break these rules.</li>
      </ul>

      <h2>Using the Site Fairly</h2>
      <p>Don&rsquo;t scrape or copy the site in bulk, overload it, get around paid features or security, resell members-only content or downloads, or share your account. Members-only videos and downloads are for your own personal use.</p>

      <h2>Our Content and Others&rsquo;</h2>
      <p>TrailsTV&rsquo;s videos, writing, design and logo belong to TrailsTV. Map data, park information and conditions come from the sources listed on our <Link href="/sources">Sources &amp; credits</Link> page and remain under their own licenses. Links to other sites, such as Recreation.gov, are provided for convenience; we don&rsquo;t control those sites.</p>

      <h2>No Warranty</h2>
      <p>TrailsTV is provided &ldquo;as is&rdquo; and &ldquo;as available&rdquo;. To the fullest extent the law allows, we make no promises that the site will be accurate, complete, uninterrupted or free of errors.</p>

      <h2>Limit on Liability</h2>
      <p>To the fullest extent the law allows, TrailsTV is not liable for any indirect, incidental, special or consequential damages, or for injury, loss or damage arising from outdoor activities or from relying on information on the site. Our total liability for any claim is limited to the amount you paid TrailsTV in the 12 months before the claim, or $50 if you haven&rsquo;t paid anything.</p>

      <h2>Ending Your Account</h2>
      <p>You can stop using TrailsTV at any time and ask us to delete your account. We may suspend or close accounts that break these terms. Sections about content licenses, disclaimers and liability continue after an account ends.</p>

      <h2>Law and Disputes</h2>
      <p>These terms are governed by the laws of the State of Nevada, USA. Any dispute will be handled in the state or federal courts in Washoe County, Nevada, unless the law where you live requires otherwise.</p>

      <h2>Changes</h2>
      <p>We may update these terms. When the changes matter, we&rsquo;ll post them here with a new date and, for members, send an email. Continuing to use TrailsTV after that means you accept the new terms.</p>

      <h2>Contact</h2>
      <p>Email <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.</p>
    </LegalPage>
  );
}
