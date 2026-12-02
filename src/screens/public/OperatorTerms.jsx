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
export default function OperatorTerms({ withSEO = true }) {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col justify-between">
      {withSEO && (
        <SEOHead
          title="Tour Operator & Host Terms | MyGroupTrip"
          description="Terms for tour operators, travel agencies and trip organisers on MyGroupTrip: verification, listings, safety, cancellations, payments and responsibilities."
          canonical="https://www.mygrouptrip.in/operator-terms"
          schema={{
            "@context": "https://schema.org",
            "@graph": [
              {
                "@type": "WebPage",
                "@id": "https://www.mygrouptrip.in/operator-terms#webpage",
                url: "https://www.mygrouptrip.in/operator-terms",
                name: "Tour Operator & Host Terms | MyGroupTrip",
                description: "Terms for tour operators, travel agencies and trip organisers on MyGroupTrip: verification, listings, safety, cancellations, payments and responsibilities.",
                isPartOf: { "@id": "https://www.mygrouptrip.in/#website" }
              },
              {
                "@type": "BreadcrumbList",
                "@id": "https://www.mygrouptrip.in/operator-terms#breadcrumb",
                itemListElement: [
                  { "@type": "ListItem", position: 1, name: "Home", item: "https://www.mygrouptrip.in/" },
                  { "@type": "ListItem", position: 2, name: "Tour Operator & Travel Host Agreement", item: "https://www.mygrouptrip.in/operator-terms" }
                ]
              }
            ]
          }}
        />
      )}

      <main className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-8 w-full">
        <div className="space-y-2 rounded-[28px] border border-slate-200 bg-gradient-to-br from-[#FFF3EC] via-white to-[#F3F6FB] p-6 sm:p-8">
          <span className="text-sm font-extrabold text-[#E8481C]">For Tour Operators &amp; Travel Partners</span>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-[-0.03em] text-slate-900">
            Tour Operator Agreement
          </h1>
          <p className="text-xs text-muted-foreground">Last updated: {LEGAL_LAST_UPDATED}</p>
          <p className="text-xs text-muted-foreground">
            MyGroupTrip is operated by <strong>{COMPANY.legalName}</strong>.
          </p>
        </div>

        <div className="space-y-8 text-[15px] leading-relaxed text-slate-700">
          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-extrabold tracking-[-0.01em] text-slate-900">1. About This Agreement</h2>
            <p>
              This Tour Operator Agreement (&ldquo;Agreement&rdquo;) sets out the terms on which travel agencies, tour operators, trip organisers and other travel service providers (&ldquo;Operator&rdquo;, &ldquo;you&rdquo;) list and sell trips on MyGroupTrip (&ldquo;MyGroupTrip&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;), operated by Mahendra Nevora Technologies Private Limited.
            </p>
            <p>
              MyGroupTrip is an online marketplace that connects travellers with Operators. When a traveller books a trip, the contract for the travel services is between the traveller and the Operator. MyGroupTrip provides the platform, collects payments on the Operator&apos;s behalf through its payment partners, and supports communication and dispute resolution, but does not itself provide the travel services.
            </p>
            <p>
              By accepting this Agreement electronically in your partner dashboard, creating an Operator account, submitting verification details, publishing a listing or accepting a booking, you confirm that you have authority to bind your business and agree to this Agreement. Electronic acceptance is a valid and binding agreement under the Information Technology Act, 2000, and we keep a record of when and from where it was given. This Agreement is read together with our <a href="/terms-and-conditions" className="text-primary font-medium hover:underline">Terms &amp; Conditions</a>, <a href="/privacy-policy" className="text-primary font-medium hover:underline">Privacy Policy</a>, <a href="/cancellation-and-refund-policy" className="text-primary font-medium hover:underline">Cancellation &amp; Refund Policy</a> and <a href="/community-guidelines" className="text-primary font-medium hover:underline">Community Guidelines</a>.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-foreground">2. Eligibility &amp; Verification</h2>
            <p>Before you can publish trips, you must complete our verification process. We may ask for:</p>
            <ul className="list-disc pl-5 space-y-1">
              <li>Your legal business name, brand name, business registration type and registration documents, where applicable.</li>
              <li>Permanent Account Number (PAN) and, where legally required, a valid GST registration.</li>
              <li>Identity verification of the owner, partner, director or authorised signatory.</li>
              <li>A bank account held in the name of the business or its proprietor, for payouts.</li>
              <li>Licences, permits and registrations required for the services you offer.</li>
            </ul>
            <p>
              You confirm that all information you provide is true, complete and current, and you will update it promptly if anything changes. We may re-verify your details at any time, and we may refuse, delay or withdraw approval if information is incomplete, inconsistent or cannot be verified. Approval does not mean that MyGroupTrip endorses or guarantees your services.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-foreground">3. Listings &amp; Content</h2>
            <ul className="list-disc pl-5 space-y-2">
              <li><strong>Accuracy:</strong> Itineraries, dates, durations, meeting points, transport, accommodation, meals, activity levels, inclusions and exclusions must be accurate and kept up to date. Describe what the traveller will actually receive.</li>
              <li><strong>No misleading claims:</strong> Do not use false or exaggerated statements, fake urgency, or ratings, reviews, badges or certifications that you have not earned.</li>
              <li><strong>Important information:</strong> Clearly state age limits, fitness or health requirements, documents travellers must carry, and any risks associated with an activity.</li>
              <li><strong>Images and text:</strong> You must own or have permission to use all photos, videos and text you upload, and they must represent the actual trip.</li>
              <li><strong>Licence to us:</strong> You allow MyGroupTrip to display, adapt (for example, resize or translate) and promote your listings and brand on the platform and in marketing for MyGroupTrip, for as long as the listing is live and for a reasonable period after.</li>
            </ul>
            <p>We may edit listings for format or clarity, and we may hide or remove listings that breach this Agreement or applicable law.</p>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-foreground">4. Pricing, Availability &amp; Bookings</h2>
            <ul className="list-disc pl-5 space-y-2">
              <li><strong>You set your price:</strong> You decide the price of each trip. The price shown to travellers must include everything listed as included, together with applicable taxes, unless the listing clearly shows otherwise.</li>
              <li><strong>No extra charges:</strong> You may not ask travellers for any mandatory payment that was not disclosed in the listing before booking.</li>
              <li><strong>Availability:</strong> Keep seat counts and dates accurate. Do not overbook or accept bookings you cannot fulfil.</li>
              <li><strong>Honour confirmed bookings:</strong> Once a booking is confirmed, you must provide the trip as described, at the price paid.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-foreground">5. Safety, Licences &amp; Legal Compliance</h2>
            <p>You are responsible for planning and running your trips safely and lawfully. In particular, you must:</p>
            <ul className="list-disc pl-5 space-y-1">
              <li>Hold and maintain all licences, permits, registrations and approvals required for your business and each trip.</li>
              <li>Use vehicles that are roadworthy, properly permitted and insured for commercial passenger transport, driven by appropriately licensed drivers.</li>
              <li>Use trained guides and staff, and follow applicable safety standards for adventure and outdoor activities, including equipment checks and weather assessments.</li>
              <li>Keep an emergency plan for each trip, including local emergency contacts and access to first aid.</li>
              <li>Report any serious incident, injury or safety concern involving a traveller to MyGroupTrip as soon as possible, and in any case within 24 hours.</li>
              <li>Comply with all applicable laws, including consumer protection, tax, transport, tourism and data protection laws.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-foreground">6. Traveller Cancellations &amp; Refunds</h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>If you set your own cancellation policy for a trip, it must be fair, clearly explained and shown on the trip page before travellers book. If you do not set one, the MyGroupTrip Standard Cancellation Policy applies.</li>
              <li>The policy that applied at the time of booking governs that booking. You may not change it for confirmed bookings to the traveller&apos;s disadvantage.</li>
              <li>Refunds are processed through MyGroupTrip according to the applicable policy and our <a href="/cancellation-and-refund-policy" className="text-primary font-medium hover:underline">Cancellation &amp; Refund Policy</a>.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-foreground">7. Operator Cancellations &amp; Changes</h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>Travellers&apos; rights when you cancel a departure, make a significant change, or cannot run a trip because of events beyond control are set out in our <a href="/cancellation-and-refund-policy" className="text-primary font-medium hover:underline">Cancellation &amp; Refund Policy</a>. You must honour them, and you may not keep any part of the payment for a departure you cancel.</li>
              <li><strong>Notice:</strong> Tell MyGroupTrip and all booked travellers as early as possible about any cancellation or significant change.</li>
              <li><strong>Proof of costs:</strong> Where the policy allows non-recoverable third-party costs to be deducted, you must show proof of those costs on request.</li>
              <li><strong>Reliability:</strong> Repeated cancellations, no-shows or failure to deliver what was promised may lead to reduced visibility, withheld payouts for affected bookings, or suspension.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-foreground">8. Payments, Service Fee &amp; Payouts</h2>
            <ul className="list-disc pl-5 space-y-2">
              <li><strong>Collection:</strong> Travellers pay through MyGroupTrip and its authorised payment partners. You authorise MyGroupTrip to collect payments on your behalf and to process refunds in line with the applicable cancellation policy.</li>
              <li><strong>Service fee:</strong> MyGroupTrip charges a service fee for the use of the platform. The applicable fee is shown in your partner dashboard or commercial terms. We will give you advance notice of any change, and a change will not apply to bookings already confirmed.</li>
              <li><strong>Payouts:</strong> The amount paid to you is the booking amount less the service fee, refunds, and taxes we are legally required to deduct or collect (such as TDS or TCS). Payouts are made to your verified bank account in stages: part may be released before departure and the balance after the trip is completed and verified, as shown in your dashboard.</li>
              <li><strong>Holds:</strong> We may hold payouts for a booking that is under dispute, chargeback, investigation for fraud or safety concerns, or where the trip was not delivered as described, until the matter is resolved.</li>
              <li><strong>Taxes &amp; invoices:</strong> You are responsible for your own tax registrations, filings and payments, and for issuing GST invoices to travellers for your services where required by law. MyGroupTrip issues its own invoice to you for the service fee.</li>
              <li><strong>Recovery:</strong> If a refund, chargeback or penalty is due for a booking after you have been paid, we may recover it from your future payouts or ask you to repay it.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-foreground">9. Fair Dealing</h2>
            <ul className="list-disc pl-5 space-y-1">
              <li>Do not ask travellers who found you on MyGroupTrip to pay or book outside the platform for a trip listed on MyGroupTrip.</li>
              <li>Do not post reviews of your own trips, pay for reviews, or pressure travellers to change or remove a review.</li>
              <li>Do not discriminate against travellers on the basis of religion, caste, gender, disability, nationality or any other protected characteristic.</li>
              <li>Treat travellers, staff and other partners with respect, and use platform messaging only for trip-related communication.</li>
              <li>Never take payment without intending to deliver the trip, create fake listings or bookings, or impersonate another business. In case of fraud we may suspend your account immediately, hold payouts to refund travellers, and report the matter to the authorities with your verification records.</li>
              <li>Your Operator account is for your business only. Do not share or transfer it, and keep login details secure. You are responsible for all activity on it.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-foreground">10. Complaints &amp; Grievance Handling</h2>
            <p>
              You must respond to traveller questions and complaints promptly and in good faith. In line with the Consumer Protection (E-Commerce) Rules, 2020, you should acknowledge a complaint within 48 hours and work to resolve it within one month. You must cooperate with MyGroupTrip&apos;s dispute resolution process and provide information we reasonably request. Where needed to resolve a complaint, we may share your business contact details with the traveller.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-foreground">11. Traveller Data &amp; Privacy</h2>
            <p>
              You will receive personal information about travellers so that you can run their trip. Use it only for that purpose and for complying with law. Keep it secure, do not sell it or use it for unrelated marketing without the traveller&apos;s consent, and delete it when it is no longer needed. You must comply with applicable data protection law, including the Digital Personal Data Protection Act, 2023, and inform us without delay of any breach affecting traveller data.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-foreground">12. Insurance</h2>
            <p>
              You must maintain insurance appropriate to your services, such as public liability insurance and commercial vehicle insurance, with adequate cover for the activities you offer. On request, you will provide proof of current insurance.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-foreground">13. Responsibility &amp; Indemnity</h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>You are responsible for the travel services you provide, including the acts and omissions of your staff, guides, drivers and subcontractors.</li>
              <li>You agree to indemnify MyGroupTrip, its directors and employees against claims, losses, penalties and reasonable costs arising from your services, your listings, your breach of this Agreement or your breach of law.</li>
              <li>To the extent permitted by law, MyGroupTrip is not liable for indirect or consequential losses, or loss of profit or business, and MyGroupTrip&apos;s total liability to you for any claim is limited to the service fees we received for the booking or bookings concerned.</li>
              <li>Nothing in this Agreement limits any liability that cannot be limited under applicable law.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-foreground">14. Intellectual Property</h2>
            <p>
              The MyGroupTrip name, logo and platform belong to us. You may refer to your MyGroupTrip listing in your own marketing, but you may not otherwise use our brand in a way that suggests a partnership or endorsement beyond this Agreement without our written permission.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-extrabold tracking-[-0.01em] text-slate-900">15. Suspension &amp; Termination</h2>
            <p>
              You may close your Operator account at any time, subject to completing or properly cancelling confirmed bookings. We may suspend or end your access, remove listings or hold payouts if we reasonably believe that you have:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>Provided false information or published fraudulent or misleading listings.</li>
              <li>Put traveller safety at risk or failed to hold required licences, permits or insurance.</li>
              <li>Taken bookings or payments outside the platform in breach of this Agreement.</li>
              <li>Repeatedly failed to deliver trips or to respond to complaints.</li>
              <li>Otherwise seriously or repeatedly breached this Agreement or applicable law.</li>
            </ul>
            <p>
              Where reasonable, we will tell you why and give you an opportunity to respond. Obligations relating to confirmed bookings, refunds, payments, indemnity and data protection continue after termination.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-foreground">16. Changes to This Agreement</h2>
            <p>
              We may update this Agreement to reflect changes in law, our services or our business. We will notify you of material changes in advance through your partner dashboard or by email. Continuing to use the platform after the changes take effect means you accept them. If you do not agree, you may close your account.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-foreground">17. Governing Law &amp; Disputes</h2>
            <p>
              This Agreement is governed by the laws of India. We will first try to resolve any dispute through good-faith discussion within 30 days. If it cannot be resolved, the courts at {COMPANY.courtsCity} have exclusive jurisdiction.
            </p>
          </section>

          <section className="space-y-3 pt-6 border-t border-border">
            <h2 className="text-base sm:text-lg font-extrabold tracking-[-0.01em] text-slate-900">18. Contact</h2>
            <p>For questions about onboarding, listings, payouts or this Agreement, contact our partner support team:</p>
            <LegalContactCard title="Partner Support & Grievance Officer" />
          </section>
        </div>
      </main>
    </div>
  );
}
