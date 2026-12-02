import React from "react";
import SEOHead from "@/components/SEOHead";
import LegalContactCard from "@/components/legal/LegalContactCard";
import { COMPANY, GRIEVANCE_OFFICER, LEGAL_LAST_UPDATED } from "@/lib/legal/companyInfo";

/**
 * `withSEO` is passed as `false` by the App Router route that now owns this
 * page's head. `SEOHead` writes through react-helmet-async *after* hydration,
 * which would overwrite the tags `generateMetadata` already emitted in the
 * server HTML — so the server route has to switch it off. The default keeps the
 * original behaviour for any remaining SPA caller.
 */
export default function Privacypolicy({ withSEO = true }) {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col justify-between">
      {withSEO && (
        <SEOHead
          title="Privacy Policy | MyGroupTrip"
          description="Read the MyGroupTrip privacy policy detailing how personal data, location coordination, trip media, and security are handled."
          canonical="https://www.mygrouptrip.in/privacy-policy"
          schema={{
            "@context": "https://schema.org",
            "@graph": [
              {
                "@type": "WebPage",
                "@id": "https://www.mygrouptrip.in/privacy-policy#webpage",
                url: "https://www.mygrouptrip.in/privacy-policy",
                name: "Privacy Policy | MyGroupTrip",
                description: "Read the MyGroupTrip privacy policy detailing how personal data, location coordination, trip media, and security are handled.",
                isPartOf: { "@id": "https://www.mygrouptrip.in/#website" }
              },
              {
                "@type": "BreadcrumbList",
                "@id": "https://www.mygrouptrip.in/privacy-policy#breadcrumb",
                itemListElement: [
                  { "@type": "ListItem", position: 1, name: "Home", item: "https://www.mygrouptrip.in/" },
                  { "@type": "ListItem", position: 2, name: "Privacy Policy", item: "https://www.mygrouptrip.in/privacy-policy" }
                ]
              }
            ]
          }}
        />
      )}

      <main className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-8 w-full">
        <div className="space-y-2 rounded-[28px] border border-slate-200 bg-gradient-to-br from-[#FFF3EC] via-white to-[#F3F6FB] p-6 sm:p-8">
          <span className="text-sm font-extrabold text-[#E8481C]">Data Protection &amp; Privacy</span>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-[-0.03em] text-slate-900">
            Privacy Policy
          </h1>
          <p className="text-xs text-muted-foreground">Last updated: {LEGAL_LAST_UPDATED}</p>
        </div>

        <div className="space-y-8 text-[15px] leading-relaxed text-slate-700">
          <section className="space-y-3">
            <p>
              This Privacy Policy explains how <strong>{COMPANY.legalName}</strong>, which operates {COMPANY.brand} (&ldquo;we&rdquo;, &ldquo;us&rdquo;), collects, uses, shares and protects your personal data when you use our website, apps and services. We act as the Data Fiduciary under the Digital Personal Data Protection Act, 2023 (&ldquo;DPDP Act&rdquo;) for the personal data described here.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-extrabold tracking-[-0.01em] text-slate-900">1. Data We Collect</h2>
            <p><strong className="text-foreground">You give us:</strong></p>
            <ul className="list-disc pl-5 space-y-1">
              <li><strong>Account:</strong> name, mobile number, email address, profile photo and bio. If you sign in with Google, we receive your name, email and profile photo from Google.</li>
              <li><strong>Bookings:</strong> number of seats, details of the people you book for where asked at checkout, an emergency contact if you provide one, and any information you choose to share with the Operator (for example dietary or medical needs).</li>
              <li><strong>Community Trips:</strong> trip details, members, messages, voice notes, photos, posts, comments, polls, checklists and expenses you record.</li>
              <li><strong>Support:</strong> messages you send us and details of complaints.</li>
              <li><strong>Operators:</strong> business and brand name, contact details, address, PAN, GST number, identity documents of the authorised person, registration documents, bank account details for payouts, and photos of the business premises.</li>
            </ul>
            <p><strong className="text-foreground">Collected when you use the Platform:</strong></p>
            <ul className="list-disc pl-5 space-y-1">
              <li><strong>Location:</strong> your device location, only when you allow it, for live group location, convoy, regroup and SOS features.</li>
              <li><strong>Payments:</strong> booking and transaction references, amount, payment status, payment method type and refund status. We do not receive or store your full card number, CVV, UPI PIN or net banking password.</li>
              <li><strong>Device &amp; usage:</strong> IP address, device and browser type, app version, pages and features used, and error logs.</li>
              <li><strong>Cookies:</strong> to keep you signed in, remember preferences, keep the Platform secure and understand usage.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-extrabold tracking-[-0.01em] text-slate-900">2. Why We Use Your Data</h2>
            <ul className="list-disc pl-5 space-y-1">
              <li>To create your account and sign you in, including sending one-time passwords (OTPs).</li>
              <li>To process bookings, payments and refunds, and send booking confirmations and trip updates.</li>
              <li>To share the necessary booking details with the Operator running your trip.</li>
              <li>To provide Community Trip features such as group chat, expenses, location sharing and SOS alerts.</li>
              <li>To verify Operators and pay them.</li>
              <li>To answer support requests and resolve complaints and disputes.</li>
              <li>To detect and prevent fraud, abuse and security incidents.</li>
              <li>To fix errors and improve the Platform.</li>
              <li>To send offers and updates, only if you have agreed. You can opt out at any time.</li>
              <li>To comply with law, including tax, accounting and law-enforcement requests.</li>
            </ul>
            <p>
              We process your data with your consent, or where the DPDP Act allows it without consent, such as for a purpose you voluntarily gave the data for, or to comply with law. You can withdraw consent at any time (see Section 7); this does not affect processing done before withdrawal, and some features may stop working.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-extrabold tracking-[-0.01em] text-slate-900">3. Who We Share Data With</h2>
            <p>We do not sell your personal data. We share it only as follows:</p>
            <ul className="list-disc pl-5 space-y-2">
              <li><strong>Operators:</strong> the traveller details needed to run the trip you booked. Operators must use them only for your trip.</li>
              <li><strong>Trip members:</strong> in a trip you join, other members can see your profile, messages, posts, expenses you are part of, and your location while you share it.</li>
              <li><strong>Service providers</strong> who work for us under contract: payment partners, cloud hosting and storage, SMS and email delivery, maps, sign-in, and error monitoring. They may use the data only to provide their service to us.</li>
              <li><strong>Authorities:</strong> when required by law, court order or a lawful government request, or to protect someone&apos;s safety.</li>
              <li><strong>Business transfer:</strong> if our business is merged or acquired, your data may pass to the new owner, who must protect it as described here.</li>
            </ul>
            <p>Some service providers may store or process data outside India, as permitted under the DPDP Act.</p>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-extrabold tracking-[-0.01em] text-slate-900">4. Location Data</h2>
            <p>
              We access your location only after you grant permission on your device, and only for location features you use. Your location is shown to members of the trip you are sharing with. You can turn location access off at any time in your device settings; group location features will then not work.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-extrabold tracking-[-0.01em] text-slate-900">5. How Long We Keep Data</h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>We keep personal data while your account is active and as long as needed for the purposes above.</li>
              <li>When you delete your account, it is deactivated straight away and permanently deleted or anonymised after 30 days. You can restore your account within those 30 days by signing in and choosing to restore it.</li>
              <li>We keep some records for longer where the law requires it or to handle disputes, for example booking, payment and tax records, and Operator verification and payout records.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-extrabold tracking-[-0.01em] text-slate-900">6. How We Protect Data</h2>
            <p>
              We use reasonable security safeguards, including encrypted connections (HTTPS), access controls, private storage with time-limited access for identity and business documents, and monitoring. No system is completely secure. If a personal data breach occurs, we will inform affected users and the Data Protection Board of India as required by law.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-extrabold tracking-[-0.01em] text-slate-900">7. Your Rights</h2>
            <p>Under the DPDP Act you can:</p>
            <ul className="list-disc pl-5 space-y-1">
              <li>get a summary of the personal data we hold about you and who we have shared it with;</li>
              <li>correct, complete or update your data;</li>
              <li>ask us to delete your data (see <a href="/data-deletion" className="text-primary font-medium hover:underline">Data Deletion</a>);</li>
              <li>withdraw consent you have given;</li>
              <li>nominate someone to exercise your rights if you die or become unable to; and</li>
              <li>raise a grievance with our Grievance Officer, and if you are not satisfied, complain to the Data Protection Board of India.</li>
            </ul>
            <p>
              Many of these can be done from your account settings. Otherwise, write to {GRIEVANCE_OFFICER.email}. We may ask you to verify your identity before acting on a request.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-extrabold tracking-[-0.01em] text-slate-900">8. Children</h2>
            <p>
              Under the DPDP Act, a child is anyone under 18. Children may not create accounts. A child&apos;s data is processed only when a parent or legal guardian books for them and provides consent. We do not track children or show them targeted advertising.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-extrabold tracking-[-0.01em] text-slate-900">9. Operators&apos; Own Use of Data</h2>
            <p>
              Operators receive traveller details to run trips and must handle them lawfully, keep them secure and use them only for that trip. If an Operator misuses your data, please tell us so that we can act.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-extrabold tracking-[-0.01em] text-slate-900">10. Links to Other Services</h2>
            <p>
              The Platform may link to other websites and services. Their own privacy policies apply, and we are not responsible for them.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-extrabold tracking-[-0.01em] text-slate-900">11. Changes to This Policy</h2>
            <p>
              We may update this policy. We will show the new &ldquo;Last updated&rdquo; date and notify you of important changes in the app or by email. If a change needs your consent, we will ask for it.
            </p>
          </section>

          <section className="space-y-3 pt-6 border-t border-border">
            <h2 className="text-base sm:text-lg font-extrabold tracking-[-0.01em] text-slate-900">12. Contact &amp; Grievance Officer</h2>
            <LegalContactCard />
          </section>
        </div>
      </main>
    </div>
  );
}
