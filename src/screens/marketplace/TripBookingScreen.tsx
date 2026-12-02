"use client";

import React, { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { getDepartureAvailability, getMyAgencyBookings, getMyTourBookings, recoverTourDepartureCheckout, cancelTourDepartureCheckout } from "@/lib/api";
import { mergeMyBookings } from "@/lib/bookings";
import TripBookingConfirmation from "@/components/booking/TripBookingConfirmation";
import { ArrowLeft, Lock, Clock } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { TripBookingFormSkeleton } from "@/components/booking/TripBookingSkeleton";
import { useAuth } from "@/contexts/AuthContext";
import { useAppNavigate } from "@/components/AppRouter";
import TripBookingForm from "@/components/booking/TripBookingForm";
import { tripsService, isTripCompleted } from "@/services/marketplace/trips.service";
import { getSeatsLeft, isOnlineBookingEnabled } from "@/lib/agencyTrip";
import { isConfirmedBooking } from "@/lib/paymentConfirmation";
import { ID_ONLY_TRIP_SEGMENT, rememberConfirmedBooking, toConfirmedBooking } from "@/lib/tripBooking";
import { getPublicTripUrl } from "@/lib/utils";
import { getSafeRedirect } from "@/lib/safeRedirect";
import useTripInventorySocket from "@/hooks/useTripInventorySocket";
import { applyTripInventory, getTripSocketId } from "@/lib/tripInventory";
import type { MarketplaceTrip } from "@/types/marketplace";

async function loadTrip(operatorSlug: string, tripSlug: string) {
  if (operatorSlug !== ID_ONLY_TRIP_SEGMENT) {
    const trip = await tripsService.fetchTripDetails(operatorSlug, tripSlug);
    if (trip) return trip;
  }
  return tripsService.fetchTripDetails(tripSlug);
}

function PageFrame({ onBack, wide = false, children }: { onBack: () => void; wide?: boolean; children: React.ReactNode }) {
  return (
    <div className={`${wide ? "max-w-6xl" : "max-w-xl"} mx-auto px-4 sm:px-6 py-6 sm:py-8 pb-28 space-y-5 font-sans`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="ghost" size="sm" onClick={onBack} className="rounded-xl font-bold">
          <ArrowLeft aria-hidden="true" />
          Back to trip
        </Button>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 ring-1 ring-emerald-200">
          <Lock className="h-3.5 w-3.5" aria-hidden="true" /> Secure checkout
        </span>
      </div>
      {/* Checkout steps (Option B) */}
      <ol aria-label="Booking steps" className="flex items-center gap-2 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-2 text-xs font-bold text-slate-600 no-scrollbar sm:text-sm">
        {["Travellers & seats", "Pay securely", "Boarding pass"].map((label, i) => (
          <li key={label} className="flex shrink-0 items-center gap-2">
            {i > 0 && <span className="h-px w-6 bg-slate-300 sm:w-10" aria-hidden="true" />}
            <span className={`grid h-6 w-6 place-items-center rounded-full text-[11px] ${i === 0 ? "bg-[#FF5A2C] text-white" : "bg-slate-100 text-slate-600"}`}>{i + 1}</span>
            <span className={i === 0 ? "text-slate-900" : ""}>{label}</span>
          </li>
        ))}
      </ol>
      {children}
    </div>
  );
}

export default function TripBookingScreen({ operatorSlug, tripSlug }: { operatorSlug: string; tripSlug: string }) {
  const navigate = useAppNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const bookingId = searchParams.get("booking_id");
  const [confirmedBooking, setConfirmedBooking] = useState<any>(null);
  const [confirmationError, setConfirmationError] = useState(false);
  const { user, loading: authLoading, openAuthModal } = useAuth() as any;
  const [trip, setTrip] = useState<MarketplaceTrip | null>(null);
  const [loadingTrip, setLoadingTrip] = useState(true);
  const [from] = useState(() => new URLSearchParams(window.location.search).get("from"));
  const [pendingSession, setPendingSession] = useState<any>(null);
  const [cancellingHold, setCancellingHold] = useState(false);
  const promptedSignIn = useRef(false);

  useTripInventorySocket(getTripSocketId(trip), (payload: any) => {
    setTrip(previous => applyTripInventory(previous, payload));
  }, Boolean(trip));

  useEffect(() => {
    let active = true;
    setLoadingTrip(true);
    loadTrip(operatorSlug, tripSlug)
      .then(async found => {
        if (found?.tour_id && found?.departure_id) {
          const inventory = await getDepartureAvailability(found.departure_id);
          const price = inventory?.price_inr != null ? Number(inventory.price_inr) : found.price;
          const totalSeats = inventory?.total_seats != null ? Number(inventory.total_seats) : found.total_seats;
          const bookedSeats = inventory?.booked_seats != null ? Number(inventory.booked_seats) : (found.booked_seats ?? found.member_count ?? 0);
          const sDate = inventory?.start_date ? new Date(inventory.start_date).toISOString().split("T")[0] : found.start_date;
          const eDate = inventory?.end_date ? new Date(inventory.end_date).toISOString().split("T")[0] : found.end_date;
          found = {
            ...found,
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
            booking_status: inventory.status,
            joining_open: ["OPEN", "SOLD_OUT"].includes(inventory.status),
            held_seats: inventory.held_seats,
            availability_status: inventory.availability_status,
          };
        }
        if (active) setTrip(found);
      })
      .catch(() => { if (active) setTrip(null); })
      .finally(() => { if (active) setLoadingTrip(false); });
    return () => { active = false; };
  }, [operatorSlug, tripSlug]);

  useEffect(() => {
    if (!user?.user_id || !trip?.departure_id) {
      setPendingSession(null);
      return;
    }
    let active = true;
    recoverTourDepartureCheckout(trip.departure_id)
      .then(res => {
        if (!active) return;
        if (res?.state === "CONFIRMED") {
          setConfirmedBooking(toConfirmedBooking(res, trip, user));
        } else if (res?.booking_id && res?.state !== "EXPIRED" && res?.state !== "CANCELLED" && res?.state !== "NONE") {
          setPendingSession(res);
        } else {
          setPendingSession(null);
        }
      })
      .catch(() => {
        if (active) setPendingSession(null);
      });
    return () => { active = false; };
  }, [user?.user_id, trip?.departure_id]);

  const handleReleaseSeats = async () => {
    if (!trip?.departure_id) return;
    setCancellingHold(true);
    try {
      await cancelTourDepartureCheckout(trip.departure_id);
      toast.success("Held seats released. You can now select your seats again.");
      setPendingSession(null);
      const inventory = await getDepartureAvailability(trip.departure_id);
      setTrip(prev => {
        if (!prev) return prev;
        const price = inventory?.price_inr != null ? Number(inventory.price_inr) : prev.price;
        const totalSeats = inventory?.total_seats != null ? Number(inventory.total_seats) : prev.total_seats;
        const bookedSeats = inventory?.booked_seats != null ? Number(inventory.booked_seats) : (prev.booked_seats ?? prev.member_count ?? 0);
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
          booking_status: inventory.status,
          joining_open: ["OPEN", "SOLD_OUT"].includes(inventory.status),
          held_seats: inventory.held_seats,
          availability_status: inventory.availability_status,
        };
      });
    } catch {
      toast.error("Failed to release held seats. Please try refreshing.");
    } finally {
      setCancellingHold(false);
    }
  };

  useEffect(() => { setConfirmedBooking(null); }, [operatorSlug, tripSlug, user?.user_id]);

  const returnTo = getSafeRedirect(from, trip ? getPublicTripUrl(trip) : "/trips");
  const goBack = async () => {
    if (trip?.departure_id && user?.user_id && !confirmedBooking) {
      try {
        await cancelTourDepartureCheckout(trip.departure_id);
      } catch { }
    }
    navigate(returnTo);
  };

  useEffect(() => {
    if (authLoading || user?.user_id || promptedSignIn.current) return;
    promptedSignIn.current = true;
    openAuthModal({ intent: "BOOK_TRIP" });
  }, [authLoading, user?.user_id, openAuthModal]);

  useEffect(() => {
    if (!bookingId || !user?.user_id || !trip) return;
    let active = true;
    setConfirmationError(false);
    // URL IDs never establish confirmation: reload only the current user's server bookings.
    Promise.allSettled([getMyAgencyBookings(), getMyTourBookings()]).then(([agency, tours]) => {
      if (!active) return;
      const rows = mergeMyBookings(agency.status === "fulfilled" ? agency.value : [], tours.status === "fulfilled" ? tours.value : []);
      const tripIds = [trip.trip_id, trip.tour_id, trip.slug, trip.public_trip_id, tripSlug].filter(Boolean);
      const booking = rows.find((row: any) => (row.booking_id === bookingId || row.order_id === bookingId)
        && tripIds.includes(row.tour_id || row.trip_id) && isConfirmedBooking(row));
      if (booking) {
        const raw = tours.status === "fulfilled" && Array.isArray(tours.value)
          ? tours.value.find((row: any) => row.booking_id === booking.booking_id && row.can_view_ticket !== false) : null;
        setConfirmedBooking({ ...booking, tickets: raw?.tickets || [] });
      }
      else setConfirmationError(true);
    });
    return () => { active = false; };
  }, [bookingId, user?.user_id, trip?.trip_id, tripSlug]);

  if (loadingTrip || authLoading) {
    return (
      <PageFrame onBack={goBack} wide>
        <TripBookingFormSkeleton />
      </PageFrame>
    );
  }

  if (!trip) {
    return (
      <PageFrame onBack={() => navigate("/trips")}>
        <div className="py-12 text-center space-y-3">
          <h1 className="text-2xl font-bold font-display text-foreground">Trip not found</h1>
          <p className="text-sm text-muted-foreground">This departure is no longer available to book.</p>
          <Button onClick={() => navigate("/trips")}>Browse active trips</Button>
        </div>
      </PageFrame>
    );
  }

  const hasUserHold = Boolean(pendingSession?.booking_id);
  const seatsLeft = isTripCompleted(trip) ? 0 : getSeatsLeft(trip);
  const isTemporarilyHeld = (trip as any)?.availability_status === "TEMPORARILY_HELD" || ((trip as any)?.held_seats || 0) > 0;
  const administrativelyClosed = ["CLOSED", "CANCELLED", "COMPLETED"].includes(String(trip.booking_status).toUpperCase());
  // A backend-recovered checkout owns its held seats even when discovery is SOLD_OUT.
  const bookingOpen = !administrativelyClosed && !isTripCompleted(trip) && (hasUserHold || (
    isOnlineBookingEnabled(trip) && trip.joining_open !== false && seatsLeft !== 0
  ));
  const handleBookingSuccess = (verifyRes: any) => {
    if (!isConfirmedBooking(verifyRes)) {
      toast.info("Payment confirmation is pending. Please check My Bookings.");
      navigate("/user/my-bookings", { replace: true });
      return;
    }
    const booking = toConfirmedBooking(verifyRes, trip, user);
    setConfirmedBooking(booking);
    rememberConfirmedBooking(trip, booking, [tripSlug]);
    const id = booking.booking_id || booking.order_id;
    if (id) {
      const next = new URLSearchParams(searchParams);
      next.set("booking_id", id);
      setSearchParams(next, { replace: true });
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (user?.user_id && (confirmedBooking || bookingId)) {
    return (
      <PageFrame onBack={goBack} wide>
        {confirmedBooking ? (
          <TripBookingConfirmation booking={confirmedBooking} trip={trip}
            onViewBookings={() => navigate("/user/my-bookings")}
            onBackToTrip={goBack} />
        ) : confirmationError ? (
          <div role="status" className="rounded-mgt-panel border border-border bg-card p-mgt-06 space-y-3">
            <h1 className="text-xl font-bold">Checking your booking</h1>
            <p className="text-muted-foreground">We couldn’t confirm this booking here. Check My Bookings before starting another payment.</p>
            <Button variant="primary" onClick={() => navigate("/user/my-bookings")}>View My Bookings</Button>
          </div>
        ) : <TripBookingFormSkeleton />}
      </PageFrame>
    );
  }

  const canBook = Boolean(user?.user_id) && bookingOpen;

  return (
    <PageFrame onBack={goBack} wide={canBook}>
      <h1 className={canBook ? "sr-only" : "text-2xl font-bold font-display text-foreground"}>
        Book {trip.title || trip.name}
      </h1>

      {!user?.user_id ? (
        <div className="p-6 rounded-3xl border border-border bg-card text-center space-y-3">
          <Lock className="w-6 h-6 text-primary mx-auto" />
          <p className="text-sm font-semibold text-foreground">Sign in to book this trip</p>
          <p className="text-xs text-muted-foreground">Your seats and boarding pass are saved to your account.</p>
          <Button onClick={() => openAuthModal({ intent: "BOOK_TRIP" })}>Sign in to continue</Button>
        </div>
      ) : !bookingOpen ? (
        <div className="p-6 sm:p-8 rounded-3xl border border-border bg-card text-center space-y-4 max-w-lg mx-auto">
          <div className="w-12 h-12 rounded-full bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <p className="text-lg font-bold font-display text-foreground">{seatsLeft === 0 ? "All Seats Booked" : "Online booking isn't open for this departure"}</p>
            <p className="text-sm text-muted-foreground">{seatsLeft === 0 ? "This departure is fully booked. Please choose another departure date." : "This departure is closed. Please choose another departure date."}</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2 justify-center pt-2">
            <Button disabled className="opacity-60 cursor-not-allowed">
              {seatsLeft === 0 ? "All Seats Booked" : "Bookings Closed"}
            </Button>
            <Button variant="outline" onClick={goBack}>View other available departure dates</Button>
          </div>
          {user?.user_id && isTemporarilyHeld && (
            <button
              type="button"
              disabled={cancellingHold}
              onClick={handleReleaseSeats}
              className="text-xs text-muted-foreground hover:text-foreground underline underline-offset-4 block mx-auto pt-1"
            >
              {cancellingHold ? "Releasing hold…" : "Release my held seats if I was checking out"}
            </button>
          )}
        </div>
      ) : (
        <TripBookingForm
          trip={trip}
          user={user}
          initialPendingSession={pendingSession}
          onCancel={goBack}
          onBookingSuccess={handleBookingSuccess}
        />
      )}
    </PageFrame>
  );
}
