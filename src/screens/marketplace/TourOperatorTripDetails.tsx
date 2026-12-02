import { isConfirmedBooking } from "@/lib/paymentConfirmation";
import React, { useState, useEffect, useRef } from "react";
import { useParams, useSearchParams, useLocation } from "react-router-dom";
import { useAppNavigate } from "@/components/AppRouter";
import { ArrowLeft, CalendarDays, Users, MessageCircle, ShieldCheck, ChevronRight } from "lucide-react";
import { AppLink } from "@/components/AppRouter";
import { formatDisplayDate } from "@/lib/utils";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { setPendingRedirect } from "@/lib/safeRedirect";
import { tripsService, normalizeTrip, isTripCompleted } from "@/services/marketplace/trips.service";
import { MarketplaceTrip } from "@/types/marketplace";

// Modular Components
import { TripHeroGallery } from "@/components/marketplace/trip-details/TripHeroGallery";
import { TripQuickStats } from "@/components/marketplace/trip-details/TripQuickStats";
import { TripItinerarySection } from "@/components/marketplace/trip-details/TripItinerarySection";
import { TripInclusionsExclusions } from "@/components/marketplace/trip-details/TripInclusionsExclusions";
import { TourOperatorCard } from "@/components/marketplace/trip-details/TourOperatorCard";
import { TripReviewsSection } from "@/components/marketplace/trip-details/TripReviewsSection";
import { RelatedTripsSection } from "@/components/marketplace/trip-details/RelatedTripsSection";
import { TripBookingBottomBar } from "@/components/marketplace/trip-details/TripBookingBottomBar";
import TripOverviewSkeleton from "@/components/common/TripOverviewSkeleton";
import TravelerBookingStatusModal from "@/components/agency/TravelerBookingStatusModal";
import AgencyChatDrawer from "@/components/agency/AgencyChatDrawer";
import { isOnlineBookingEnabled, getSeatsLeft, getSeatCapacity } from "@/lib/agencyTrip";
import useTripInventorySocket from "@/hooks/useTripInventorySocket";
import { applyTripInventory, getTripSocketId } from "@/lib/tripInventory";
import { getMyAgencyBookings, getMyTourBookings, getDepartureAvailability, recoverTourDepartureCheckout } from "@/lib/api";
import { mergeMyBookings, summarizeTripBookings } from "@/lib/bookings";
import { getTripBookingUrl } from "@/lib/tripBooking";

interface TourOperatorTripDetailsProps {
  initialTrip?: MarketplaceTrip | null;
}

export const TourOperatorTripDetails: React.FC<TourOperatorTripDetailsProps> = ({ initialTrip }) => {
  const { tripId, operatorSlug, tripSlug, slug } = useParams<{
    tripId?: string;
    operatorSlug?: string;
    tripSlug?: string;
    slug?: string;
  }>();
  const navigate = useAppNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { user, openAuthModal } = useAuth() as any;
  const isInsideApp = location.pathname.startsWith("/app");

  const [trip, setTrip] = useState<MarketplaceTrip | null>(initialTrip ? normalizeTrip(initialTrip) : null);
  const [relatedTrips, setRelatedTrips] = useState<MarketplaceTrip[]>([]);
  const [loading, setLoading] = useState<boolean>(!initialTrip);
  const [error, setError] = useState<string | null>(null);
  // Overview's parent already owns the socket when it supplies initialTrip.
  useTripInventorySocket(getTripSocketId(trip), (payload: any) => {
    setTrip(previous => applyTripInventory(previous, payload));
  }, Boolean(trip) && !initialTrip);

  // Sync initialTrip prop if updated by parent
  useEffect(() => {
    if (initialTrip) {
      const normalized = normalizeTrip(initialTrip);
      setTrip(normalized);
      if (isConfirmedBooking(normalized.user_booking)) {
        setUserBooking(normalized.user_booking);
        try {
          const id = normalized.trip_id || tripId;
          if (id) sessionStorage.setItem(`mgt_booking_${id}`, JSON.stringify(normalized.user_booking));
        } catch { }
      }
      setLoading(false);
    }
  }, [initialTrip]);

  // Modals & Drawers
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [userBooking, setUserBooking] = useState<any>(() => {
    if (initialTrip) {
      const norm = normalizeTrip(initialTrip);
      if (isConfirmedBooking(norm.user_booking)) return norm.user_booking;
    }
    if (typeof window !== "undefined") {
      try {
        const keys = [
          initialTrip?.trip_id,
          (initialTrip as any)?.id,
          initialTrip?.slug,
          tripId,
          tripSlug,
          slug,
        ].filter(Boolean);
        for (const k of keys) {
          const cached = sessionStorage.getItem(`mgt_booking_${k}`);
          if (cached) {
            const parsed = JSON.parse(cached);
            if (user?.user_id && parsed.user_id === user.user_id && isConfirmedBooking(parsed)) return parsed;
          }
        }
      } catch { }
    }
    return null;
  });
  const [bookedSeatCount, setBookedSeatCount] = useState<number | null>(null);
  const bookingRefreshSequence = useRef(0);
  const [isReceiptModalOpen, setIsReceiptModalOpen] = useState(false);

  useEffect(() => {
    setBookedSeatCount(null);
    setUserBooking(null);
    return () => { bookingRefreshSequence.current++; };
  }, [user?.user_id, trip?.departure_id]);

  // Check if current user has an active confirmed booking for this trip
  const refreshUserBooking = async () => {
    const requestSequence = ++bookingRefreshSequence.current;
    if (!user?.user_id) {
      setBookedSeatCount(null);
      setUserBooking(null);
      return;
    }
    try {
      const [agency, tours] = await Promise.allSettled([getMyAgencyBookings(), getMyTourBookings()]);
      const rawAgency = agency.status === "fulfilled" ? (agency.value as any)?.data || agency.value || [] : [];
      const rawTours = tours.status === "fulfilled" ? (tours.value as any)?.data || tours.value || [] : [];
      const list = mergeMyBookings(rawAgency, rawTours);

      if (requestSequence !== bookingRefreshSequence.current) return;
      // Both authenticated feeds must be available before replacing the total.
      if (agency.status !== "fulfilled" || tours.status !== "fulfilled") return;
      const summary = summarizeTripBookings(list, trip, [tripId, tripSlug, slug], user.user_id);
      const found = summary.booking;
      setBookedSeatCount(summary.booking && summary.seats === 0 ? null : summary.seats);

      if (found) {
        setUserBooking(found);
        try {
          const keys = [
            trip?.trip_id,
            trip?.id,
            trip?.slug,
            trip?.public_trip_id,
            tripId,
            tripSlug,
            slug,
          ].filter(Boolean);
          const serialized = JSON.stringify({ ...found, user_id: user.user_id });
          for (const k of keys) {
            sessionStorage.setItem(`mgt_booking_${k}`, serialized);
          }
        } catch { }
      } else {
        setUserBooking(null);
        try {
          const keys = [
            trip?.trip_id,
            trip?.id,
            trip?.slug,
            trip?.public_trip_id,
            tripId,
            tripSlug,
            slug,
          ].filter(Boolean);
          for (const k of keys) {
            sessionStorage.removeItem(`mgt_booking_${k}`);
          }
        } catch { }
      }
    } catch {
      // Non-blocking: unauthenticated or transient network error
    }
  };

  useEffect(() => {
    refreshUserBooking();
  }, [user?.user_id, trip?.trip_id, trip?.id, trip?.slug, trip?.departure_id, tripId, tripSlug, slug]);

  useEffect(() => {
    const refresh = () => { refreshUserBooking(); };
    window.addEventListener("focus", refresh);
    window.addEventListener("pageshow", refresh);
    return () => { window.removeEventListener("focus", refresh); window.removeEventListener("pageshow", refresh); };
  }, [user?.user_id, trip?.trip_id, trip?.id, trip?.slug, trip?.departure_id, tripId, tripSlug, slug]);

  // Load trip data if not provided via initialTrip prop
  useEffect(() => {
    async function loadData() {
      // Native trip pages already resolved the public summary with Next params.
      // Their compatibility BrowserRouter has no route matches; useParams()
      // returns {}, so refetching here would request /trips/undefined and force
      // an unrelated authentication redirect.
      if (initialTrip) return;
      const targetSlug = tripSlug || slug;
      if (!targetSlug && !tripId && !operatorSlug) {
        setError("Trip not found.");
        setLoading(false);
        return;
      }
      const isMatch =
        trip &&
        ((trip.operator_slug === operatorSlug && (trip.slug === targetSlug || !targetSlug)) ||
          trip.trip_id === tripId ||
          trip.id === tripId ||
          trip.slug === targetSlug ||
          trip.public_trip_id === tripId ||
          trip.slug === tripId);

      if (trip && isMatch) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);

        // Fetch trip details and operator departures concurrently for fastest page load
        const [fetchedTrip, allOperatorTrips] = await Promise.all([
          (!trip || !isMatch)
            ? (targetSlug && operatorSlug
              ? tripsService.fetchTripDetails(operatorSlug, targetSlug)
              : tripsService.fetchTripDetails(targetSlug || tripId || operatorSlug!))
            : Promise.resolve(trip),
          tripsService.fetchTourOperatorTrips(),
        ]);

        if (fetchedTrip) {
          setTrip(fetchedTrip);
        } else if (!initialTrip) {
          setError("Trip not found.");
          return;
        }

        setRelatedTrips(allOperatorTrips || []);
      } catch (err: any) {
        if (!initialTrip) {
          setError(err?.message || "Failed to load trip.");
        }
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, [tripId, operatorSlug, tripSlug, slug, initialTrip]);

  const [userHoldSeats, setUserHoldSeats] = useState<number>(0);

  useEffect(() => {
    if (!trip?.departure_id) return;
    let active = true;
    getDepartureAvailability(trip.departure_id)
      .then(inventory => {
        if (!active || !inventory) return;
        setTrip(prev => {
          if (!prev) return prev;
          const sDate = inventory.start_date ? new Date(inventory.start_date).toISOString().split("T")[0] : prev.start_date;
          const eDate = inventory.end_date ? new Date(inventory.end_date).toISOString().split("T")[0] : prev.end_date;
          let days = prev.duration_days;
          let nights = prev.duration_nights;
          let duration = prev.duration;
          if (inventory.start_date && inventory.end_date) {
            const d1 = new Date(inventory.start_date);
            const d2 = new Date(inventory.end_date);
            if (!isNaN(d1.getTime()) && !isNaN(d2.getTime())) {
              days = Math.max(1, Math.round((d2.getTime() - d1.getTime()) / (1000 * 60 * 60 * 24)) + 1);
              nights = Math.max(0, days - 1);
              duration = `${days}D / ${nights}N`;
            }
          }
          const price = inventory.price_inr != null ? Number(inventory.price_inr) : prev.price;
          const totalSeats = inventory.total_seats != null ? Number(inventory.total_seats) : prev.total_seats;
          const bookedSeats = inventory.booked_seats != null ? Number(inventory.booked_seats) : (prev.booked_seats ?? prev.member_count ?? 0);
          return {
            ...prev,
            total_seats: totalSeats,
            seat_capacity: totalSeats,
            max_members: totalSeats,
            booked_seats: bookedSeats,
            member_count: bookedSeats,
            booked_quantity: bookedSeats,
            booked_count: bookedSeats,
            available_seats: inventory.available_seats,
            price: price,
            price_per_person: price,
            unit_price: price,
            start_date: sDate,
            travel_date: sDate,
            end_date: eDate,
            duration_days: days,
            duration_nights: nights,
            duration: duration,
            booking_status: inventory.status,
            joining_open: inventory.status === "OPEN" && inventory.available_seats > 0,
            held_seats: inventory.held_seats,
            availability_status: inventory.availability_status,
          };
        });
      })
      .catch(() => { });
    return () => { active = false; };
  }, [trip?.departure_id]);

  useEffect(() => {
    if (!user?.user_id || !trip?.departure_id) {
      setUserHoldSeats(0);
      return;
    }
    let active = true;
    recoverTourDepartureCheckout(trip.departure_id)
      .then(res => {
        if (!active) return;
        if (res?.booking_id && res?.state !== "EXPIRED" && res?.state !== "CANCELLED" && res?.state !== "CONFIRMED" && res?.state !== "NONE") {
          setUserHoldSeats(res.seats_count || 0);
        } else {
          setUserHoldSeats(0);
        }
      })
      .catch(() => { if (active) setUserHoldSeats(0); });
    return () => { active = false; };
  }, [user?.user_id, trip?.departure_id]);

  const isCompleted = Boolean(
    trip?.is_completed ||
    trip?.status === "completed" ||
    trip?.booking_close_reason === "DEPARTURE_STARTED" ||
    (trip && isTripCompleted(trip))
  );
  const seatsLeft = isCompleted ? 0 : (trip ? getSeatsLeft(trip) : null);
  const hasUserHold = userHoldSeats > 0;
  const bookingsClosed = isCompleted || ["CLOSED", "CANCELLED", "COMPLETED"].includes(String(trip?.booking_status).toUpperCase()) || ((trip?.joining_open === false || seatsLeft === 0) && !hasUserHold);
  const bookingEnabled = trip ? isOnlineBookingEnabled(trip) : false;

  const bookingPageUrl = () => getTripBookingUrl(trip, window.location.pathname);

  // Handle URL actions: ?action=book, ?action=booked, ?action=chat, ?action=inquire, ?action=contact
  useEffect(() => {
    const action = searchParams.get("action");
    if (!trip) return;
    if (action === "book") {
      if (bookingsClosed) {
        toast.info(seatsLeft === 0 ? "All seats are booked for this departure." : "Online booking is closed for this departure.");
        return;
      }
      if (isOnlineBookingEnabled(trip)) {
        navigate(bookingPageUrl(), { replace: true });
      } else {
        setIsChatOpen(true);
      }

    } else if (action === "chat" || action === "inquire" || action === "contact") {
      setIsChatOpen(true);
    }
  }, [searchParams, trip, user?.user_id, Boolean(userBooking), bookingsClosed, seatsLeft]);

  const handleBookNow = () => {
    if (bookingsClosed) {
      toast.info(seatsLeft === 0 ? "All seats are booked for this departure." : "Online booking is closed for this departure.");
      return;
    }
    if (!user?.user_id) {
      openAuthModal({
        intent: "BOOK_TRIP",
        onComplete: () => navigate(bookingPageUrl()),
      });
      return;
    }
    navigate(bookingPageUrl());
  };

  const handleContactOperator = () => {
    setIsChatOpen(true);
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator
        .share({
          title: trip?.title || "Group Trip on MyGroupTrip",
          text: `Check out this trip departure: ${trip?.title}`,
          url: window.location.href,
        })
        .catch(() => { });
    } else {
      navigator.clipboard.writeText(window.location.href);
      toast.success("Link copied to clipboard!");
    }
  };

  if (loading) {
    return <TripOverviewSkeleton />;
  }

  if (error || !trip) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h2 className="text-2xl font-bold font-display text-foreground">Trip Not Found</h2>
        <p className="text-sm text-muted-foreground">
          The trip you are looking for is no longer active or has been rescheduled.
        </p>
        <Button onClick={() => navigate(isInsideApp ? "/user/trips" : "/trips")} className="btn btn-primary rounded-xl">
          Browse Active Trips
        </Button>
      </div>
    );
  }

  const handleBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate(isInsideApp ? "/user/trips" : "/trips");
    }
  };

  const price = Number((trip as any).starting_price ?? trip.unit_price ?? trip.price_per_person ?? trip.price ?? 0) || 0;
  const original = Number((trip as any).original_price || 0);
  const capacity = getSeatCapacity(trip);
  const startDate = trip.travel_date || trip.start_date;
  const tabs = [
    { id: "overview", label: "Overview" },
    trip.itinerary && (Array.isArray(trip.itinerary) ? trip.itinerary.length > 0 : true) ? { id: "itinerary", label: "Itinerary" } : null,
    { id: "inclusions", label: "Inclusions & policy" },
    { id: "reviews", label: "Reviews" },
  ].filter(Boolean) as { id: string; label: string }[];

  return (
    <>
      <div className="mx-auto max-w-7xl space-y-6 px-4 pb-48 pt-5 font-sans sm:px-6 sm:pt-6 lg:px-8">
        {/* Breadcrumb + back */}
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={handleBack} className="h-9 gap-1.5 rounded-xl px-2.5 text-xs font-bold sm:hidden">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back
          </Button>
          <nav aria-label="Breadcrumb" className="hidden flex-wrap items-center gap-1 text-[13px] font-semibold text-slate-500 sm:flex">
            <AppLink to="/" className="hover:text-slate-900">Home</AppLink>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            <AppLink to="/trips" className="hover:text-slate-900">Tour packages</AppLink>
            {(trip.destination || trip.location) && (
              <>
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                <AppLink to={`/trips?destination=${encodeURIComponent(String(trip.destination || trip.location))}`} className="hover:text-slate-900">{trip.destination || trip.location}</AppLink>
              </>
            )}
          </nav>
        </div>

        <TripHeroGallery trip={trip} onShare={handleShare} />

        {/* Section tabs */}
        <nav aria-label="Trip sections" className="sticky top-16 z-30 -mx-4 flex gap-1 overflow-x-auto border-b border-slate-200 bg-white/95 px-4 backdrop-blur [scrollbar-width:none] sm:mx-0 sm:px-0 lg:top-[72px]">
          {tabs.map((t) => (
            <a key={t.id} href={`#${t.id}`} className="shrink-0 border-b-2 border-transparent px-3 py-3.5 text-sm font-bold text-slate-600 transition-colors hover:border-[#FF5A2C] hover:text-slate-900">
              {t.label}
            </a>
          ))}
        </nav>

        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10">
          <div className="space-y-10 lg:col-span-8">
            <section id="overview" className="scroll-mt-36"><TripQuickStats trip={trip} /></section>
            <section id="itinerary" className="scroll-mt-36"><TripItinerarySection itinerary={trip.itinerary} /></section>
            <section id="inclusions" className="scroll-mt-36">
              <TripInclusionsExclusions inclusions={trip.inclusions} exclusions={trip.exclusions} cancellationPolicy={trip.cancellation_policy} />
            </section>
            <section id="reviews" className="scroll-mt-36"><TripReviewsSection rating={trip.rating} /></section>
          </div>

          <aside className="space-y-5 lg:sticky lg:top-36 lg:col-span-4">
            {/* Booking summary (desktop) */}
            <div className="hidden rounded-3xl border border-slate-200 bg-white p-5 shadow-[0_18px_40px_rgba(15,23,42,0.08)] lg:block">
              <div className="flex items-baseline gap-2">
                <span className="text-[28px] font-extrabold tracking-[-0.02em] text-slate-900">{price > 0 ? `₹${price.toLocaleString("en-IN")}` : "Price on request"}</span>
                {original > price && price > 0 && <span className="text-base font-semibold text-slate-400 line-through">₹{original.toLocaleString("en-IN")}</span>}
              </div>
              <p className="text-sm font-semibold text-slate-500">per person{original > price && price > 0 ? ` · ${Math.round(((original - price) / original) * 100)}% off` : ""}</p>
              <div className="mt-4 grid grid-cols-2 overflow-hidden rounded-2xl border border-slate-200">
                <div className="border-r border-slate-200 p-3">
                  <p className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wide text-slate-500"><CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />Departure</p>
                  <p className="mt-0.5 text-sm font-bold text-slate-900">{startDate ? formatDisplayDate(startDate) : "To be announced"}</p>
                </div>
                <div className="p-3">
                  <p className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wide text-slate-500"><Users className="h-3.5 w-3.5" aria-hidden="true" />Seats</p>
                  <p className="mt-0.5 text-sm font-bold text-slate-900">{seatsLeft != null ? `${seatsLeft} left${capacity ? ` of ${capacity}` : ""}` : "Check availability"}</p>
                </div>
              </div>
              {userBooking ? (
                <button type="button" onClick={() => setIsReceiptModalOpen(true)} className="mt-4 h-12 w-full rounded-2xl bg-emerald-600 text-base font-extrabold text-white hover:bg-emerald-700">View your booking</button>
              ) : bookingsClosed ? (
                <button type="button" disabled className="mt-4 h-12 w-full rounded-2xl bg-slate-200 text-base font-extrabold text-slate-500">{seatsLeft === 0 ? "Sold out" : "Bookings closed"}</button>
              ) : bookingEnabled ? (
                <button type="button" onClick={handleBookNow} className="mt-4 h-12 w-full rounded-2xl bg-[#FF5A2C] text-base font-extrabold text-white shadow-[0_12px_28px_rgba(255,90,44,0.35)] hover:bg-[#E8481C]">{hasUserHold ? "Continue booking" : "Book now"}</button>
              ) : (
                <button type="button" onClick={handleContactOperator} className="mt-4 h-12 w-full rounded-2xl bg-[#FF5A2C] text-base font-extrabold text-white hover:bg-[#E8481C]">Enquire to book</button>
              )}
              <button type="button" onClick={handleContactOperator} className="mt-2 flex h-11 w-full items-center justify-center gap-2 rounded-2xl border border-slate-300 text-sm font-bold text-slate-800 hover:bg-slate-50">
                <MessageCircle className="h-4 w-4" aria-hidden="true" /> Ask the operator
              </button>
              <p className="mt-3 flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-500"><ShieldCheck className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />Secure payment · see cancellation policy below</p>
            </div>

            <TourOperatorCard trip={trip} onContactClick={handleContactOperator} />
            <RelatedTripsSection
              trips={relatedTrips}
              currentTripId={trip.trip_id}
              operatorName={trip.agency_name || trip.host_display_name}
              operatorSlug={trip.operator_slug || (trip as any).host_profile?.slug || (trip as any).agency_slug}
              hostProfileId={trip.host_profile_id}
              isLoading={loading}
            />
          </aside>
        </div>

        <div className="h-28 w-full shrink-0 sm:h-36" aria-hidden="true" />
      </div>

      {/* Sticky Bottom Booking Bar */}
      <TripBookingBottomBar
        trip={trip}
        userBooking={userBooking}
        bookedSeatCount={bookedSeatCount}
        userHoldSeats={userHoldSeats}
        onBookClick={handleBookNow}
        onViewBookingClick={() => setIsReceiptModalOpen(true)}
        onContactClick={handleContactOperator}
      />

      {/* Traveler Confirmed Booking Status & Digital Pass Modal */}
      {userBooking && (
        <TravelerBookingStatusModal
          isOpen={isReceiptModalOpen}
          onClose={() => setIsReceiptModalOpen(false)}
          booking={userBooking}
          trip={trip}
          onOpenChat={handleContactOperator}
          onBookMore={!bookingsClosed && bookingEnabled ? handleBookNow : undefined}
          onCancellationComplete={refreshUserBooking}
        />
      )}

      {/* Chat Drawer */}
      {trip && (
        <AgencyChatDrawer
          isOpen={isChatOpen}
          onClose={() => setIsChatOpen(false)}
          agencyName={trip.agency_name || trip.host_display_name || "Tour Operator"}
          agencyLogo={trip.operator_logo || trip.host_avatar}
          hostProfileId={trip.host_profile_id || (trip as any).host_id || (trip as any).agency_id}
          tripName={trip.title || trip.name}
          tripId={trip.trip_id || trip.id}
          tripPrice={trip.price_per_person || trip.price || trip.unit_price}
          travelDate={trip.travel_date || trip.start_date}
          user={user}
        />
      )}
    </>
  );
};

export default TourOperatorTripDetails;
