import React, { useEffect } from "react";
import { Zap, MessageSquare, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MarketplaceTrip } from "@/types/marketplace";
import { isTripCompleted } from "@/services/marketplace/trips.service";
import { bookingUnitPrice } from "@/lib/bookingPrice";
import { getSeatsLeft, isOnlineBookingEnabled } from "@/lib/agencyTrip";

interface TripBookingBottomBarProps {
  trip: MarketplaceTrip;
  userBooking?: any;
  bookedSeatCount?: number | null;
  userHoldSeats?: number;
  onBookClick?: () => void;
  onViewBookingClick?: () => void;
  onCompareClick?: () => void;
  onContactClick?: () => void;
}

export const TripBookingBottomBar: React.FC<TripBookingBottomBarProps> = ({
  trip,
  userBooking,
  bookedSeatCount = null,
  userHoldSeats = 0,
  onBookClick,
  onViewBookingClick,
  onCompareClick,
  onContactClick,
}) => {
  // Lets the public mobile bottom navigation step aside while this bar is shown.
  useEffect(() => {
    document.body.dataset.bookingBar = "true";
    return () => {
      delete document.body.dataset.bookingBar;
    };
  }, []);

  const quotedPrice = bookingUnitPrice(trip);
  const price = quotedPrice ?? 0;
  const originalPrice = Number(trip.original_price || (trip as any).mrp || 0);
  const hasDiscount = originalPrice > price && price > 0;
  const discountPercent = hasDiscount ? Math.round(((originalPrice - price) / originalPrice) * 100) : 0;
  // Offer price display toggle (code preserved; currently hidden per business request)
  const SHOW_OFFER_PRICE = false;
  const isCompleted = Boolean(
    trip.is_completed ||
    trip.status === "completed" ||
    trip.booking_close_reason === "DEPARTURE_STARTED" ||
    isTripCompleted(trip)
  );
  const isTemporarilyHeld = trip.availability_status === "TEMPORARILY_HELD" || ((trip.held_seats || 0) > 0 && Number(trip.available_seats) === 0);
  const hasUserHold = Boolean(userHoldSeats && userHoldSeats > 0);
  const seatsLeft = isCompleted ? 0 : getSeatsLeft(trip);
  const bookingsClosed = isCompleted || ["CLOSED", "CANCELLED", "COMPLETED"].includes(String(trip.booking_status).toUpperCase()) || ((trip.joining_open === false || seatsLeft === 0) && !hasUserHold);
  const bookingEnabled = isOnlineBookingEnabled(trip);
  const statusText = hasUserHold
    ? `${userHoldSeats} ${userHoldSeats === 1 ? "seat" : "seats"} on hold for you`
    : bookingsClosed
      ? (isTemporarilyHeld ? "Seats temporarily on hold" : seatsLeft === 0 ? "Sold out • Bookings closed" : "Bookings closed")
      : seatsLeft != null
        ? `${seatsLeft} ${seatsLeft === 1 ? "seat" : "seats"} left`
        : "Bookings open";

  return (
    <div
      className="trip-booking-bottom-bar fixed bottom-0 left-0 right-0 z-50 border-t border-border py-2.5 sm:py-3 px-3 sm:px-8 pb-[max(0.625rem,env(safe-area-inset-bottom))] shadow-2xl"
    >
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-3 sm:gap-6 transition-all duration-300 ease-out">
        {/* Left Side: Price or Confirmed Booking info */}
        {userBooking ? (
          <div className="space-y-0.5 min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-lg sm:text-2xl font-black font-display tracking-tight text-emerald-600 dark:text-emerald-400 shrink-0">
                {quotedPrice === null ? "Price unavailable" : `₹${price.toLocaleString("en-IN")}`}
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground font-semibold truncate">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              <span>
                {bookedSeatCount === null ? "Booking confirmed" : `${bookedSeatCount} ${bookedSeatCount === 1 ? "Seat" : "Seats"} Booked`}
              </span>
              {seatsLeft != null && (
                <>
                  <span className="text-slate-300 dark:text-slate-700 shrink-0">•</span>
                  <div className="flex items-center gap-1 font-bold text-amber-600 dark:text-amber-400 shrink-0">
                    <Zap className="w-3 h-3 fill-amber-500 text-amber-500 shrink-0" />
                    <span>
                      {hasUserHold
                        ? `${userHoldSeats} ${userHoldSeats === 1 ? "seat" : "seats"} on hold for you`
                        : bookingsClosed
                          ? (isTemporarilyHeld ? "Seats temporarily on hold" : seatsLeft === 0 ? "All seats booked" : "Bookings closed")
                          : `${seatsLeft} ${seatsLeft === 1 ? "seat" : "seats"} left`}
                    </span>
                  </div>
                </>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-0.5 min-w-0 flex-1">
            {/* Top row: Final Price + Strikethrough + Discount Badge */}
            <div className="flex items-center gap-1.5 sm:gap-2">
              <span className={`text-xl sm:text-2xl font-black font-display tracking-tight shrink-0 ${isCompleted ? "text-slate-400 dark:text-slate-500 line-through" : "text-foreground"}`}>
                {quotedPrice === null ? "Price unavailable" : `₹${price.toLocaleString("en-IN")}`}
              </span>
              {/* Offer price section (hidden, code preserved) */}
              {SHOW_OFFER_PRICE && !isCompleted && hasDiscount && (
                <div className="flex items-center gap-1 shrink-0">
                  <span className="text-xs text-muted-foreground line-through font-normal">
                    ₹{originalPrice.toLocaleString("en-IN")}
                  </span>
                  {discountPercent > 0 && (
                    <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-1.5 py-0.5 rounded leading-none">
                      {discountPercent}% OFF
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Subtitle row: / traveler + Seats Alert (clean, compact, no ugly truncation) */}
            <div className="flex items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground font-medium">
              <span className="shrink-0">/ traveler</span>
              <span className="text-slate-300 dark:text-slate-700 shrink-0">•</span>
              {isCompleted ? (
                <span className="text-slate-500 dark:text-slate-400 font-semibold truncate">
                  Concluded
                </span>
              ) : (
                <div className="flex items-center gap-1 font-bold text-amber-600 dark:text-amber-400 truncate">
                  <Zap className="w-3 h-3 fill-amber-500 text-amber-500 shrink-0" />
                  <span className="truncate">
                    {hasUserHold
                      ? `${userHoldSeats} ${userHoldSeats === 1 ? "seat" : "seats"} on hold for you`
                      : bookingsClosed
                        ? (isTemporarilyHeld ? "Seats temporarily on hold" : seatsLeft === 0 ? "All seats booked" : "Bookings closed")
                        : seatsLeft != null
                          ? `${seatsLeft} ${seatsLeft === 1 ? "seat" : "seats"} left`
                          : "Bookings open"}
                  </span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {onContactClick && (
            <>
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                onClick={onContactClick}
                className="sm:hidden h-9 w-9 rounded-full shrink-0"
                aria-label="Chat with Agency"
              >
                <MessageSquare aria-hidden="true" className="w-4 h-4" />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={onContactClick}
                className="hidden sm:inline-flex"
                aria-label="Chat with Agency"
              >
                <MessageSquare aria-hidden="true" />
                Ask Question
              </Button>
            </>
          )}

          {userBooking ? (
            hasUserHold ? (
              <Button
                size="sm"
                onClick={onBookClick}
                className="h-9 sm:h-12 px-3.5 sm:px-6 text-xs sm:text-base font-semibold rounded-full shrink-0"
              >
                Resume Booking
              </Button>
            ) : bookingsClosed ? (
              <Button
                size="sm"
                disabled
                className="h-9 sm:h-12 px-3.5 sm:px-6 text-xs sm:text-base font-semibold rounded-full shrink-0 opacity-60 cursor-not-allowed"
              >
                {isTemporarilyHeld ? "Seats On Hold" : seatsLeft === 0 ? "All Seats Booked" : "Bookings Closed"}
              </Button>
            ) : onBookClick ? (
              <Button
                size="sm"
                onClick={onBookClick}
                title="Book More Seats"
                className="h-9 sm:h-12 px-3.5 sm:px-6 text-xs sm:text-base font-semibold rounded-full shrink-0"
              >
                + Book More
              </Button>
            ) : null
          ) : isCompleted ? (
            <Button
              size="sm"
              variant="secondary"
              disabled
              className="h-9 sm:h-12 px-3.5 sm:px-6 text-xs sm:text-base font-semibold rounded-full shrink-0 opacity-60 cursor-not-allowed"
            >
              Departure Concluded
            </Button>
          ) : hasUserHold ? (
            <Button
              size="sm"
              onClick={onBookClick}
              className="h-9 sm:h-12 px-4 sm:px-8 text-xs sm:text-base font-semibold rounded-full shrink-0"
            >
              Resume Booking
            </Button>
          ) : !bookingEnabled ? (
            <Button
              size="sm"
              type="button"
              onClick={onContactClick}
              className="h-9 sm:h-12 px-4 sm:px-6 text-xs sm:text-base font-semibold rounded-full shrink-0"
            >
              Contact Agency
            </Button>
          ) : (
            <Button
              size="sm"
              onClick={onBookClick}
              disabled={bookingsClosed}
              className={`h-9 sm:h-12 px-4 sm:px-8 text-xs sm:text-base font-semibold rounded-full shrink-0 ${bookingsClosed ? "opacity-60 cursor-not-allowed" : ""}`}
            >
              {bookingsClosed
                ? (isTemporarilyHeld ? "Seats On Hold" : seatsLeft === 0 ? "All Seats Booked" : "Bookings Closed")
                : "Book Now"}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};
