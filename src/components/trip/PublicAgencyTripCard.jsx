import { isConfirmedBooking } from "@/lib/paymentConfirmation";
import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PARTNER_BASE_URL } from "@/constants";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  MapPin,
  Calendar,
  Users,
  ArrowRight,
  MoreVertical,
  Pencil,
  Trash2,
  ShieldCheck,
  CheckCircle2,
  Car,
  Compass,
  Tent,
  Mountain,
  Eye,
  ChevronLeft,
  ChevronRight,
  Settings as SettingsIcon,
  Building2,
  MessageCircle,
  RotateCcw,
  CreditCard,
  Plus,
  Lock,
  Ticket,
  Layers,
  Check,
} from "lucide-react";
import { toast } from "sonner";
import AgencyChatDrawer from "@/components/agency/AgencyChatDrawer";
import ChatLaunchButton from "@/components/chat/ChatLaunchButton";
import { getTripBookingUrl } from "@/lib/tripBooking";
import TravelerBookingStatusModal from "@/components/agency/TravelerBookingStatusModal";
import { getMyAgencyBookings } from "@/lib/api";
import { AgencyAvatar } from "@/components/agency/AgencyBadge";
import { getTripLifecycle, evaluateTripBookingStatus, TRIP_PHASES, BOOKING_STATUS, BOOKING_CLOSE_REASONS } from "@/lib/tripLifecycle";
import { formatShortCity, capitalizeTitle, formatClockTime12h, getOperatorPublicSlug, getPublicTripUrl } from "@/lib/utils";
import { getSeatCapacity, isAgencyVerified, isOnlineBookingEnabled } from "@/lib/agencyTrip";

function formatHumanDate(travelDate, travelTime) {
  if (!travelDate) return "Flexible Date";
  try {
    const dateStr = typeof travelDate === "string" ? travelDate.split("T")[0] : new Date(travelDate).toISOString().split("T")[0];
    const parts = dateStr.split("-").map((n) => parseInt(n, 10));
    if (parts.length < 3) return travelDate;
    const dateObj = new Date(parts[0], parts[1] - 1, parts[2]);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);

    const formattedTime = travelTime ? ` · ${formatClockTime12h(travelTime)}` : "";

    if (dateObj.getTime() === today.getTime()) {
      return `Today${formattedTime}`;
    }
    if (dateObj.getTime() === tomorrow.getTime()) {
      return `Tomorrow${formattedTime}`;
    }

    const monthStr = dateObj.toLocaleDateString("en-US", { month: "short" });
    const dayNum = dateObj.getDate();
    return `${dayNum} ${monthStr}${formattedTime}`;
  } catch (e) {
    return travelDate;
  }
}

function getCategoryBadge(vehicleType, category) {
  const cat = (category || vehicleType || "").toLowerCase();
  if (cat.includes("trek") || cat.includes("hike")) {
    return { label: "TREKKING", icon: Mountain };
  }
  if (cat.includes("camp")) {
    return { label: "CAMPING", icon: Tent };
  }
  if (cat.includes("convoy") || cat.includes("car")) {
    return { label: "ROAD TRIP", icon: Car };
  }
  return { label: "ROAD TRIP", icon: Compass };
}

/**
 * Public Agency Trip Card (Traveler View)
 * Displays verified commercial departure details, live seat inventory, agency chat, and booking CTAs.
 * Redirects to the Agency Trip Overview / Booking page (/user/trips/:tripId/overview) instead of the collaborative workspace.
 */
export default function PublicAgencyTripCard({
  trip,
  currentUser,
  isExploreView = false,
  isCompared = false,
  onToggleCompare = null,
  onEdit = null,
  onSettings = null,
  onDelete = null,
}) {
  const router = useRouter();
  const t = trip;

  const currentUserId = currentUser?.user_id || currentUser?.id || currentUser?._id;
  const isHost = Boolean(
    currentUserId &&
    (t.leader_id === currentUserId ||
      t.creator_id === currentUserId ||
      t.created_by === currentUserId ||
      t.user_id === currentUserId ||
      t.is_creator ||
      t.is_leader)
  );

  const reqStat = (t.user_request_status || t.request_status || "").toLowerCase();
  const userPaymentStatus = (t.user_payment_status || t.payment_status || "").toLowerCase();
  const userBookingStatus = (t.user_booking_status || t.booking_status || "").toLowerCase();

  // Determine if user has already booked seats
  const userBookedSeats = Number(
    t.user_booked_seats ||
    t.user_seats ||
    t.user_ticket_count ||
    t.ticket_count ||
    (reqStat === "approved" && !isHost ? (t.user_seat_count || 1) : 0)
  );
  const isAlreadyBooked = isConfirmedBooking(t.user_booking) ||
    (userPaymentStatus === "paid" && userBookingStatus === "confirmed" && userBookedSeats > 0);

  const isPendingPayment = userPaymentStatus === "pending" || userBookingStatus === "pending" || userBookingStatus === "reserved";
  const isPaymentFailed = userPaymentStatus === "failed" || userBookingStatus === "failed";
  const isPendingReq = !isAlreadyBooked && !isPendingPayment && (reqStat === "pending" || reqStat === "requested");
  const isRejectedReq = !isAlreadyBooked && (reqStat === "rejected" || isPaymentFailed);

  const isLeaderOrAdmin = isHost || String(currentUser?.role || "").toUpperCase() === "ADMIN";

  const memberCount = Number(t.member_count ?? t.booked_seats ?? 0);
  const maxMembers = getSeatCapacity(t);
  const fillPercent = maxMembers ? Math.min(100, Math.round((memberCount / maxMembers) * 100)) : 0;
  const bookingEnabled = isOnlineBookingEnabled(t);
  const agencyVerified = isAgencyVerified(t);
  const price = Number(t.price_per_person) || 0;

  // Universal lifecycle & booking status evaluation
  const lifecycle = getTripLifecycle(t, isAlreadyBooked);
  const isCancelled = lifecycle.isCancelled;
  const isTripStarted = lifecycle.isStarted;
  const isBookingClosed = lifecycle.isBookingClosed;
  const isCapacityFull = lifecycle.isSoldOut;
  const spotsLeft = lifecycle.spotsLeft;
  const hasSeatInfo = lifecycle.hasSeatInfo;
  const bookingEval = evaluateTripBookingStatus(t);
  const closeReason = bookingEval.booking_close_reason;

  const fromCity = formatShortCity(t.start_location);
  const toCity = formatShortCity(t.destination);

  const agencyName = t.host_display_name || t.agency_name || t.host_profile?.display_name || "Travel Agency";
  const agencyLogo = t.host_logo_url || t.agency_logo || t.host_profile?.logo_url;
  const agencyId = t.host_profile_id || t.agency_id || t.leader_id;

  const coverUrl = t.cover_url || t.image_url || t.picture || t.cover_image;
  const rawImages = Array.isArray(t.images) && t.images.length > 0
    ? t.images
    : (coverUrl ? [coverUrl] : []);
  const imagesList = Array.from(new Set(rawImages.filter((img) => Boolean(img) && typeof img === "string")));
  const [currentSlideIdx, setCurrentSlideIdx] = useState(0);
  const [failedImages, setFailedImages] = useState({});
  const [openAgencyModal, setOpenAgencyModal] = useState(false);
  const [openChatDrawer, setOpenChatDrawer] = useState(false);
  const [openReceiptModal, setOpenReceiptModal] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState(null);

  // Auto-fetch real booking data when traveler opens receipt/pass modal if not in memory
  useEffect(() => {
    if (openReceiptModal && !confirmedBooking && !t?.user_booking && currentUser?.user_id) {
      getMyAgencyBookings()
        .then((bookingsList) => {
          if (Array.isArray(bookingsList)) {
            const match = bookingsList.find((b) => b.trip_id === t.trip_id && isConfirmedBooking(b));
            if (match) {
              setConfirmedBooking(match);
            }
          }
        })
        .catch(() => { });
    }
  }, [openReceiptModal, confirmedBooking, t?.user_booking, t.trip_id, currentUser?.user_id]);

  const openBookingPage = () => router.push(getTripBookingUrl(t, window.location.pathname));

  const prevSlide = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setCurrentSlideIdx((prev) => (prev === 0 ? imagesList.length - 1 : prev - 1));
  };

  const nextSlide = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setCurrentSlideIdx((prev) => (prev === imagesList.length - 1 ? 0 : prev + 1));
  };

  const activeImage = imagesList[currentSlideIdx] || coverUrl;
  const isImageFailed = activeImage ? Boolean(failedImages[activeImage]) : false;
  const categoryInfo = getCategoryBadge(t.vehicle_type, t.category);
  const CategoryIcon = categoryInfo.icon;

  // Agency trip cards always redirect to the public Overview/Booking page
  const targetTripId = t.public_trip_id || t.slug || t.trip_id;
  const targetOverviewLink = getPublicTripUrl(t);

  return (
    <Card
      className="relative border border-border/70 rounded-3xl shadow-xs hover:shadow-md hover:border-emerald-500/30 transition-all duration-300 flex flex-col justify-between h-full bg-card overflow-hidden group"
      data-testid={`agency-trip-card-${t.trip_id}`}
    >
      <div>
        {/* 1. Cover Image Section with Photo Slider */}
        <div className="relative w-full h-48 bg-gradient-to-br from-emerald-900/80 via-primary/60 to-purple-900/80 overflow-hidden shrink-0">
          {activeImage && !isImageFailed ? (
            <img
              src={activeImage}
              alt={`${t.name} photo ${currentSlideIdx + 1}`}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              onError={() => {
                if (activeImage) {
                  setFailedImages((prev) => ({ ...prev, [activeImage]: true }));
                }
              }}
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-4 text-white/90 bg-gradient-to-br from-emerald-950/80 to-primary/90">
              <Building2 className="w-10 h-10 mb-1 opacity-80" />
              <span className="text-xs font-medium tracking-wide uppercase opacity-70">Agency Departure</span>
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent pointer-events-none" />

          {/* Slider Controls */}
          {imagesList.length > 1 && (
            <>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="absolute left-2.5 top-1/2 -translate-y-1/2 h-7 w-7 rounded-full bg-black/50 hover:bg-black/80 text-white border-none backdrop-blur-md opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity z-20 cursor-pointer"
                onClick={prevSlide}
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>

              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 h-7 w-7 rounded-full bg-black/50 hover:bg-black/80 text-white border-none backdrop-blur-md opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity z-20 cursor-pointer"
                onClick={nextSlide}
              >
                <ChevronRight className="w-4 h-4" />
              </Button>

              <div className="absolute bottom-2.5 inset-x-0 flex items-center justify-center gap-1.5 z-20">
                {imagesList.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setCurrentSlideIdx(idx);
                    }}
                    className={`h-1.5 rounded-full transition-all duration-300 ${idx === currentSlideIdx ? "w-5 bg-white shadow-sm" : "w-1.5 bg-white/60 hover:bg-white/90"
                      }`}
                  />
                ))}
              </div>
            </>
          )}

          {/* Top Overlay Badges */}
          <div className="absolute inset-x-3.5 top-3.5 flex items-center justify-between gap-2 z-10">
            {/* Dynamic Booking Status Badge */}
            <Badge
              className={`text-[10px] font-bold px-2.5 py-1 rounded-full border-0 backdrop-blur-md shadow-sm flex items-center gap-1 ${isCancelled
                ? "bg-rose-600 text-white"
                : isTripStarted
                  ? "bg-purple-600 text-white"
                  : isCapacityFull
                    ? "bg-amber-600 text-white"
                    : isBookingClosed
                      ? "bg-rose-500/95 text-white"
                      : spotsLeft <= 3
                        ? "bg-amber-500 text-white"
                        : "bg-emerald-600 text-white"
                }`}
            >
              {isBookingClosed && <Lock className="w-2.5 h-2.5 shrink-0" />}
              {!isBookingClosed && <span className="w-1.5 h-1.5 rounded-full bg-white shrink-0 animate-pulse" />}
              <span>
                {isCancelled
                  ? "Cancelled"
                  : isTripStarted
                    ? "Trip Started"
                    : isCapacityFull
                      ? "Fully Booked"
                      : isBookingClosed
                        ? "Bookings Closed"
                        : spotsLeft <= 3
                          ? `Only ${spotsLeft} Spot${spotsLeft > 1 ? "s" : ""} Left`
                          : "Bookings Open"}
              </span>
            </Badge>

            {/* Top-Right Menu or Booked Pill */}
            <div className="shrink-0 flex items-center gap-1">
              {isHost ? (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-7 w-7 rounded-full bg-black/60 hover:bg-black/80 text-white border border-white/10 backdrop-blur-md cursor-pointer"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <MoreVertical className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-48 rounded-2xl bg-card border-border shadow-lg p-1" onClick={(e) => e.stopPropagation()}>
                    {onEdit && isLeaderOrAdmin && (
                      <DropdownMenuItem onClick={() => onEdit(t)} className="rounded-xl font-bold text-xs py-2">
                        <Pencil className="w-3.5 h-3.5 mr-2 text-primary" /> Edit Departure
                      </DropdownMenuItem>
                    )}
                    {isLeaderOrAdmin && (
                      <DropdownMenuItem
                        onClick={() => {
                          if (onSettings) onSettings(t);
                          else window.location.href = `${PARTNER_BASE_URL}/manage/travel/trips/edit/${t.trip_id}`;
                        }}
                        className="rounded-xl font-bold text-xs py-2"
                      >
                        <SettingsIcon className="w-3.5 h-3.5 mr-2 text-primary" /> Settings
                      </DropdownMenuItem>
                    )}
                    {onDelete && isLeaderOrAdmin && (
                      <>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onClick={() => onDelete(t)} className="text-destructive font-bold rounded-xl text-xs py-2">
                          <Trash2 className="w-3.5 h-3.5 mr-2" /> Delete Departure
                        </DropdownMenuItem>
                      </>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : isAlreadyBooked ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setOpenReceiptModal(true);
                  }}
                  className="cursor-pointer hover:scale-105 transition-transform"
                  title="View your Ticket and QR Boarding Pass"
                >
                  <Badge className="bg-emerald-600 backdrop-blur-md text-white border-0 font-bold text-[10px] px-2.5 py-1 rounded-full shadow-sm flex items-center gap-1">
                    ✓ Booked · {userBookedSeats > 0 ? `${userBookedSeats} Seat${userBookedSeats > 1 ? "s" : ""}` : "Reserved"}
                  </Badge>
                </button>
              ) : isPendingPayment ? (
                <Badge className="bg-amber-500 backdrop-blur-md text-white border-0 font-bold text-[10px] px-2.5 py-1 rounded-full shadow-sm animate-pulse">
                  ⚡ Payment Pending
                </Badge>
              ) : null}
            </div>
          </div>
        </div>

        {/* 2. Card Content Body */}
        <div className="p-5 space-y-3.5">
          {/* Agency Row & Direct Chat Button */}
          <div className="flex items-center justify-between w-full gap-2 pb-1 border-b border-border/40">
            {(() => {
              const operatorSlug = getOperatorPublicSlug({
                display_name: agencyName,
                agency_name: agencyName,
                name: agencyName,
                slug: t.operator_slug || t.host_slug || t.agency_slug || t.host_profile?.slug,
                id: agencyId,
              });
              const operatorStoreLink = `/tour-operators/${operatorSlug}`;

              return (
                <Link
                  href={operatorStoreLink}
                  onClick={(e) => {
                    e.stopPropagation();
                  }}
                  className="flex items-center gap-2 min-w-0 hover:opacity-85 transition-opacity text-left truncate cursor-pointer group/agency"
                  title={`View ${agencyName} Storefront`}
                >
                  <AgencyAvatar name={agencyName} logo={agencyLogo} size="xs" />
                  <span className="truncate text-xs flex items-center gap-1">
                    <strong className="font-bold text-foreground group-hover/agency:text-primary transition-colors truncate">
                      {agencyName}
                    </strong>
                    {agencyVerified && (
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0 inline" title="Verified Travel Agency" />
                    )}
                  </span>
                </Link>
              );
            })()}

            {/* Direct Chat with Agency Button */}
            <ChatLaunchButton
              agencyName={agencyName}
              agencyLogo={agencyLogo}
              hostProfileId={agencyId}
              tripName={t.name}
              tripId={t.trip_id}
              tripPrice={t.price_per_person}
              travelDate={t.travel_date || t.start_date}
              tripStatus={t.status}
              variant="ghost"
              className="h-7 px-2 text-xs border border-primary/20 hover:border-primary/40 shadow-2xs hover:bg-primary/10 text-primary rounded-lg"
            />
          </div>

          {/* Trip Name */}
          <h3 className="font-display text-base font-black tracking-tight text-foreground line-clamp-2 leading-snug">
            {capitalizeTitle(t.name)}
          </h3>

          {/* Departure Date & Commercial Price Grid */}
          <div className="flex items-center justify-between gap-3 border-b border-border/50 pb-3">
            <div className="space-y-0.5">
              <span className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground block">
                Departure
              </span>
              <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                <Calendar className="w-3.5 h-3.5 text-primary shrink-0" />
                <span>{formatHumanDate(t.travel_date, t.travel_time)}</span>
              </div>
            </div>

            <div className="text-right space-y-0.5">
              <span className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground block">
                Price
              </span>
              <div className="text-base font-black text-emerald-600 dark:text-emerald-400 leading-none">
                {price > 0 ? `₹${price.toLocaleString()}` : "Free"}
                <span className="text-[11px] font-normal text-muted-foreground"> / seat</span>
              </div>
            </div>
          </div>

          {/* Available Seats / Tickets Progress Bar */}
          {hasSeatInfo && (
            <div className="space-y-2 pt-0.5">
              <div className="flex items-center justify-between text-xs">
                {maxMembers ? (
                  <div className="flex items-center gap-1.5 text-muted-foreground font-semibold">
                    <Users className="w-3.5 h-3.5 text-primary shrink-0" />
                    <span>
                      <strong className="text-foreground font-bold">{memberCount}</strong> / {maxMembers} booked
                    </span>
                  </div>
                ) : <span />}

                <div>
                  {isCapacityFull ? (
                    <span className="font-bold text-[11px] text-destructive px-2.5 py-0.5 rounded-full bg-destructive/10 border border-destructive/20">
                      Sold Out
                    </span>
                  ) : spotsLeft <= 3 ? (
                    <span className="font-bold text-[11px] text-amber-600 dark:text-amber-400 px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 flex items-center gap-1 animate-pulse">
                      🔥 Only {spotsLeft} left!
                    </span>
                  ) : (
                    <span className="font-bold text-[11px] text-emerald-600 dark:text-emerald-400 px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20">
                      {spotsLeft} tickets available
                    </span>
                  )}
                </div>
              </div>

              {/* Sleek Progress Meter */}
              {maxMembers ? (
                <div className="relative w-full h-1.5 bg-muted rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${isCapacityFull
                      ? "bg-rose-500"
                      : spotsLeft <= 3
                        ? "bg-gradient-to-r from-amber-500 to-rose-500"
                        : "bg-gradient-to-r from-primary to-emerald-500"
                      }`}
                    style={{ width: `${fillPercent}%` }}
                  />
                </div>
              ) : null}
            </div>
          )}
        </div>
      </div>

      {/* 3. Card Footer with Action Buttons */}
      <div className="px-5 pb-5 pt-2 border-t border-border/50">
        {/* Dual Actions: [ Overview ] + [ Dynamic Booking State CTA ] */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {/* Button 1: View Overview */}
          <Link
            href={targetOverviewLink}
            className="w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <Button
              size="sm"
              variant="outline"
              className="w-full rounded-xl font-bold border border-border/80 bg-card text-foreground hover:bg-primary/10 hover:text-primary hover:border-primary/40 text-xs h-10 gap-1.5 shadow-2xs transition-all duration-200 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5 text-primary" /> Overview
            </Button>
          </Link>

          {/* Button 2: State-Specific Booking CTA */}
          {(() => {
            // State 1: Departure Cancelled
            if (isCancelled) {
              return (
                <Button
                  size="sm"
                  variant="outline"
                  disabled
                  className="w-full rounded-xl font-bold bg-destructive/10 text-destructive border-destructive/30 text-xs h-10"
                >
                  Cancelled
                </Button>
              );
            }

            // State 2: Already Booked (Highest priority for the traveler - always accessible)
            if (isAlreadyBooked) {
              return (
                <Button
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    setOpenReceiptModal(true);
                  }}
                  className="w-full rounded-xl font-bold bg-emerald-600 hover:bg-emerald-700 text-white text-xs h-10 gap-1.5 shadow-sm cursor-pointer"
                  data-testid="view-booked-ticket-btn"
                >
                  <Ticket className="w-3.5 h-3.5" /> View Ticket
                </Button>
              );
            }

            // State 3: Trip Started (Departure Time Passed - for non-booked users)
            if (isTripStarted) {
              return (
                <Button
                  size="sm"
                  variant="outline"
                  disabled
                  className="w-full rounded-xl font-bold bg-muted text-muted-foreground border-border text-xs h-10 gap-1"
                >
                  Trip Started 🔒
                </Button>
              );
            }

            // State 4: Complete Payment (Pending Checkout / Reservation Hold)
            if (isPendingPayment) {
              if (!bookingEnabled) {
                return (
                  <Link to={targetOverviewLink} className="w-full" onClick={(e) => e.stopPropagation()}>
                    <Button
                      size="sm"
                      className="w-full rounded-xl font-bold bg-amber-500 hover:bg-amber-600 text-white text-xs h-10 gap-1.5 shadow-sm cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" /> View Details
                    </Button>
                  </Link>
                );
              }
              return (
                <Button
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    openBookingPage();
                  }}
                  className="w-full rounded-xl font-bold bg-amber-500 hover:bg-amber-600 text-white text-xs h-10 gap-1.5 shadow-sm animate-pulse cursor-pointer"
                >
                  <CreditCard className="w-3.5 h-3.5" /> Complete Payment
                </Button>
              );
            }

            // State 5: Try Again (Payment Failed / Rejected)
            if (isRejectedReq) {
              if (!bookingEnabled) {
                return (
                  <Link to={targetOverviewLink} className="w-full" onClick={(e) => e.stopPropagation()}>
                    <Button
                      size="sm"
                      variant="outline"
                      className="w-full rounded-xl font-bold border-destructive/40 text-destructive hover:bg-destructive/10 text-xs h-10 gap-1.5 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" /> View Details
                    </Button>
                  </Link>
                );
              }
              return (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={(e) => {
                    e.stopPropagation();
                    openBookingPage();
                  }}
                  className="w-full rounded-xl font-bold border-destructive/40 text-destructive hover:bg-destructive/10 text-xs h-10 gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Try Again
                </Button>
              );
            }

            // State 6: View Request (Pending approval)
            if (isPendingReq) {
              return (
                <Link
                  href={targetOverviewLink}
                  className="w-full"
                  onClick={(e) => e.stopPropagation()}
                >
                  <Button
                    size="sm"
                    variant="outline"
                    className="w-full rounded-xl font-bold bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 hover:bg-amber-500/25 text-xs h-10 gap-1.5 cursor-pointer"
                  >
                    View Request ⏳
                  </Button>
                </Link>
              );
            }

            // State 7: Fully Booked (Capacity Reached)
            if (isCapacityFull) {
              return (
                <Button
                  size="sm"
                  variant="outline"
                  disabled
                  className="w-full rounded-xl font-bold bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/30 text-xs h-10 gap-1"
                >
                  Fully Booked 🔒
                </Button>
              );
            }

            // State 8: Bookings Closed (Manually closed or deadline passed)
            if (isBookingClosed) {
              return (
                <Button
                  size="sm"
                  variant="outline"
                  disabled
                  className="w-full rounded-xl font-bold bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30 text-xs h-10 gap-1"
                >
                  Bookings Closed 🔒
                </Button>
              );
            }

            // State 9: Compare (Manual mode) or Book Now (Online mode)
            if (!bookingEnabled) {
              return (
                <Button
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (onToggleCompare) {
                      onToggleCompare(t);
                    } else {
                      router.push(targetOverviewLink);
                    }
                  }}
                  className={`w-full rounded-xl font-bold text-xs h-10 gap-1.5 shadow-sm cursor-pointer transition-all ${isCompared
                    ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                    : "bg-primary text-primary-foreground hover:bg-primary/90"
                    }`}
                  data-testid="agency-trip-compare-btn"
                >
                  {isCompared ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span className="truncate">Added to Compare</span>
                    </>
                  ) : (
                    <>
                      <Layers className="w-3.5 h-3.5" /> Compare
                    </>
                  )}
                </Button>
              );
            }

            return (
              <Button
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  openBookingPage();
                }}
                className="w-full rounded-xl font-bold bg-primary text-primary-foreground hover:bg-primary/90 text-xs h-10 gap-1.5 shadow-sm cursor-pointer"
              >
                Book Now <ArrowRight className="w-3.5 h-3.5 ml-0.5" />
              </Button>
            );
          })()}
        </div>
      </div>

      {/* Direct Agency Right Side Chat Drawer */}
      <AgencyChatDrawer
        isOpen={openChatDrawer}
        onClose={() => setOpenChatDrawer(false)}
        agencyName={agencyName}
        agencyLogo={agencyLogo}
        hostProfileId={agencyId}
        tripName={t.name}
        tripId={t.trip_id}
        tripPrice={t.price_per_person}
        user={currentUser}
      />

      {/* Traveler Booking Receipt / QR Pass Modal */}
      <TravelerBookingStatusModal
        isOpen={openReceiptModal}
        onClose={() => setOpenReceiptModal(false)}
        booking={confirmedBooking || t.user_booking}
        trip={t}
        onBookMore={bookingEnabled ? openBookingPage : undefined}
      />
    </Card>
  );
}
