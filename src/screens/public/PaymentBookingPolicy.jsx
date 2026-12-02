import React from "react";
import SEOHead from "@/components/SEOHead";
import LegalContactCard from "@/components/legal/LegalContactCard";
import { COMPANY, LEGAL_LAST_UPDATED } from "@/lib/legal/companyInfo";

/**
 * Payment & Booking Policy
 * Marketplace architecture: booking confirmation, pricing, payment methods,
 * partial/full payments, failed/duplicate payments, booking status, taxes/fees, and payment processing.
 *
 * `withSEO` is passed as `false` by the App Router route (/payment-and-booking-policy)
 * that owns this page's head via layout.tsx.
 */
export default function PaymentBookingPolicy({ withSEO = true }) {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col justify-between selection:bg-primary/20 selection:text-primary">
      {withSEO && (
        <SEOHead
          title="Payment & Booking Policy | MyGroupTrip"
          description="How prices, taxes, payments, booking confirmations and failed or duplicate payments work on MyGroupTrip."
          canonical="https://www.mygrouptrip.in/payment-and-booking-policy"
          schema={{
            "@context": "https://schema.org",
            "@graph": [
              {
                "@type": "WebPage",
                "@id": "https://www.mygrouptrip.in/payment-and-booking-policy#webpage",
                url: "https://www.mygrouptrip.in/payment-and-booking-policy",
                name: "Payment & Booking Policy | MyGroupTrip",
                description:
                  "How prices, taxes, payments, booking confirmations and failed or duplicate payments work on MyGroupTrip.",
                isPartOf: { "@id": "https://www.mygrouptrip.in/#website" },
              },
              {
                "@type": "BreadcrumbList",
                "@id": "https://www.mygrouptrip.in/payment-and-booking-policy#breadcrumb",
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
                    name: "Payment & Booking Policy",
                    item: "https://www.mygrouptrip.in/payment-and-booking-policy",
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
            Payment &amp; Booking Policy
          </h1>
          <p className="text-xs text-muted-foreground">Last updated: {LEGAL_LAST_UPDATED}</p>
        </div>

        <div className="space-y-8 text-[15px] leading-relaxed text-slate-700">
          <section className="space-y-3">
            <p>
              This policy explains how prices, payments and booking confirmations work when you book a trip on {COMPANY.brand}. {COMPANY.brand} collects payment on the tour operator&apos;s behalf through licensed payment partners; our role is explained in our <a href="/terms-and-conditions" className="text-primary font-medium hover:underline">Terms &amp; Conditions</a>.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-extrabold tracking-[-0.01em] text-slate-900">1. Before You Book</h2>
            <p>
              Please read the trip page carefully before paying: itinerary, dates, meeting point and reporting time, inclusions and exclusions, accommodation and transport, fitness or age requirements, documents to carry, and the cancellation policy. By completing payment you confirm that you have read this information and that the trip is suitable for you and anyone you are booking for.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-extrabold tracking-[-0.01em] text-slate-900">2. Prices &amp; Taxes</h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>Trip prices are set by the operator and shown in Indian Rupees (₹).</li>
              <li>The checkout summary shows the full amount payable, including applicable taxes such as GST, before you pay. You will not be charged more than the amount shown at checkout.</li>
              <li>Prices may change before booking, for example with season or demand. Once your booking is confirmed, its price will not change.</li>
              <li>Anything listed as an exclusion on the trip page (for example personal expenses or optional activities) is not part of the price.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-extrabold tracking-[-0.01em] text-slate-900">3. Seat Hold During Checkout</h2>
            <p>
              When you start checkout, your selected seats are held for a limited time, normally 10 minutes, so that no one else can book them while you pay. If payment is not completed in that time, the seats are released and you will need to start again.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-extrabold tracking-[-0.01em] text-slate-900">4. Payment Methods &amp; Security</h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>Payments are processed by RBI-authorised payment partners. You can pay using the methods offered at checkout, such as UPI, debit and credit cards, and net banking.</li>
              <li>{COMPANY.brand} does not store your full card number, CVV, UPI PIN or net banking password. These are entered only on the payment partner&apos;s secure page.</li>
              <li>Full payment is collected when you book, unless the trip page clearly states a different arrangement.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-extrabold tracking-[-0.01em] text-slate-900">5. Booking Confirmation</h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>A booking is confirmed only after our payment partner confirms that payment was successful. Starting checkout or being redirected to pay does not by itself confirm a booking.</li>
              <li>After confirmation you receive a Booking ID and a digital boarding pass, available in <strong>My Bookings</strong>. Please carry it, with valid photo ID, to the meeting point.</li>
              <li>A GST invoice, where applicable, is issued for your booking. If you need one, contact support with your Booking ID.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-extrabold tracking-[-0.01em] text-slate-900">6. Failed, Pending &amp; Duplicate Payments</h2>
            <ul className="list-disc pl-5 space-y-2">
              <li><strong>Pending:</strong> Sometimes the bank takes a while to confirm a payment. If it succeeds, your booking is confirmed automatically, provided seats are still available.</li>
              <li><strong>Debited but not confirmed:</strong> If money was taken but the booking was not confirmed, the amount is refunded in full to the original payment method. Banks usually credit this within 5 to 7 working days.</li>
              <li><strong>Duplicate payment:</strong> If you were charged twice for one booking, the extra amount is refunded in full once confirmed. Write to support with the transaction references if you notice it first.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-extrabold tracking-[-0.01em] text-slate-900">7. Cancellations &amp; Refunds</h2>
            <p>
              Cancellations and refunds are handled under our <a href="/cancellation-and-refund-policy" className="text-primary font-medium hover:underline">Cancellation &amp; Refund Policy</a>.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-extrabold tracking-[-0.01em] text-slate-900">8. Fraud Prevention</h2>
            <p>
              We may cancel a booking and refund the amount paid if we reasonably suspect fraud or unauthorised use of a payment method. Never pay an operator or anyone else outside {COMPANY.brand} checkout for a trip listed on {COMPANY.brand}; such payments are not protected by our policies.
            </p>
          </section>

          <section className="space-y-3 pt-6 border-t border-border">
            <h2 className="text-base sm:text-lg font-extrabold tracking-[-0.01em] text-slate-900">9. Contact</h2>
            <LegalContactCard />
          </section>
        </div>
      </main>
    </div>
  );
}
