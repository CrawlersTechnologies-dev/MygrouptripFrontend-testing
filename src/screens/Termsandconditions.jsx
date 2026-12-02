import React from "react";
import SEOHead from "@/components/SEOHead";
import LegalContactCard from "@/components/legal/LegalContactCard";
import { COMPANY, LEGAL_LAST_UPDATED } from "@/lib/legal/companyInfo";

/**
 * `withSEO` is passed as `false` by the App Router route that now owns this
 * page's head. `SEOHead` writes through react-helmet-async *after* hydration,
 * which would overwrite the tags `generateMetadata` already emitted in the
 * server HTML — so the server route has to switch it off. The default keeps the
 * original behaviour for any remaining SPA caller.
 */
export default function Termsandconditions({ withSEO = true }) {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col justify-between">
      {withSEO && (
        <SEOHead
          title="Terms & Conditions | MyGroupTrip"
          description="Review the official master terms and user agreements governing the use of the MyGroupTrip platform, marketplace, and community trips."
          canonical="https://www.mygrouptrip.in/terms-and-conditions"
          schema={{
            "@context": "https://schema.org",
            "@graph": [
              {
                "@type": "WebPage",
                "@id": "https://www.mygrouptrip.in/terms-and-conditions#webpage",
                url: "https://www.mygrouptrip.in/terms-and-conditions",
                name: "Terms & Conditions | MyGroupTrip",
                description: "Review the official master terms and user agreements governing the use of the MyGroupTrip platform, marketplace, and community trips.",
                isPartOf: { "@id": "https://www.mygrouptrip.in/#website" }
              },
              {
                "@type": "BreadcrumbList",
                "@id": "https://www.mygrouptrip.in/terms-and-conditions#breadcrumb",
                itemListElement: [
                  { "@type": "ListItem", position: 1, name: "Home", item: "https://www.mygrouptrip.in/" },
                  { "@type": "ListItem", position: 2, name: "Terms & Conditions", item: "https://www.mygrouptrip.in/terms-and-conditions" }
                ]
              }
            ]
          }}
        />
      )}

      <main className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-8 w-full">
        <div className="space-y-2 rounded-[28px] border border-slate-200 bg-gradient-to-br from-[#FFF3EC] via-white to-[#F3F6FB] p-6 sm:p-8">
          <span className="text-sm font-extrabold text-[#E8481C]">User Agreement</span>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-[-0.03em] text-slate-900">
            Terms &amp; Conditions
          </h1>
          <p className="text-xs text-muted-foreground">Last updated: {LEGAL_LAST_UPDATED}</p>
          <p className="text-xs text-muted-foreground">
            {COMPANY.brand} is operated by <strong>{COMPANY.legalName}</strong> (&ldquo;{COMPANY.brand}&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;).
          </p>
        </div>

        <div className="space-y-8 text-[15px] leading-relaxed text-slate-700">
          <section className="space-y-3">
            <p>
              These Terms &amp; Conditions (&ldquo;Terms&rdquo;) govern your use of the {COMPANY.brand} website, mobile apps and related services (the &ldquo;Platform&rdquo;). By creating an account, booking a trip, joining a Community Trip or otherwise using the Platform, you agree to these Terms and to the policies listed in Section 19. If you do not agree, please do not use the Platform.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-extrabold tracking-[-0.01em] text-slate-900">1. What {COMPANY.brand} Does</h2>
            <p>{COMPANY.brand} is a platform for group travel. It lets you:</p>
            <ul className="list-disc pl-5 space-y-1">
              <li>discover and book group trips run by independent, verified tour operators (&ldquo;Operators&rdquo;);</li>
              <li>create and join Community Trips organised by users for their own groups; and</li>
              <li>use trip tools such as group chat, checklists, polls, an expense splitter, live location, convoy and regroup features, and SOS alerts.</li>
            </ul>
            <p>We may add, change or remove features over time.</p>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-extrabold tracking-[-0.01em] text-slate-900">2. Our Role as a Marketplace</h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>Trips sold on {COMPANY.brand} are run by Operators, whose name is shown on each trip page and booking. The contract for the travel services is between you and the Operator.</li>
              <li>{COMPANY.brand} provides the Platform, verifies Operators before they can sell, collects payment on the Operator&apos;s behalf through licensed payment partners, processes refunds, and helps resolve complaints.</li>
              <li>Operators are responsible for the accuracy of their listings and for delivering the trip as described. {COMPANY.brand} is responsible for its own obligations as a marketplace under applicable law, including the Consumer Protection (E-Commerce) Rules, 2020.</li>
              <li>A &ldquo;Verified&rdquo; badge means the Operator completed our business verification. It is not a guarantee of every service the Operator provides.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-extrabold tracking-[-0.01em] text-slate-900">3. Eligibility</h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>You must be at least 18 years old and able to enter into a binding contract to create an account or make a booking.</li>
              <li>A minor may travel only if a parent or legal guardian books for them, accepts these Terms on their behalf, and complies with any age rules stated on the trip page.</li>
              <li>If you book for other travellers, you confirm that you are authorised to share their details and to accept these Terms on their behalf.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-extrabold tracking-[-0.01em] text-slate-900">4. Your Account</h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>Provide accurate information and keep it up to date.</li>
              <li>Your account is personal. Do not share your login or one-time passwords (OTPs) with anyone. You are responsible for activity on your account.</li>
              <li>Tell us immediately at <a href={`mailto:${COMPANY.supportEmail}`} className="text-primary font-medium hover:underline">{COMPANY.supportEmail}</a> if you think your account has been used without permission.</li>
              <li>You may delete your account at any time from Account Settings. See our <a href="/data-deletion" className="text-primary font-medium hover:underline">Data Deletion</a> page.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-extrabold tracking-[-0.01em] text-slate-900">5. Bookings, Payments &amp; Refunds</h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>Prices, payments and booking confirmation are governed by our <a href="/payment-and-booking-policy" className="text-primary font-medium hover:underline">Payment &amp; Booking Policy</a>.</li>
              <li>Cancellations, changes and refunds are governed by our <a href="/cancellation-and-refund-policy" className="text-primary font-medium hover:underline">Cancellation &amp; Refund Policy</a>.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-extrabold tracking-[-0.01em] text-slate-900">6. Traveller Responsibilities</h2>
            <p>You are responsible for:</p>
            <ul className="list-disc pl-5 space-y-1">
              <li>carrying valid photo ID and any permits, passes or visas the trip requires;</li>
              <li>checking that you are medically and physically fit for the trip, and telling the Operator about any condition that may affect your safety;</li>
              <li>reaching the meeting point on time;</li>
              <li>following the instructions of the Operator, guides and drivers, and local laws and customs; and</li>
              <li>taking suitable travel insurance where you think it necessary.</li>
            </ul>
            <p>Travel, especially adventure activities, carries risks. Please assess whether an activity is suitable for you.</p>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-extrabold tracking-[-0.01em] text-slate-900">7. Community Trips</h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>Community Trips are organised by users for friends, families, clubs and other groups. They are not travel packages sold by {COMPANY.brand} or by an Operator.</li>
              <li>The organiser and participants decide and are responsible for their own arrangements, including transport, stay, activities and costs.</li>
              <li>The expense splitter only records shared costs. {COMPANY.brand} does not collect or transfer that money, and participants settle it among themselves.</li>
              <li>Community Trips must follow our <a href="/community-guidelines" className="text-primary font-medium hover:underline">Community Guidelines</a>.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-extrabold tracking-[-0.01em] text-slate-900">8. Location, Convoy &amp; SOS Features</h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>Location features work only with your permission and depend on your device, GPS, battery and network. They may be inaccurate or unavailable.</li>
              <li>Do not rely on them alone for navigation or safety.</li>
              <li className="text-foreground"><strong>SOS is not an emergency service.</strong> It alerts your trip members. In an emergency, always call the authorities directly, for example <strong>112</strong> in India.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-extrabold tracking-[-0.01em] text-slate-900">9. Your Content</h2>
            <p>
              You keep ownership of the photos, messages, reviews and other content you post. You give {COMPANY.brand} a non-exclusive, royalty-free licence to host, store, display and share that content as needed to run the Platform for you and your trip members. We will ask for your permission before using your content in our advertising. You must have the right to post anything you upload.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-extrabold tracking-[-0.01em] text-slate-900">10. Reviews</h2>
            <p>
              Reviews must be honest and based on your own trip. Do not post reviews in exchange for payment or benefits, or about trips you did not take. We may remove reviews that break these rules, but we do not remove reviews only because they are negative.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-extrabold tracking-[-0.01em] text-slate-900">11. What You Must Not Do</h2>
            <ul className="list-disc pl-5 space-y-1">
              <li>Break the law, commit fraud, or use someone else&apos;s payment method without permission.</li>
              <li>Impersonate any person or business, or create fake accounts or bookings.</li>
              <li>Harass, threaten, abuse or discriminate against anyone.</li>
              <li>Post content that is obscene, hateful, defamatory, infringes others&apos; rights, or is otherwise unlawful.</li>
              <li>Upload malware, try to access accounts or systems without permission, or interfere with the Platform.</li>
              <li>Scrape, copy or extract Platform data without our written permission.</li>
              <li>Manipulate bookings, prices, availability or reviews.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-extrabold tracking-[-0.01em] text-slate-900">12. Suspension &amp; Termination</h2>
            <p>
              We may restrict, suspend or close an account if we reasonably believe it is involved in fraud, misuse, a safety risk, unlawful activity or a serious or repeated breach of these Terms. Where reasonable, we will tell you why and give you a chance to respond. Confirmed bookings affected by such action will be handled under our Cancellation &amp; Refund Policy.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-extrabold tracking-[-0.01em] text-slate-900">13. Third-Party Services</h2>
            <p>
              The Platform uses third-party services such as payment partners, maps, sign-in, messaging and cloud providers. Their own terms apply to their services. We choose them carefully but are not responsible for failures of services we do not control.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-extrabold tracking-[-0.01em] text-slate-900">14. Intellectual Property</h2>
            <p>
              The {COMPANY.brand} name, logo, software, design and content created by us belong to {COMPANY.legalName}. You may not copy or use them without our written permission, except as needed to use the Platform normally.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-extrabold tracking-[-0.01em] text-slate-900">15. Availability of the Platform</h2>
            <p>
              We work to keep the Platform available and secure, but we cannot guarantee it will always be uninterrupted or error-free, for example during maintenance, network problems or third-party outages.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-extrabold tracking-[-0.01em] text-slate-900">16. Limitation of Liability</h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>The Operator is responsible for delivering the trip and for its staff, vehicles, accommodation and activities.</li>
              <li>To the extent permitted by law, {COMPANY.brand} is not liable for indirect or consequential losses, or for events beyond our reasonable control.</li>
              <li>To the extent permitted by law, our total liability to you for any claim about a booking is limited to the amount you paid for that booking.</li>
              <li>Nothing in these Terms limits any right you have, or any liability we have, that cannot be limited under applicable law, including the Consumer Protection Act, 2019.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-extrabold tracking-[-0.01em] text-slate-900">17. Indemnity</h2>
            <p>
              If you break these Terms or the law, or infringe someone else&apos;s rights, and this causes a claim against {COMPANY.brand}, you agree to cover the reasonable losses and costs we incur as a result, to the extent caused by you.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-extrabold tracking-[-0.01em] text-slate-900">18. Complaints &amp; Grievances</h2>
            <p>
              Contact our support team or Grievance Officer using the details in the Contact section. If a complaint is about an Operator&apos;s service, we will share it with the Operator, work with them to resolve it, and, where needed, give you the Operator&apos;s details so you can pursue your rights.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-extrabold tracking-[-0.01em] text-slate-900">19. Other Policies</h2>
            <p>These policies form part of these Terms:</p>
            <ul className="list-disc pl-5 space-y-1">
              <li><a href="/privacy-policy" className="text-primary font-medium hover:underline">Privacy Policy</a></li>
              <li><a href="/payment-and-booking-policy" className="text-primary font-medium hover:underline">Payment &amp; Booking Policy</a></li>
              <li><a href="/cancellation-and-refund-policy" className="text-primary font-medium hover:underline">Cancellation &amp; Refund Policy</a></li>
              <li><a href="/community-guidelines" className="text-primary font-medium hover:underline">Community Guidelines</a></li>
              <li><a href="/operator-terms" className="text-primary font-medium hover:underline">Tour Operator Agreement</a> (for Operators)</li>
              <li><a href="/data-deletion" className="text-primary font-medium hover:underline">Data Deletion</a></li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-extrabold tracking-[-0.01em] text-slate-900">20. Changes to These Terms</h2>
            <p>
              We may update these Terms. We will show the new &ldquo;Last updated&rdquo; date and, for important changes, notify you in the app or by email before they take effect. Changes do not affect bookings already confirmed. If you continue to use the Platform after the changes take effect, the updated Terms apply.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-extrabold tracking-[-0.01em] text-slate-900">21. Governing Law &amp; Jurisdiction</h2>
            <p>
              These Terms are governed by the laws of India. Subject to your right to approach a consumer commission or other forum available to you under the Consumer Protection Act, 2019, the courts at {COMPANY.courtsCity} have jurisdiction over disputes arising from these Terms.
            </p>
          </section>

          <section className="space-y-3 pt-6 border-t border-border">
            <h2 className="text-base sm:text-lg font-extrabold tracking-[-0.01em] text-slate-900">22. Contact</h2>
            <LegalContactCard />
          </section>
        </div>
      </main>
    </div>
  );
}
