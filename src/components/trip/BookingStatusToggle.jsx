import React, { useState } from "react";
import { updateTripSettings, formatApiError } from "@/lib/api";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Lock, Unlock, Loader2, CheckCircle2, XCircle } from "lucide-react";
import { evaluateTripBookingStatus } from "@/lib/tripLifecycle";

/**
 * Reusable Booking Status Toggle & Control Component
 * 
 * Props:
 * - tripId: string (required)
 * - trip: object (optional - if provided, automatically evaluates full lifecycle)
 * - isOpen: boolean (current joining_open status fallback if trip not provided)
 * - onStatusChange: function(newStatus: boolean) (optional callback for parent state sync)
 * - variant: "card" | "compact" | "pill" | "dropdown-item" (default: "compact")
 * - disabled: boolean
 * - label: string (optional custom label)
 */
export default function BookingStatusToggle({
  tripId,
  trip = null,
  isOpen = true,
  onStatusChange = null,
  variant = "compact",
  disabled = false,
  className = "",
}) {
  const [loading, setLoading] = useState(false);

  const bookingEval = trip ? evaluateTripBookingStatus(trip) : null;
  const isAutoLocked = bookingEval
    ? bookingEval.booking_status === "CLOSED" && bookingEval.booking_close_reason !== "AGENCY_CLOSED"
    : false;
  const isBookingOpen = bookingEval
    ? bookingEval.booking_status === "OPEN"
    : (isOpen !== false);
  const isDisabled = disabled || isAutoLocked;

  const handleToggle = async (e) => {
    if (e && e.stopPropagation) e.stopPropagation();
    if (isDisabled || loading || !tripId) {
      if (isAutoLocked && bookingEval?.booking_close_label) {
        toast.info(`Bookings cannot be modified: ${bookingEval.booking_close_label}`);
      }
      return;
    }

    const nextState = !isBookingOpen;
    setLoading(true);

    try {
      if (onStatusChange) {
        onStatusChange(nextState);
      }
      await updateTripSettings(tripId, { joining_open: nextState });
    } catch (err) {
      if (onStatusChange) {
        onStatusChange(isBookingOpen); // Revert on failure
      }
      toast.error(formatApiError(err?.response?.data?.detail) || "Failed to update booking status");
    } finally {
      setLoading(false);
    }
  };

  // 1. Variant: Card (Full Hero / Dashboard Card)
  if (variant === "card") {
    return (
      <div
        className={`p-4 rounded-2xl bg-gradient-to-r from-background to-muted/40 border border-border/80 flex items-center justify-between gap-4 ${className}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 ${isBookingOpen
              ? "bg-emerald-500/15 text-emerald-600 border border-emerald-500/30"
              : "bg-rose-500/15 text-rose-600 border border-rose-500/30"
              }`}
          >
            {isBookingOpen ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 font-bold text-sm text-foreground truncate">
              <span>Booking Controls:</span>
              <span
                className={`font-black ${isBookingOpen ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"
                  }`}
              >
                {isBookingOpen ? "Open" : "Closed"}
              </span>
            </div>
            <div className="text-xs text-muted-foreground truncate">
              {isAutoLocked && bookingEval?.booking_close_label
                ? bookingEval.booking_close_label
                : isBookingOpen
                  ? "Accepting new travelers and join requests"
                  : "New member requests and bookings are paused"}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {loading ? (
            <Loader2 className="w-5 h-5 animate-spin text-primary" />
          ) : (
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-muted-foreground hidden sm:inline">
                {isAutoLocked ? (bookingEval?.booking_close_label || "Closed") : isBookingOpen ? "Accepting" : "Paused"}
              </span>
              <Switch
                checked={isBookingOpen}
                onCheckedChange={handleToggle}
                disabled={isDisabled || loading}
                aria-label="Toggle Booking Status"
                data-testid={`booking-toggle-card-${tripId}`}
              />
            </div>
          )}
        </div>
      </div>
    );
  }

  // 2. Variant: Pill / Badge
  if (variant === "pill") {
    return (
      <Badge
        className={`border-0 text-[10px] font-bold px-2.5 py-0.5 rounded-full inline-flex items-center gap-1 shrink-0 ${isBookingOpen
          ? "bg-emerald-600 text-white"
          : "bg-rose-500 text-white"
          } ${className}`}
      >
        <span className="w-1.5 h-1.5 rounded-full bg-white shrink-0" />
        {isBookingOpen ? "Bookings Open" : (isAutoLocked && bookingEval?.booking_close_label) || "Bookings Closed"}
      </Badge>
    );
  }

  // 3. Variant: Compact (For Table Rows, Agency Cards, Sidebars)
  return (
    <div
      className={`inline-flex items-center justify-between gap-2.5 px-3 py-1.5 rounded-xl bg-background/80 border border-border/80 text-xs ${className}`}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex items-center gap-1.5 min-w-0">
        <span
          className={`w-2 h-2 rounded-full shrink-0 ${isBookingOpen ? "bg-emerald-500 animate-pulse" : "bg-rose-500"
            }`}
        />
        <span className="font-semibold text-foreground text-xs truncate">
          Booking:{" "}
          <span
            className={`font-bold ${isBookingOpen ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"
              }`}
          >
            {isBookingOpen ? "Open" : "Closed"}
          </span>
          {isAutoLocked && bookingEval?.booking_close_reason === "DEPARTURE_STARTED" && (
            <span className="ml-1 text-[10px] text-muted-foreground font-normal">(Started)</span>
          )}
        </span>
      </div>

      <div className="flex items-center gap-1 shrink-0">
        {loading ? (
          <Loader2 className="w-4 h-4 animate-spin text-primary" />
        ) : (
          <Switch
            checked={isBookingOpen}
            onCheckedChange={handleToggle}
            disabled={isDisabled || loading}
            aria-label="Toggle Booking Status"
            data-testid={`booking-toggle-compact-${tripId}`}
          />
        )}
      </div>
    </div>
  );
}
