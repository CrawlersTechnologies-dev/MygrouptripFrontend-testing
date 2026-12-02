"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { Check } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { Button } from "@/components/ui/button";
import { formatDisplayDate } from "@/lib/utils";
import BookingSteps from "./BookingSteps";
import { boardingPassValue } from "@/lib/boardingPass";
import bookingConfirmedAnimation from "./bookingConfirmedAnimation";

const Lottie = dynamic(() => import("lottie-react"), { ssr: false, loading: () => <StaticSuccessBadge /> });

function StaticSuccessBadge() {
  return (
    <span className="w-full h-full flex items-center justify-center">
      <span className="w-[58%] h-[58%] rounded-full bg-emerald-500 text-white flex items-center justify-center ring-[10px] ring-emerald-500/15">
        <Check className="w-1/2 h-1/2" strokeWidth={3} />
      </span>
    </span>
  );
}

export default function TripBookingConfirmation({ booking, trip, onViewBookings, onBackToTrip }: {
  booking: any;
  trip: any;
  onViewBookings: () => void;
  onBackToTrip: () => void;
}) {
  const [reducedMotion] = useState(() => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const rawReference = booking.booking_reference || booking.order_reference;
  const rawId = booking.booking_id || booking.order_id;
  const reference = rawReference || (rawId ? (String(rawId).length > 16 ? `#MGT-${String(rawId).slice(-8).toUpperCase()}` : String(rawId)) : null);
  const tickets = Array.isArray(booking.tickets) ? booking.tickets.filter((ticket: any) => ticket.qr_code_hash) : [];
  const qrValue = boardingPassValue(booking);
  const travelerCount = Number(booking.seats || booking.ticket_count || tickets.length || 1);
  const amount = booking.amount_paid ?? booking.total_price_inr;
  const date = booking.travel_date || trip.travel_date || trip.start_date;
  const details = [
    ["Organized by", booking.agency_name || trip.agency_name || trip.host_display_name || "Tour operator"],
    ["Departure date", date ? formatDisplayDate(date) : "See My Bookings"],
    ["Starts from", booking.start_location || trip.start_location || trip.start_city || "See trip details"],
    ["Number of travelers", String(travelerCount)],
  ];

  return (
    <section aria-label="Booking confirmation" className="space-y-mgt-06">
      <BookingSteps currentStep={3} />
      <div className="rounded-mgt-panel border border-border bg-card p-mgt-06 sm:p-mgt-08 space-y-mgt-06">
        <header className="text-center space-y-mgt-03">
          <div className="w-28 h-28 mx-auto -mb-1" aria-hidden="true">
            {reducedMotion ? <StaticSuccessBadge /> : <Lottie animationData={bookingConfirmedAnimation} loop={false} />}
          </div>
          <h1 className="heading-h2">Booking confirmed</h1>
          <p className="body-md text-muted-foreground">Your payment is complete. Your booking details are below.</p>
          <h2 className="heading-h3">{booking.trip_name || trip.title || trip.name}</h2>
          {reference && <p className="body-sm text-muted-foreground break-all">Booking ID: <span className="font-mono text-foreground">{reference}</span></p>}
        </header>

        {qrValue ? (
          <div className="text-center space-y-mgt-03">
            <div className="inline-flex bg-white p-mgt-04 rounded-mgt-card border border-border">
              <QRCodeSVG value={qrValue} size={160} title="Boarding pass" />
            </div>
            <p className="body-sm font-semibold">Boarding QR pass</p>
            {travelerCount > 1 && <p className="body-sm text-muted-foreground">Covers all {travelerCount} travelers in this booking.</p>}
          </div>
        ) : <p className="body-sm text-muted-foreground text-center">Your boarding pass will be available in My Bookings.</p>}

        <dl className="rounded-mgt-card border border-border p-mgt-05 space-y-mgt-04">
          {details.map(([label, value]) => (
            <div key={label} className="flex flex-wrap justify-between gap-mgt-03 body-sm">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="font-semibold text-right break-words">{value}</dd>
            </div>
          ))}
          {amount != null && Number.isFinite(Number(amount)) && (
            <div className="flex justify-between gap-mgt-03 border-t border-border pt-mgt-04 body-md font-semibold">
              <dt>Total amount paid</dt>
              <dd>₹{Number(amount).toLocaleString("en-IN")}</dd>
            </div>
          )}
        </dl>
        <div className="flex flex-col sm:flex-row justify-center gap-mgt-03">
          <Button variant="primary" onClick={onViewBookings}>View My Bookings</Button>
          <Button variant="outline" onClick={onBackToTrip}>Back to trip</Button>
        </div>
      </div>
    </section>
  );
}
