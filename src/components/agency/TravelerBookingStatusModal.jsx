import { boardingPassValue } from "@/lib/boardingPass";
import { isConfirmedBooking } from "@/lib/paymentConfirmation";
import React, { useState } from "react";
import { AppLink as Link } from "@/components/AppRouter";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  CheckCircle2,
  Calendar,
  MapPin,
  Clock,
  MessageCircle,
  QrCode,
  Download,
  AlertTriangle,
  Users,
  ShieldCheck,
  CreditCard,
  Building2,
  Sparkles,
  Ticket,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import AgencyChatDrawer from "@/components/agency/AgencyChatDrawer";
import { AGENCY_FEATURES } from "@/config/features";
import { isTripStarted } from "@/lib/tripLifecycle";
import ChatLaunchButton from "@/components/chat/ChatLaunchButton";
import { BOOKING_STATUS, PAYMENT_STATUS } from "@/constants";
import { displayOrderReference, formatOrderReference } from "@/utils/reference";

export default function TravelerBookingStatusModal({
  isOpen,
  onClose,
  booking,
  trip,
  onOpenChat,
  onBookMore,
  onCancellationComplete = () => { },
}) {
  if (!booking) return null;

  const agencyName =
    booking.agency_name ||
    trip?.host_display_name ||
    trip?.agency_name ||
    trip?.host_profile?.display_name ||
    "Verified Travel Agency";

  const qrValue = boardingPassValue(booking);
  const isConfirmed = isConfirmedBooking(booking);
  const isCancelled =
    booking.booking_status?.toUpperCase() === BOOKING_STATUS.CANCELLED ||
    booking.payment_status?.toUpperCase() === PAYMENT_STATUS.REFUNDED;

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

  const departureDate = booking.travel_date || trip?.travel_date || trip?.start_date;
  const tripStatus = booking.trip_status || trip?.status;
  const isTripStartedFlag = isTripStarted(departureDate, tripStatus);

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-lg p-6 rounded-3xl bg-card border-border shadow-2xl overflow-y-auto max-h-[90vh]">
          <DialogHeader className="space-y-2 text-center items-center">
            <div className="w-12 h-12 rounded-2xl bg-emerald-600/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto mb-1">
              {isCancelled ? (
                <AlertTriangle className="w-6 h-6 text-destructive" />
              ) : isConfirmed ? (
                <CheckCircle2 className="w-7 h-7 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <Clock className="w-7 h-7 text-amber-600" />
              )}
            </div>

            <div className="flex items-center justify-center gap-2">
              <Badge
                className={
                  isCancelled
                    ? "bg-destructive/15 text-destructive border-destructive/30 text-xs font-bold py-1 px-3 rounded-full"
                    : "bg-emerald-600/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30 text-xs font-bold py-1 px-3 rounded-full"
                }
              >
                {isCancelled ? "Booking Cancelled" : isConfirmed ? "Booking Confirmed" : "Payment confirmation pending"}
              </Badge>
            </div>

            <DialogTitle className="font-display text-xl font-bold text-foreground">
              {booking.trip_name || trip?.name || "Agency Departure"}
            </DialogTitle>
            {orderRef && (
              <DialogDescription className="text-xs text-muted-foreground flex justify-center items-center">
                <span>Booking ID: <span className="font-mono font-bold text-foreground">{orderRef}</span></span>
              </DialogDescription>
            )}
          </DialogHeader>

          <div className="space-y-4 py-2">
            {/* Digital Ticket Pass with QR Code */}
            {isConfirmed && !isCancelled && qrValue && (
              <div className="p-5 rounded-2xl bg-secondary/40 border border-border/80 flex flex-col items-center justify-center space-y-3">
                <div className="p-3 bg-white rounded-2xl shadow-md border border-border">
                  <QRCodeSVG value={qrValue} size={130} />
                </div>
                <div className="text-center space-y-0.5">
                  <p className="text-xs font-bold text-foreground">Boarding QR Pass</p>
                  <p className="text-[10px] text-muted-foreground">Present this to {agencyName} at the meeting point</p>
                </div>
              </div>
            )}

            {/* Departure Details */}
            <div className="p-4 rounded-2xl border border-border bg-card space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-primary" /> Organized By
                </span>
                <span className="font-bold text-foreground flex items-center gap-1">
                  {agencyName} <ShieldCheck className="w-3 h-3 text-emerald-500 inline" />
                </span>
              </div>

              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-primary" /> Departure Date
                </span>
                <span className="font-bold text-foreground">{booking.travel_date || trip?.travel_date || "Upcoming"}</span>
              </div>

              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-primary" /> Start Location
                </span>
                <span className="font-bold text-foreground">{booking.start_location || trip?.start_location || "Boarding point"}</span>
              </div>

              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-primary" /> Seats
                </span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400">
                  {booking.seats || 1} Seat{(booking.seats || 1) > 1 ? "s" : ""}
                </span>
              </div>

              <div className="border-t border-border/60 pt-2 flex items-center justify-between text-xs">
                <span className="font-bold text-foreground">Total Amount Paid</span>
                <span className="font-black font-display text-sm text-foreground">
                  {booking.amount_paid == null ? "Unavailable" : `₹${Number(booking.amount_paid).toLocaleString()}`}
                </span>
              </div>
            </div>

            {/* Book More Seats (if available) */}
            {!isCancelled && !isTripStartedFlag && onBookMore && (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  onClose();
                  onBookMore();
                }}
                className="w-full rounded-xl text-xs h-10 border-border text-emerald-600 dark:text-emerald-400 font-bold hover:bg-emerald-500/10 cursor-pointer"
              >
                + Book More Seats
              </Button>
            )}

            {/* My Bookings Hub Link */}
            <div className="pt-1">
              <Link to="/user/my-bookings" onClick={onClose} className="block w-full">
                <Button
                  type="button"
                  variant="secondary"
                  className="w-full rounded-xl text-xs h-10 font-bold border border-border/80 flex items-center justify-center gap-1.5 cursor-pointer hover:bg-secondary/80"
                >
                  <Ticket className="w-4 h-4 text-primary" /> View in My Bookings & Passes
                </Button>
              </Link>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
