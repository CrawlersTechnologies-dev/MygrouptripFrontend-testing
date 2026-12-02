import React, { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { AppLink as Link, useAppNavigate } from "@/components/AppRouter";
import { getMyAgencyBookings, getMyTourBookings } from "@/lib/api";
import { isConfirmedBooking } from "@/lib/paymentConfirmation";
import { mergeMyBookings } from "@/lib/bookings";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import {
  Ticket,
  QrCode,
  Calendar,
  MapPin,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Building2,
  ShieldCheck,
  Search,
  Plus,
  ArrowRight,
  RefreshCw,
  CreditCard,
  RotateCcw,
  Compass,
  Users,
  Copy,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import TravelerBookingStatusModal from "@/components/agency/TravelerBookingStatusModal";
import { getTripBookingUrl } from "@/lib/tripBooking";
import { displayOrderReference, formatOrderReference } from "@/utils/reference";
import ChatLaunchButton from "@/components/chat/ChatLaunchButton";
import { useAuth } from "@/contexts/AuthContext";
import AccountShell from "@/components/account/AccountShell";
import { BOOKING_STATUS, PAYMENT_STATUS } from "@/constants";
import { AGENCY_FEATURES } from "@/config/features";

const FALLBACK_COVER = "https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=800&q=80";

export default function TravelerAgencyBookings() {
  const { user } = useAuth();
  const navigate = useAppNavigate();
  const [searchParams] = useSearchParams();
  const highlightedOrderId = searchParams.get("order_id") || searchParams.get("booking_id");

  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const [activeReceiptBooking, setActiveReceiptBooking] = useState(null);
  const fetchBookings = async (isManual = false) => {
    try {
      if (isManual) setRefreshing(true);
      else setLoading(true);

      const [agency, tours] = await Promise.allSettled([getMyAgencyBookings(), getMyTourBookings()]);
      if (agency.status === "rejected" && tours.status === "rejected") throw agency.reason;
      const list = mergeMyBookings(
        agency.status === "fulfilled" ? agency.value : [],
        tours.status === "fulfilled" ? tours.value : []
      );
      setBookings(list);
      if (agency.status === "rejected" || tours.status === "rejected") {
        toast.error("Some of your bookings couldn't be loaded. Refresh to try again.");
      }

      if (highlightedOrderId) {
        const match = list.find((b) => b.source === "AGENCY" && (b.order_id || b.booking_id) === highlightedOrderId);
        if (match && isConfirmedBooking(match) && match.qr_code_hash) {
          setActiveReceiptBooking(match);
        }
      }

      if (isManual) {
        toast.success("Bookings refreshed! 🔄");
      }
    } catch (err) {
      toast.error("Failed to load your bookings.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, [highlightedOrderId]);

  // My Bookings is a ticket list: show only authoritative confirmed bookings.
  const validBookings = bookings.filter(isConfirmedBooking);

  const filteredBookings = validBookings.filter((b) => {
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const nameMatch = (b.trip_name || "").toLowerCase().includes(q);
      const destMatch = (b.destination || b.start_location || "").toLowerCase().includes(q);
      const agencyMatch = (b.agency_name || "").toLowerCase().includes(q);
      const idMatch = (
        (b.order_reference || "") +
        (b.booking_reference || "")
      ).toLowerCase().includes(q);
      if (!nameMatch && !destMatch && !agencyMatch && !idMatch) return false;
    }

    return true;
  });

  const confirmedCount = validBookings.length;

  return (
    <AccountShell title="My Bookings" description="Your confirmed tour package and agency trip tickets.">
      <div className="space-y-6 font-sans">
        {/* Filter Tabs, Search & Actions */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <Badge className="rounded-xl text-xs h-9 px-3.5 font-bold bg-primary text-primary-foreground">
            Confirmed ({confirmedCount})
          </Badge>

          <div className="flex items-center gap-2">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <Input
                placeholder="Search by trip, agency, or reference…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 text-xs h-9 rounded-xl border-border bg-card"
              />
            </div>

            <Button
              variant="outline"
              size="sm"
              aria-label="Refresh"
              onClick={() => fetchBookings(true)}
              disabled={refreshing || loading}
              className="rounded-xl text-xs h-9 border-border gap-1.5 cursor-pointer shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin text-primary" : ""}`} />
              <span className="hidden sm:inline">Refresh</span>
            </Button>
          </div>
        </div>

        {/* Bookings List */}
        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-44 rounded-3xl" />
            ))}
          </div>
        ) : filteredBookings.length === 0 ? (
          <Card className="p-12 rounded-3xl border-border text-center space-y-4 bg-muted/20">
            <div className="w-14 h-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mx-auto">
              <Ticket className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <h3 className="font-display font-bold text-base text-foreground">No Confirmed Tickets</h3>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                {searchQuery
                  ? "No bookings matched your search query."
                  : "Your confirmed tickets will appear here once your booking is confirmed."}
              </p>
            </div>
            <Link to="/user/trips">
              <Button className="rounded-xl text-xs font-bold bg-primary text-primary-foreground px-6">
                Browse Available Departures
              </Button>
            </Link>
          </Card>
        ) : (
          <div className="space-y-5">
            {filteredBookings.map((booking) => {
              const isConfirmed = isConfirmedBooking(booking);
              const isCancelled = booking.booking_status === "CANCELLED" || booking.payment_status === "REFUNDED";
              const isExpired = booking.booking_status === "EXPIRED" || booking.payment_status === "EXPIRED";
              const isRefundPending = booking.payment_status === "REFUND_PENDING";
              const isFailed = isExpired || booking.booking_status === "FAILED" || booking.payment_status === "FAILED";

              const formattedOrderRef = formatOrderReference(booking.order_reference, booking.booking_reference);
              const rawRef = booking.order_reference || booking.booking_reference;
              const refToDisplay = formattedOrderRef ? `#${formattedOrderRef}` : (rawRef ? `#${rawRef}` : "Reference pending");

              const copyRef = (e) => {
                e.stopPropagation();
                const valToCopy = formattedOrderRef || rawRef;
                if (!valToCopy) return;
                navigator.clipboard.writeText(valToCopy);
                toast.success("Booking ID copied to clipboard!");
              };

              return (
                <div
                  key={booking.row_key}
                  data-testid="booking-row"
                  className="group rounded-3xl border border-stone-200/90 dark:border-border/80 bg-white dark:bg-card p-3 sm:p-3.5 shadow-xs hover:shadow-md transition-all duration-200 flex flex-col md:flex-row items-stretch gap-3 lg:gap-3.5"
                >
                  {/* SECTION 1: TOUR IMAGE (LEFT: ~10-12% COMPACT COVER) */}
                  <div className="relative w-full h-44 sm:h-52 md:h-auto md:w-28 lg:w-32 xl:w-36 shrink-0 rounded-2xl overflow-hidden bg-muted">
                    <img
                      src={booking.cover_url || FALLBACK_COVER}
                      alt={booking.trip_name || "Trip cover"}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = FALLBACK_COVER;
                      }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent pointer-events-none" />

                    {/* Destination Pill at Bottom Left */}
                    <div className="absolute bottom-2 left-2 z-10 pointer-events-none">
                      {(booking.destination || booking.start_location) && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/65 backdrop-blur-md text-white text-[10px] font-semibold drop-shadow">
                          <MapPin className="w-3 h-3 text-primary shrink-0" />
                          <span className="truncate max-w-[85px] lg:max-w-[100px]">{booking.destination || booking.start_location}</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* SECTION 2: BOOKING AND TRIP DETAILS (MIDDLE: ~76-80% SPATIOUS CONTENT) */}
                  <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5 gap-2.5">
                    {/* Row 1: Status on Left, Reference on Right in ONE SINGLE LINE */}
                    <div className="flex items-center justify-between gap-2 overflow-x-auto no-scrollbar">
                      {/* Status Badge */}
                      <span
                        className={`shrink-0 text-[11px] sm:text-xs font-semibold py-0.5 px-2.5 rounded-full inline-flex items-center gap-1.5 ${isConfirmed
                          ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/60"
                          : isCancelled || isFailed
                            ? "bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 border border-rose-200/80 dark:border-rose-800/60"
                            : "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/60"
                          }`}
                      >
                        {isConfirmed ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                            Confirmed · {booking.seats} Traveler{booking.seats > 1 ? "s" : ""}
                          </>
                        ) : isCancelled ? (
                          <>
                            <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                            {booking.payment_status === "REFUNDED" ? "Cancelled · Refunded" : "Cancelled"}
                          </>
                        ) : isFailed ? (
                          <>
                            <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                            {isExpired ? "Hold expired" : "Payment failed"}
                          </>
                        ) : (
                          <>
                            <Clock className="w-3.5 h-3.5 text-amber-500" />
                            {isRefundPending ? "Refund processing" : "Payment pending"}
                          </>
                        )}
                      </span>

                      {/* Booking Reference Pill with Copy Button */}
                      <button
                        type="button"
                        onClick={copyRef}
                        className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-stone-100 dark:bg-stone-800/60 text-stone-700 dark:text-stone-300 text-[11px] sm:text-xs font-mono font-bold border border-stone-200 dark:border-stone-700 hover:bg-stone-200/70 dark:hover:bg-stone-700 transition-colors cursor-pointer group/ref ml-auto"
                        title="Click to copy booking ID"
                      >
                        <span data-testid="booking-reference">{refToDisplay}</span>
                        <Copy className="w-3 h-3 text-stone-400 group-hover/ref:text-stone-700 dark:group-hover/ref:text-stone-200 transition-colors ml-0.5" />
                      </button>
                    </div>

                    {/* Row 2: Trip Name directly below */}
                    <div>
                      <h3 className="font-display font-bold text-base sm:text-lg lg:text-xl text-foreground line-clamp-1 hover:text-primary transition-colors">
                        {booking.trip_name || "Trip"}
                      </h3>
                    </div>

                    {/* Row 3: Departure / Duration / Location / Operator in ONE ALIGNED ROW */}
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 py-1 border-t border-stone-100 dark:border-border/40">
                      {/* Departure Date */}
                      <div className="space-y-0.5 min-w-0">
                        <span className="text-[10px] sm:text-[11px] font-semibold text-muted-foreground flex items-center gap-1">
                          <Calendar className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#FF6039] shrink-0" /> Departure
                        </span>
                        <p className="text-xs sm:text-[13px] font-bold text-foreground truncate">
                          {booking.travel_date || "—"}
                        </p>
                      </div>

                      {/* Duration */}
                      <div className="space-y-0.5 min-w-0">
                        <span className="text-[10px] sm:text-[11px] font-semibold text-muted-foreground flex items-center gap-1">
                          <Clock className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#FF6039] shrink-0" /> Duration
                        </span>
                        <p
                          className="text-xs sm:text-[13px] font-bold text-foreground truncate"
                          title={
                            booking.duration_days
                              ? `${booking.duration_days} Day${booking.duration_days > 1 ? "s" : ""}${booking.duration_nights ? ` / ${booking.duration_nights}N` : ""}`
                              : booking.return_date
                                ? `Until ${booking.return_date}`
                                : "—"
                          }
                        >
                          {booking.duration_days
                            ? `${booking.duration_days} Day${booking.duration_days > 1 ? "s" : ""}${booking.duration_nights ? ` / ${booking.duration_nights}N` : ""}`
                            : booking.return_date
                              ? `Until ${booking.return_date}`
                              : "—"}
                        </p>
                      </div>

                      {/* Location */}
                      <div className="space-y-0.5 min-w-0">
                        <span className="text-[10px] sm:text-[11px] font-semibold text-muted-foreground flex items-center gap-1">
                          <MapPin className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#FF6039] shrink-0" /> Location
                        </span>
                        <p className="text-xs sm:text-[13px] font-bold text-foreground truncate" title={booking.destination || booking.start_location || "—"}>
                          {booking.destination || booking.start_location || "—"}
                        </p>
                      </div>

                      {/* Tour Operator */}
                      <div className="space-y-0.5 min-w-0">
                        <span className="text-[10px] sm:text-[11px] font-semibold text-muted-foreground flex items-center gap-1">
                          <Building2 className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#FF6039] shrink-0" /> Operator
                        </span>
                        {booking.agency_name ? (
                          <div className="flex items-center gap-1 text-xs sm:text-[13px] font-bold text-foreground truncate" title={booking.agency_name}>
                            <span className="truncate">{booking.agency_name}</span>
                            {Boolean(booking.agency_verified) && (
                              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" title="Verified Tour Operator" />
                            )}
                          </div>
                        ) : (
                          <p className="text-xs sm:text-[13px] font-medium text-muted-foreground">—</p>
                        )}
                      </div>
                    </div>

                    {/* Row 4: Action Buttons at the bottom - ONE SINGLE LINE */}
                    <div className="flex items-center gap-2 pt-0.5 overflow-x-auto no-scrollbar">
                      {booking.detail_url && (
                        <Link to={booking.detail_url} className="shrink-0">
                          <Button
                            size="sm"
                            variant="outline"
                            className="rounded-xl text-[11px] h-8 font-semibold border-stone-300 dark:border-border hover:bg-stone-50 dark:hover:bg-muted text-stone-700 dark:text-stone-300 gap-1.5 cursor-pointer px-3"
                          >
                            <Compass className="w-3.5 h-3.5 text-[#FF6039]" /> View Package
                          </Button>
                        </Link>
                      )}

                      {booking.host_profile_id && (
                        <ChatLaunchButton
                          agencyName={booking.agency_name}
                          agencyLogo={booking.agency_logo}
                          hostProfileId={booking.host_profile_id}
                          tripName={booking.trip_name}
                          tripId={booking.trip_id || booking.tour_id}
                          travelDate={booking.travel_date}
                          label="Contact Operator"
                          variant="outline"
                          size="sm"
                          className="rounded-xl text-[11px] h-8 font-semibold border-stone-300 dark:border-border hover:bg-stone-50 dark:hover:bg-muted text-stone-700 dark:text-stone-300 gap-1.5 cursor-pointer px-3 shrink-0"
                        />
                      )}



                      {/* Failed Action: Book Again */}
                      {AGENCY_FEATURES.AGENCY_ONLINE_BOOKING_ENABLED && booking.source === "AGENCY" && isFailed && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => navigate(getTripBookingUrl({ trip_id: booking.trip_id }, "/user/my-bookings"))}
                          className="rounded-xl text-[11px] h-8 font-semibold border-border shadow-xs gap-1.5 cursor-pointer shrink-0 px-3"
                        >
                          <Plus className="w-3.5 h-3.5 text-primary" /> Book Again
                        </Button>
                      )}
                    </div>
                  </div>

                  {/* SECTION 3: COMPACT RIGHT PANEL (STUB: ~12-14% TICKET STUB) */}
                  <div className="w-full md:w-36 lg:w-40 xl:w-44 bg-[#FAF8F5] dark:bg-muted/30 border border-stone-200/80 dark:border-border/60 rounded-2xl p-2.5 sm:p-3 flex flex-col justify-between items-center text-center gap-2 shrink-0">
                    {/* On Desktop: vertical stack. On Mobile: horizontal row with Fare on left and QR box on right */}
                    <div className="flex md:flex-col items-center justify-between md:justify-center text-left md:text-center w-full gap-1.5">
                      {/* Fare Display */}
                      <div className="space-y-0.5">
                        <span className="text-[10px] font-semibold text-muted-foreground block">
                          Total Paid
                        </span>
                        <div
                          className={`text-lg lg:text-xl font-black font-display tracking-tight ${isConfirmed
                            ? "text-foreground"
                            : isCancelled || isFailed
                              ? "text-muted-foreground line-through"
                              : "text-amber-600 dark:text-amber-400"
                            }`}
                        >
                          {booking.amount_paid == null ? "Not recorded" : `₹${Number(booking.amount_paid).toLocaleString("en-IN")}`}
                        </div>
                        {booking.payment_status === "PAID" && (
                          <span className="inline-flex items-center gap-1 text-[9.5px] font-semibold text-emerald-600 dark:text-emerald-400">
                            <CheckCircle2 className="w-2.5 h-2.5 shrink-0" /> Paid in full
                          </span>
                        )}
                      </div>

                      {/* Compact QR Code Box */}
                      {isConfirmed && booking.qr_code_hash && <div
                        onClick={() => setActiveReceiptBooking(booking)}
                        className="p-1.5 bg-white dark:bg-card rounded-xl border border-stone-200 dark:border-border hover:border-primary/50 transition-colors cursor-pointer group/qr flex flex-col items-center gap-0.5 shadow-2xs shrink-0"
                        title="Click to view digital boarding pass"
                      >
                        <QRCodeSVG
                          value={booking.qr_code_hash}
                          size={42}
                          level="M"
                        />
                        <span className="text-[8.5px] font-bold text-muted-foreground group-hover/qr:text-primary transition-colors flex items-center gap-1">
                          <QrCode className="w-2 h-2 text-[#FF6039]" /> Boarding Pass
                        </span>
                      </div>}
                    </div>

                    {/* View Boarding Pass Button */}
                    <Button
                      size="sm"
                      disabled={!isConfirmed || !booking.qr_code_hash}
                      onClick={() => setActiveReceiptBooking(booking)}
                      className="w-full rounded-xl text-[11px] h-8 font-bold bg-[#FF6039] hover:bg-[#e0522e] text-white shadow-xs gap-1.5 cursor-pointer px-2 whitespace-nowrap inline-flex items-center justify-center transition-transform active:scale-[0.98]"
                    >
                      <span>{isConfirmed ? "View Boarding Pass" : "Ticket unavailable"}</span>
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Boarding Pass QR Status Modal */}
        {activeReceiptBooking && (
          <TravelerBookingStatusModal
            isOpen={Boolean(activeReceiptBooking)}
            onClose={() => setActiveReceiptBooking(null)}
            booking={activeReceiptBooking}
            trip={{
              trip_id: activeReceiptBooking.trip_id,
              name: activeReceiptBooking.trip_name,
              travel_date: activeReceiptBooking.travel_date,
              start_location: activeReceiptBooking.start_location,
              host_display_name: activeReceiptBooking.agency_name,
              price_per_person: activeReceiptBooking.unit_price,
              host_profile_id: activeReceiptBooking.host_profile_id,
              agency_logo: activeReceiptBooking.agency_logo,
            }}
            onBookMore={() => navigate(getTripBookingUrl({ trip_id: activeReceiptBooking.trip_id }, "/user/my-bookings"))}
            onCancellationComplete={() => fetchBookings()}
          />
        )}
      </div>
    </AccountShell>
  );
}
