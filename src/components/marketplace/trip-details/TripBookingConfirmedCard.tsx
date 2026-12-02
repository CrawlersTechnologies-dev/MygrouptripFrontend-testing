import React from "react";
import { AppLink as Link } from "@/components/AppRouter";
import {
  CheckCircle2,
  Ticket,
  QrCode,
  Calendar,
  MapPin,
  Users,
  CreditCard,
  MessageSquare,
  ExternalLink,
  ShieldCheck,
  PlusCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { displayOrderReference, formatOrderReference } from "@/utils/reference";

interface TripBookingConfirmedCardProps {
  booking: any;
  trip: any;
  onViewPass: () => void;
  onOpenChat: () => void;
  onBookMore?: () => void;
  canBookMore?: boolean;
}

export const TripBookingConfirmedCard: React.FC<TripBookingConfirmedCardProps> = ({
  booking,
  trip,
  onViewPass,
  onOpenChat,
  onBookMore,
  canBookMore = false,
}) => {
  if (!booking) return null;

  const rawRef =
    booking.order_reference ||
    booking.reference_id ||
    booking.booking_reference ||
    booking.order_id ||
    booking.booking_id;
  const formattedRef = formatOrderReference(
    booking.order_reference || booking.reference_id,
    booking.booking_reference
  );
  const orderRef = formattedRef
    ? `#${formattedRef}`
    : rawRef && typeof rawRef === "string" && !rawRef.startsWith("bk_") && !rawRef.startsWith("ord_")
      ? `#${rawRef}`
      : rawRef
        ? `#${rawRef}`
        : null;

  const seats = Number(booking.seats || booking.ticket_count || 1);
  const amountPaid = Number(booking.amount_paid || booking.total_price_inr || booking.amount || 0);
  const departureDate = booking.travel_date || trip?.travel_date || trip?.start_date || "Upcoming Departure";
  const startLocation = booking.start_location || trip?.start_location || "Meeting / Boarding Point";
  const passengerName = booking.passenger_name || booking.user?.name || "Confirmed Traveler";
  const passengerEmail = booking.passenger_email || booking.user?.email || "";
  const passengerPhone = booking.passenger_phone || booking.user?.phone || "";
  const agencyName = booking.agency_name || trip?.host_display_name || trip?.agency_name || "Tour Operator";

  return (
    <div className="relative overflow-hidden rounded-3xl border border-emerald-500/30 bg-gradient-to-br from-emerald-500/[0.07] via-emerald-500/[0.02] to-card dark:from-emerald-950/40 dark:via-emerald-900/10 dark:to-card p-6 sm:p-7 shadow-lg shadow-emerald-500/5 space-y-6">
      {/* Decorative top pill badge */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
          <Badge className="bg-emerald-600/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30 font-bold px-3 py-1 text-xs rounded-full gap-1.5 shadow-xs">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>You're Booked on This Departure!</span>
          </Badge>
          {orderRef && (
            <>
              <span className="text-xs text-muted-foreground hidden sm:inline">•</span>
              <span className="text-xs font-mono font-bold text-foreground/80 hidden sm:inline">
                Booking ID: {orderRef}
              </span>
            </>
          )}
        </div>

        <Badge variant="outline" className="border-border text-xs font-medium px-2.5 py-0.5 rounded-lg text-muted-foreground">
          Confirmed & Verified
        </Badge>
      </div>

      {/* Main summary grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 sm:gap-4">
        {/* Seats */}
        <div className="p-3.5 rounded-2xl bg-card/80 border border-border/80 space-y-1">
          <div className="flex items-center gap-1.5 text-muted-foreground text-[11px] font-medium">
            <Users className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Reserved Seats</span>
          </div>
          <p className="text-base sm:text-lg font-black font-display text-foreground">
            {seats} {seats === 1 ? "Seat" : "Seats"}
          </p>
        </div>

        {/* Amount Paid */}
        <div className="p-3.5 rounded-2xl bg-card/80 border border-border/80 space-y-1">
          <div className="flex items-center gap-1.5 text-muted-foreground text-[11px] font-medium">
            <CreditCard className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Amount Paid</span>
          </div>
          <p className="text-base sm:text-lg font-black font-display text-emerald-600 dark:text-emerald-400">
            ₹{amountPaid.toLocaleString("en-IN")}
          </p>
        </div>

        {/* Departure Date */}
        <div className="p-3.5 rounded-2xl bg-card/80 border border-border/80 space-y-1">
          <div className="flex items-center gap-1.5 text-muted-foreground text-[11px] font-medium">
            <Calendar className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Departure Date</span>
          </div>
          <p className="text-xs sm:text-sm font-bold text-foreground truncate">
            {departureDate}
          </p>
        </div>

        {/* Pickup / Meeting point */}
        <div className="p-3.5 rounded-2xl bg-card/80 border border-border/80 space-y-1">
          <div className="flex items-center gap-1.5 text-muted-foreground text-[11px] font-medium">
            <MapPin className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Start Location</span>
          </div>
          <p className="text-xs sm:text-sm font-bold text-foreground truncate">
            {startLocation}
          </p>
        </div>
      </div>

      {/* Primary Passenger info strip */}
      {(passengerName || passengerEmail || passengerPhone) && (
        <div className="p-3.5 rounded-2xl bg-secondary/40 border border-border/70 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold text-[11px]">
              {passengerName.charAt(0).toUpperCase()}
            </div>
            <div>
              <span className="font-bold text-foreground">{passengerName}</span>
              {passengerPhone && (
                <span className="text-muted-foreground ml-2 text-[11px]">
                  • WhatsApp: {passengerPhone}
                </span>
              )}
            </div>
          </div>
          {passengerEmail && (
            <span className="text-muted-foreground text-[11px] truncate">
              Ticket sent to: <span className="font-medium text-foreground">{passengerEmail}</span>
            </span>
          )}
        </div>
      )}

      {/* Action buttons row */}
      <div className="flex flex-wrap items-center gap-2.5 pt-1">
        <Button
          onClick={onViewPass}
          className="btn btn-primary rounded-2xl px-5 h-11 text-xs font-bold gap-2 shadow-md hover:shadow-primary/20 cursor-pointer bg-emerald-600 hover:bg-emerald-700 text-white"
        >
          <QrCode className="w-4 h-4" />
          <span>View Boarding Pass & QR Ticket</span>
        </Button>

        <Link to="/user/my-bookings">
          <Button
            variant="outline"
            className="rounded-2xl px-4 h-11 text-xs font-bold border-border bg-card hover:bg-muted text-foreground gap-1.5 cursor-pointer shadow-xs"
          >
            <Ticket className="w-4 h-4 text-primary" />
            <span>All My Bookings</span>
          </Button>
        </Link>

        <Button
          type="button"
          variant="outline"
          onClick={onOpenChat}
          className="rounded-2xl px-4 h-11 text-xs font-bold border-border bg-card hover:bg-muted text-foreground gap-1.5 cursor-pointer shadow-xs"
        >
          <MessageSquare className="w-4 h-4 text-primary" />
          <span>Chat with {agencyName}</span>
        </Button>

        {canBookMore && onBookMore && (
          <Button
            type="button"
            variant="ghost"
            onClick={onBookMore}
            className="rounded-2xl px-3.5 h-11 text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 gap-1.5 cursor-pointer ml-auto"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Book More Seats</span>
          </Button>
        )}
      </div>
    </div>
  );
};
