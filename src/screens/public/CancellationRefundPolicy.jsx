import React from "react";
import SEOHead from "@/components/SEOHead";
import LegalContactCard from "@/components/legal/LegalContactCard";
import { COMPANY, LEGAL_LAST_UPDATED } from "@/lib/legal/companyInfo";

/**
 * Cancellation & Refund Policy
 * Marketplace architecture: Operator-specific cancellation terms with platform payment workflow.
 *
 * `withSEO` is passed as `false` by the App Router route (/cancellation-and-refund-policy)
 * that owns this page's head via layout.tsx.
 */
export default function CancellationRefundPolicy({ withSEO = true }) {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col justify-between selection:bg-primary/20 selection:text-primary">
      {withSEO && (
        <SEOHead
          title="Cancellation & Refund Policy | MyGroupTrip"
          description="Understand how trip cancellations, refunds, rescheduling, and operator policies are handled for bookings made through MyGroupTrip."
          canonical="https://www.mygrouptrip.in/cancellation-and-refund-policy"
          schema={{
            "@context": "https://schema.org",
            "@graph": [
              {
                "@type": "WebPage",
                "@id": "https://www.mygrouptrip.in/cancellation-and-refund-policy#webpage",
                url: "https://www.mygrouptrip.in/cancellation-and-refund-policy",
                name: "Cancellation & Refund Policy | MyGroupTrip",
                description:
                  "Understand how trip cancellations, refunds, rescheduling, and operator policies are handled for bookings made through MyGroupTrip.",
                isPartOf: { "@id": "https://www.mygrouptrip.in/#website" },
              },
              {
                "@type": "BreadcrumbList",
                "@id": "https://www.mygrouptrip.in/cancellation-and-refund-policy#breadcrumb",
                itemListElement: [
                  {
                    "@type": "ListItem",
                    position: 1,
                    name: "Home",
                    item: "https://www.mygrouptrip.in/",
                  },
                  {
                    "@type": "ListItem",
                    position: 2,
                    name: "Cancellation & Refund Policy",
                    item: "https://www.mygrouptrip.in/cancellation-and-refund-policy",
                  },
                ],
              },
            ],
          }}
        />
      )}

      <main className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-8 w-full">
        <div className="space-y-2 rounded-[28px] border border-slate-200 bg-gradient-to-br from-[#FFF3EC] via-white to-[#F3F6FB] p-6 sm:p-8">
          <span className="text-sm font-extrabold text-[#E8481C]">Bookings</span>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-[-0.03em] text-slate-900">
            Cancellation &amp; Refund Policy
          </h1>
          <p className="text-xs text-muted-foreground">Last updated: {LEGAL_LAST_UPDATED}</p>
        </div>

        <div className="space-y-8 text-[15px] leading-relaxed text-slate-700">
          <section className="space-y-3">
            <p>
              This policy explains what happens when a trip booked on {COMPANY.brand} is cancelled or changed, by you or by the tour operator, and how refunds are paid. It applies to operator trips booked and paid for through {COMPANY.brand}. It does not cover Community Trip expenses, which participants settle among themselves (see our <a href="/terms-and-conditions" className="text-primary font-medium hover:underline">Terms &amp; Conditions</a>).
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-extrabold tracking-[-0.01em] text-slate-900">1. Which Policy Applies to Your Booking</h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>If the trip page shows its own cancellation policy, that policy applies to your booking.</li>
              <li>If the trip page does not show its own policy, the {COMPANY.brand} Standard Cancellation Policy in Section 2 applies.</li>
              <li>The policy shown when you completed your booking is the one that applies. It will not be changed for your booking later to your disadvantage.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-extrabold tracking-[-0.01em] text-slate-900">2. Standard Cancellation Policy</h2>
            <p>When you cancel a confirmed booking, the refund is a percentage of the total amount you paid, based on how long before the scheduled departure date you cancel:</p>
            <div className="overflow-x-auto rounded-2xl border border-border">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-muted/40 text-foreground">
                  <tr>
                    <th className="px-4 py-3 font-bold">When you cancel</th>
                    <th className="px-4 py-3 font-bold">Refund</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  <tr><td className="px-4 py-3">30 days or more before departure</td><td className="px-4 py-3 font-semibold text-foreground">100%</td></tr>
                  <tr><td className="px-4 py-3">15 to 29 days before departure</td><td className="px-4 py-3 font-semibold text-foreground">75%</td></tr>
                  <tr><td className="px-4 py-3">8 to 14 days before departure</td><td className="px-4 py-3 font-semibold text-foreground">50%</td></tr>
                  <tr><td className="px-4 py-3">4 to 7 days before departure</td><td className="px-4 py-3 font-semibold text-foreground">25%</td></tr>
                  <tr><td className="px-4 py-3">3 days or less before departure, or no-show</td><td className="px-4 py-3 font-semibold text-foreground">No refund</td></tr>
                </tbody>
              </table>
            </div>
            <p>Days are counted from the date we receive your cancellation request to the scheduled departure date.</p>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-extrabold tracking-[-0.01em] text-slate-900">3. How to Cancel</h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>Cancel from <strong>My Bookings</strong> where the option is available, or email <a href={`mailto:${COMPANY.supportEmail}`} className="text-primary font-medium hover:underline">{COMPANY.supportEmail}</a> from your registered email address with your Booking ID.</li>
              <li>Where the app shows the refund amount before you confirm, that is the amount you will receive.</li>
              <li>If you booked several seats and want to cancel only some of them, contact support. Where this is possible, the refund for the cancelled seats follows the same policy.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-extrabold tracking-[-0.01em] text-slate-900">4. If the Operator Cancels</h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>If the operator cancels a departure for any reason, including too few bookings, you will receive a <strong>full refund</strong> of the amount you paid.</li>
              <li>If an alternative date or trip is offered, you can choose it instead of a refund. You are never required to accept it.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-extrabold tracking-[-0.01em] text-slate-900">5. Changes to Your Trip</h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>Operators may make minor changes needed to run the trip, such as small timing changes or an equivalent hotel or vehicle.</li>
              <li>If there is a significant change before departure, such as a different date, a major itinerary change or the removal of a key inclusion, you will be told and may choose to cancel for a <strong>full refund</strong>.</li>
              <li><strong>Date changes requested by you</strong> are possible only if the operator agrees and seats are available. Any price difference will be shown before you confirm the change.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-extrabold tracking-[-0.01em] text-slate-900">6. Events Beyond Anyone&apos;s Control</h2>
            <p>
              If a trip cannot run safely or lawfully because of events beyond reasonable control, such as natural disasters, severe weather, landslides, road closures, epidemics, government orders or civil unrest, the operator will offer a new date or a refund. Where the operator has already paid non-recoverable costs to hotels or transport providers, the refund may be reduced by those costs, which will be explained to you with reasons. A full refund is given when the trip is cancelled before any such costs are incurred.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-extrabold tracking-[-0.01em] text-slate-900">7. No-Shows, Late Arrival &amp; Unused Services</h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>If you do not report at the meeting point at the stated time, or are refused boarding for not carrying required ID or documents, it is treated as a no-show and no refund is due.</li>
              <li>No refund is given for parts of a trip you choose not to use, or if you leave the trip early.</li>
              <li>An operator may remove a traveller whose behaviour puts others at risk or breaks the law. No refund is due in that case.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-extrabold tracking-[-0.01em] text-slate-900">8. Refund Timelines &amp; Method</h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>Approved refunds are initiated within 7 working days to the original payment method (UPI, card or bank account).</li>
              <li>After we initiate a refund, the time for it to reach your account depends on your bank or payment provider, usually 5 to 10 working days.</li>
              <li>For payments that failed, are pending or were charged twice, see our <a href="/payment-and-booking-policy" className="text-primary font-medium hover:underline">Payment &amp; Booking Policy</a>.</li>
              <li>You can see the refund status in My Bookings or by contacting support.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-extrabold tracking-[-0.01em] text-slate-900">9. Disputes</h2>
            <p>
              If you think a cancellation or refund was handled incorrectly, contact us with your Booking ID. We will review it with the operator and our payment partner. Nothing in this policy affects your rights under the Consumer Protection Act, 2019 or other applicable law.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-extrabold tracking-[-0.01em] text-slate-900">10. Changes to This Policy</h2>
            <p>
              We may update this policy from time to time. Changes apply to bookings made after the updated policy is published; your booking follows the policy that applied when you booked.
            </p>
          </section>

          <section className="space-y-3 pt-6 border-t border-border">
            <h2 className="text-base sm:text-lg font-extrabold tracking-[-0.01em] text-slate-900">11. Contact</h2>
            <LegalContactCard />
          </section>
        </div>
      </main>
    </div>
  );
}
