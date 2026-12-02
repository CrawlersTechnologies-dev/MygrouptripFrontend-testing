import React, { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AlertCircle, Clock, Star, ShieldCheck, Minus, Plus } from "lucide-react";
import { formatDisplayDate } from "@/lib/utils";
import { toast } from "sonner";
import { CHECKOUT_MESSAGES, cleanupCashfreeElements, isResumable, loadCashfreeScript, openCheckoutAndConfirm, resumableCheckout } from "@/utils/loadCashfree";
import {
  createAgencyTripOrder,
  verifyAgencyTripPayment,
  createTourCheckoutSession,
  verifyTourBookingPayment,
  getPricingRules,
  getDepartureAvailability,
  recoverTourBooking,
  cancelTourBookingCheckout,
  cancelTourDepartureCheckout,
} from "@/lib/api";
import { getSeatsLeft } from "@/lib/agencyTrip";

import { isConfirmedBooking } from "@/lib/paymentConfirmation";
import { bookingUnitPrice } from "@/lib/bookingPrice";
import PaymentFailedPanel from "./PaymentFailedPanel";
import BookingSteps from "./BookingSteps";

const MAX_SEATS_PER_BOOKING = 10;
const FAILURE_COPY = {
  not_paid: { title: "Payment not completed", action: "Try payment again" },
  unavailable: { title: "Payment window didn't open", action: "Try again" },
} as const;
type FailureOutcome = keyof typeof FAILURE_COPY;

interface PricingRules {
  show_gst_to_user: boolean;
  gst_rate: number;
  gst_invoice_mode: "INCLUSIVE" | "EXCLUSIVE";
}

interface PassengerDetails {
  name: string;
  email: string;
  phone: string;
}

export interface TripBookingFormProps {
  trip: any;
  user?: any;
  initialPendingSession?: any;
  onCancel: () => void;
  onBookingSuccess?: (verifyRes: any) => void;
}

export default function TripBookingForm({
  trip,
  user = null,
  initialPendingSession = null,
  onBookingSuccess,
  onCancel,
}: TripBookingFormProps) {
  const submissionRef = useRef(false);

  const [seats, setSeats] = useState(1);
  const [passengerName, setPassengerName] = useState<string>(user?.name || "");
  const [passengerEmail, setPassengerEmail] = useState<string>(user?.email || "");
  const [passengerPhone, setPassengerPhone] = useState<string>(user?.phone || "");
  const [loading, setLoading] = useState(false);
  const [isGatewayOpen, setIsGatewayOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checkout, setCheckout] = useState<any>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [failure, setFailure] = useState<{ outcome: FailureOutcome; attempt: number } | null>(null);
  const [cancellingHold, setCancellingHold] = useState(false);
  const resuming = isResumable(checkout);
  const isDeparture = Boolean(trip.tour_id && trip.departure_id);
  const [inventory, setInventory] = useState<any>(null);
  const [inventoryError, setInventoryError] = useState(false);

  useEffect(() => {
    if (initialPendingSession && isDeparture) {
      if (initialPendingSession.seats_count) {
        setSeats(initialPendingSession.seats_count);
      }
      setCheckout({
        ...resumableCheckout({
          paymentSessionId: initialPendingSession.payment_session_id,
          mode: initialPendingSession.cashfree_env,
          expiresAt: initialPendingSession.expires_at,
          verify: () => verifyTourBookingPayment(initialPendingSession.booking_id, {
            attendees: [{ name: (user?.name || "").trim(), email: (user?.email || "").trim(), phone: (user?.phone || "").trim() }]
          }),
        }),
        bookingId: initialPendingSession.booking_id,
      });
      setNotice("You have an active booking on hold. You can resume payment or release these seats.");
    }
  }, [initialPendingSession, isDeparture, user?.name, user?.email, user?.phone]);

  const handleCancelHoldAndRestart = async () => {
    setCancellingHold(true);
    try {
      if (checkout?.bookingId) {
        await cancelTourBookingCheckout(checkout.bookingId).catch(() => { });
      } else if (isDeparture && trip.departure_id) {
        await cancelTourDepartureCheckout(trip.departure_id).catch(() => { });
      }
      if (isDeparture && trip.departure_id) {
        const latest = await getDepartureAvailability(trip.departure_id);
        setInventory(latest);
      }
      setCheckout(null);
      setFailure(null);
      setNotice(null);
      setError(null);
      toast.success("Held seats released. You can now select your seats again.");
    } catch {
      setCheckout(null);
      setFailure(null);
      setNotice(null);
      setError(null);
    } finally {
      setCancellingHold(false);
    }
  };

  useEffect(() => {
    if (!isDeparture || checkout) return;
    let active = true;
    const refresh = async () => {
      try {
        const latest = await getDepartureAvailability(trip.departure_id);
        if (active) { setInventory(latest); setInventoryError(false); }
      } catch { if (active) setInventoryError(true); }
    };
    void refresh();
    const timer = setInterval(refresh, 15000);
    window.addEventListener("focus", refresh);
    return () => { active = false; clearInterval(timer); window.removeEventListener("focus", refresh); };
  }, [isDeparture, trip.departure_id, checkout]);

  useEffect(() => {
    loadCashfreeScript();
  }, []);

  useEffect(() => {
    if (!checkout || isGatewayOpen) return undefined;
    const timer = setTimeout(() => {
      setCheckout(null);
      setFailure(null);
    }, Math.max(0, checkout.expiresAt - Date.now()));
    return () => clearTimeout(timer);
  }, [checkout, isGatewayOpen]);
  const [pricingRules, setPricingRules] = useState<PricingRules>({
    show_gst_to_user: false,
    gst_rate: 0,
    gst_invoice_mode: "INCLUSIVE",
  });

  useEffect(() => {
    let active = true;
    getPricingRules()
      .then((rules) => {
        if (active && rules) {
          setPricingRules({
            show_gst_to_user: Boolean(rules.show_gst_to_user),
            gst_rate: Number(rules.gst_rate) || 0,
            gst_invoice_mode: rules.gst_invoice_mode === "EXCLUSIVE" ? "EXCLUSIVE" : "INCLUSIVE",
          });
        }
      })
      .catch(() => { });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (user) {
      if (!passengerName) setPassengerName(user.name || "");
      if (!passengerEmail) setPassengerEmail(user.email || "");
      if (!passengerPhone) setPassengerPhone(user.phone || "");
    }
  }, [user]);

  const seatsLeft = inventory ? inventory.available_seats : getSeatsLeft(trip);
  const inventoryBlocked = !resuming && isDeparture && (inventoryError || !inventory ||
    !["OPEN", "SOLD_OUT"].includes(inventory.status) || inventory.available_seats < seats);
  const maxAvailable = Math.max(1, Math.min(MAX_SEATS_PER_BOOKING, seatsLeft ?? MAX_SEATS_PER_BOOKING));

  const unitPrice = (inventory && Number(inventory.price_inr) >= 0 ? Number(inventory.price_inr) : null) ?? bookingUnitPrice(trip);
  const priceAvailable = unitPrice !== null && (!(trip.tour_id && trip.departure_id) || unitPrice >= 0);
  const subtotal = (unitPrice ?? 0) * seats;

  let gstAmount = 0;
  let baseAmount = subtotal;
  let totalAmount = subtotal;

  if (pricingRules.show_gst_to_user && pricingRules.gst_rate > 0) {
    // B24: work in whole paise with the same half-up rounding as the server quote.
    const subtotalPaise = Math.round(subtotal * 100);
    const rateBp = Math.round(pricingRules.gst_rate * 100);
    if (pricingRules.gst_invoice_mode === "EXCLUSIVE") {
      const gstPaise = Math.floor((subtotalPaise * rateBp + 5000) / 10000);
      gstAmount = gstPaise / 100;
      totalAmount = (subtotalPaise + gstPaise) / 100;
    } else {
      // INCLUSIVE: the subtotal already contains GST, so extract it rather than taking rate% of it.
      const basePaise = Math.round((subtotalPaise * 10000) / (10000 + rateBp));
      baseAmount = basePaise / 100;
      gstAmount = (subtotalPaise - basePaise) / 100;
      totalAmount = subtotal;
    }
  }

  const formatPrice = (amount: number | string | null | undefined) => {
    if (amount == null || isNaN(Number(amount))) return "0";
    const num = Number(amount);
    if (num > 0 && num < 1) return num.toFixed(2);
    if (num % 1 !== 0 && num < 100) return num.toFixed(2);
    return Math.round(num).toLocaleString("en-IN");
  };

  const agencyName = trip.host_display_name || trip.agency_name || trip.host_profile?.display_name || "Travel Agency";

  const handleIncrement = () => {
    if (seats < maxAvailable) {
      if (checkout) {
        setCheckout(null);
        setFailure(null);
        setNotice(null);
        setError(null);
      }
      setSeats((s) => s + 1);
    }
  };

  const handleDecrement = () => {
    if (seats > 1) {
      if (checkout) {
        setCheckout(null);
        setFailure(null);
        setNotice(null);
        setError(null);
      }
      setSeats((s) => s - 1);
    }
  };

  const handleNameChange = (val: string) => {
    if (checkout) {
      setCheckout(null);
      setFailure(null);
    }
    setPassengerName(val);
  };

  const handleEmailChange = (val: string) => {
    if (checkout) {
      setCheckout(null);
      setFailure(null);
    }
    setPassengerEmail(val);
  };

  const handlePhoneChange = (val: string) => {
    if (checkout) {
      setCheckout(null);
      setFailure(null);
    }
    setPassengerPhone(val);
  };

  const apiErrorMessage = (err: any, fallback: string): string =>
    err?.response?.data?.detail || err?.response?.data?.message || err?.message || fallback;

  const finishBooking = (verifyRes: any) => {
    setCheckout(null);
    setNotice(null);
    if (onBookingSuccess) onBookingSuccess({
      ...verifyRes,
      seats: verifyRes.seats ?? verifyRes.seats_confirmed ?? seats,
      amount_paid: verifyRes.amount_paid ?? verifyRes.total_price_inr ?? totalAmount,
      passenger_details: { name: passengerName.trim(), email: passengerEmail.trim(), phone: passengerPhone.trim() },
    });
  };

  const settleCheckout = ({ outcome, result }: { outcome: string; result?: any }) => {
    if (outcome === "confirmed") return finishBooking(result);
    if (outcome === "redirecting") return;
    if (outcome in FAILURE_COPY) {
      setFailure({ outcome: outcome as FailureOutcome, attempt: Date.now() });
      return;
    }
    setNotice((CHECKOUT_MESSAGES as Record<string, string>)[outcome]);
  };

  // The order is kept before checkout opens, so any later click resumes it instead of creating a second order.
  const runCheckout = async (pending: any) => {
    setCheckout(pending);
    setNotice(null);
    setFailure(null);
    setIsGatewayOpen(true);
    try {
      settleCheckout(await openCheckoutAndConfirm(pending));
    } finally {
      setIsGatewayOpen(false);
    }
  };

  const handleDismissGateway = () => {
    cleanupCashfreeElements();
    setIsGatewayOpen(false);
    setLoading(false);
    submissionRef.current = false;
    setFailure({ outcome: "not_paid", attempt: Date.now() });
    toast.info("Payment window closed. You can select another payment method or resume your held booking.");
  };

  useEffect(() => {
    if (!isGatewayOpen) return undefined;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        handleDismissGateway();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isGatewayOpen]);

  // Tour packages: seats are held and paid on a specific departure via /tours; the server picks the gateway.
  const handleTourCheckout = async (attendee: PassengerDetails) => {
    const latest = await getDepartureAvailability(trip.departure_id);
    setInventory(latest);
    if (!["OPEN", "SOLD_OUT"].includes(latest.status) || latest.available_seats < seats) {
      throw new Error("Sorry, these seats are no longer available. Please select another departure.");
    }
    const session = await createTourCheckoutSession(trip.departure_id, seats, null, Math.round(totalAmount * 100));

    // Direct confirmation for zero-amount / free tour departure (bypasses payment gateway)
    if (session.is_free || session.status === "CONFIRMED" || session.state === "CONFIRMED" || Number(session.total_price_paise) === 0) {
      finishBooking(session);
      return;
    }

    if (!Number.isSafeInteger(Number(session.total_price_paise)) || Number(session.total_price_paise) !== Math.round(totalAmount * 100) || Number(session.total_price_paise) <= 0) {
      throw new Error("The price changed or is unavailable. Please refresh and review the amount before paying.");
    }
    if (session.payment_provider !== "cashfree" || !session.payment_session_id) {
      throw new Error("Cashfree checkout is unavailable. Please refresh and try again.");
    }
    await runCheckout({
      ...resumableCheckout({
        paymentSessionId: session.payment_session_id,
        mode: session.cashfree_env,
        expiresAt: session.expires_at,
        verify: () => verifyTourBookingPayment(session.booking_id, { attendees: [attendee] }),
      }), bookingId: session.booking_id
    });
  };

  const handleInitiatePayment = async () => {
    if (submissionRef.current) return;
    if (Number(totalAmount) <= 0) {
      // Free bookings never resume stale payment sessions; clean slate confirmation
      if (checkout) {
        setCheckout(null);
        setFailure(null);
        setNotice(null);
      }
    } else if (resuming) {
      submissionRef.current = true;
      setLoading(true);
      setError(null);
      try {
        if (isDeparture) {
          const recovered = await recoverTourBooking(checkout.bookingId);
          if (recovered.state === "CONFIRMED") { finishBooking(recovered); return; }
          if (!recovered.retry_allowed) {
            setCheckout(null);
            setFailure(null);
            setNotice(null);
            await handleTourCheckout({
              name: passengerName.trim(),
              email: passengerEmail.trim(),
              phone: passengerPhone.trim(),
            });
            return;
          }
        }
        await runCheckout(checkout);
      } catch (err) {
        setError(apiErrorMessage(err, CHECKOUT_MESSAGES.unavailable));
      } finally {
        setLoading(false);
        submissionRef.current = false;
      }
      return;
    }
    if (inventoryBlocked) {
      setError("Sorry, these seats are no longer available. Please select another departure.");
      return;
    }
    if (!priceAvailable) {
      setError("The booking price is unavailable. Please refresh or contact the operator. No payment has been started.");
      return;
    }
    if (!passengerName.trim()) {
      toast.error("Please enter traveler's full name");
      return;
    }
    if (!passengerEmail.trim()) {
      toast.error("Please enter traveler's email address");
      return;
    }

    submissionRef.current = true;
    setLoading(true);
    setError(null);
    setFailure(null);

    const passengerDetails: PassengerDetails = {
      name: passengerName.trim(),
      email: passengerEmail.trim(),
      phone: passengerPhone.trim(),
    };

    try {
      if (trip.tour_id && trip.departure_id) {
        await handleTourCheckout(passengerDetails);
        return;
      }

      // Step 1: Create Gateway Order & 10-minute temporary seat hold
      const orderPayload = {
        expected_total_paise: String(Math.round(totalAmount * 100)),
        seats,
        passenger_details: passengerDetails,
      };

      const orderRes = await createAgencyTripOrder(trip.trip_id, orderPayload);
      const quotedPaise = Math.round(totalAmount * 100);
      const returnedAmount = Number(orderRes.amount);
      if (!Number.isFinite(returnedAmount) || Math.round(returnedAmount * 100) !== quotedPaise) {
        throw new Error("The price changed. Please refresh and review the updated amount before paying.");
      }

      // Free trip or 0-amount direct confirmation
      if (orderRes.is_free || orderRes.amount === 0) {
        const verifyRes = await verifyAgencyTripPayment(trip.trip_id, {
          order_id: orderRes.order_id,
          passenger_details: orderPayload.passenger_details,
        });

        if (!isConfirmedBooking(verifyRes)) throw new Error("Payment confirmation is pending. Please check My Bookings.");
        finishBooking(verifyRes);
        return;
      }

      // New checkout uses Cashfree only.
      if (!orderRes.payment_session_id) {
        throw new Error("Cashfree checkout is unavailable. Please refresh and try again.");
      }
      await runCheckout(resumableCheckout({
        paymentSessionId: orderRes.payment_session_id,
        mode: orderRes.cashfree_env,
        expiresAt: orderRes.expires_at,
        verify: () => verifyAgencyTripPayment(trip.trip_id, { order_id: orderRes.order_id }),
      }));
    } catch (err) {
      const errMsg = apiErrorMessage(err, "Unable to reserve seats. Please try again.");
      if (isDeparture && (err as any)?.response?.status === 409) {
        try { setInventory(await getDepartureAvailability(trip.departure_id)); }
        catch { setInventoryError(true); }
      }
      setError(errMsg);
      toast.error(errMsg);
    } finally {
      submissionRef.current = false;
      setLoading(false);
    }
  };

  const fieldsLocked = loading;
  const activeStep = isGatewayOpen || resuming || failure ? 2 : 1;
  const coverImage = trip.cover_url || trip.cover_image || (Array.isArray(trip.images) ? trip.images[0] : "");
  const departureDate = trip.travel_date || trip.start_date;
  const tripTitle = trip.title || trip.name;

  if (!resuming && inventory && (inventory.available_seats === 0 || !["OPEN", "SOLD_OUT"].includes(inventory.status))) {
    return (
      <div role="status" className="rounded-mgt-panel border border-border bg-card p-mgt-06 space-y-3">
        <h2 className="heading-h4">{inventory.available_seats === 0 ? "All Seats Booked" : "Departure closed"}</h2>
        <p className="body-sm text-muted-foreground">{error || (inventory.available_seats === 0
          ? "This departure is fully booked. Please choose another departure date."
          : "This departure is closed. Please choose another departure date.")}</p>
        <Button variant="outline" onClick={onCancel}>View other available departure dates</Button>
      </div>
    );
  }

  return (
    <section aria-label="Book seats" aria-busy={isGatewayOpen || loading} className="space-y-5">
      {isGatewayOpen && (
        <button
          type="button"
          onClick={handleDismissGateway}
          className="fixed top-4 right-4 z-[2147483648] inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-neutral-900/90 hover:bg-black text-white text-xs font-semibold shadow-2xl backdrop-blur-md transition-all border border-white/20 cursor-pointer"
          aria-label="Close payment modal"
        >
          ✕ Close Payment Window
        </button>
      )}
      <BookingSteps currentStep={activeStep} paymentIncomplete={Boolean(failure)} />

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] gap-5 items-start">
        <div className="space-y-5 min-w-0">
          {failure && (
            <PaymentFailedPanel
              key={failure.attempt}
              title={FAILURE_COPY[failure.outcome].title}
              message={CHECKOUT_MESSAGES[failure.outcome]}
            />
          )}

          {/* Traveler details */}
          <div className="p-5 sm:p-6 rounded-3xl border border-border bg-card space-y-5">
            <div className="space-y-1">
              <h2 className="text-lg font-bold text-foreground">Enter traveler details</h2>
              <p className="text-xs text-muted-foreground">Use accurate details. They appear on your booking confirmation and are checked at the boarding point.</p>
            </div>

            <div className="p-4 sm:p-5 rounded-2xl bg-secondary/40 border border-border/70 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-9 h-9 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0">
                    <Star className="w-4 h-4 fill-current" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-foreground">Lead traveler details</p>
                    <p className="text-[11px] text-muted-foreground">All booking updates are sent to this traveler.</p>
                  </div>
                </div>
                <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-primary/10 text-primary shrink-0">
                  {seats > 1 ? `Lead of ${seats}` : "Traveler 1 of 1"}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5 sm:col-span-2">
                  <label htmlFor="booking-name" className="text-xs font-semibold text-foreground">Full name *</label>
                  <Input
                    id="booking-name"
                    placeholder="Full name"
                    autoComplete="name"
                    value={passengerName}
                    onChange={(e) => handleNameChange(e.target.value)}
                    className="rounded-xl text-sm h-11 border-border bg-card"
                    disabled={fieldsLocked}
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="booking-email" className="text-xs font-semibold text-foreground">Email *</label>
                  <Input
                    id="booking-email"
                    type="email"
                    placeholder="Enter your email"
                    autoComplete="email"
                    value={passengerEmail}
                    onChange={(e) => handleEmailChange(e.target.value)}
                    className="rounded-xl text-sm h-11 border-border bg-card"
                    disabled={fieldsLocked}
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="booking-phone" className="text-xs font-semibold text-foreground">Phone number (WhatsApp)</label>
                  <Input
                    id="booking-phone"
                    type="tel"
                    placeholder="+91 98765 43210"
                    autoComplete="tel"
                    value={passengerPhone}
                    onChange={(e) => handlePhoneChange(e.target.value)}
                    className="rounded-xl text-sm h-11 border-border bg-card"
                    disabled={fieldsLocked}
                  />
                </div>
              </div>
            </div>
          </div>

        </div>

        {/* Summary and payment */}
        <aside className="p-4 sm:p-5 rounded-3xl border border-border bg-card space-y-4 lg:sticky lg:top-24 lg:self-start lg:max-h-[calc(100dvh-7rem)] lg:overflow-y-auto" aria-label="Booking summary">
          <div className="relative h-32 rounded-2xl overflow-hidden bg-muted">
            {coverImage ? <img src={coverImage} alt="" className="w-full h-full object-cover" /> : null}
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
            <p className="absolute bottom-3 left-3 right-3 text-sm font-bold text-white line-clamp-2">{tripTitle}</p>
          </div>

          <dl className="space-y-3 text-sm">
            {departureDate && (
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Departure date</dt>
                <dd className="font-semibold text-foreground text-right">{formatDisplayDate(departureDate)}</dd>
              </div>
            )}
            {trip.start_location && (
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Starts from</dt>
                <dd className="font-semibold text-foreground text-right">{trip.start_location}</dd>
              </div>
            )}
          </dl>

          <div className="pt-4 border-t border-border space-y-2">
            <p className="text-sm font-semibold text-foreground">Number of travelers</p>
            <div className="flex items-center justify-between rounded-full bg-secondary p-1">
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                onClick={handleDecrement}
                disabled={seats <= 1 || loading}
                aria-label="Remove a traveler"
              >
                <Minus aria-hidden="true" />
              </Button>
              <span className="font-bold font-display text-base text-foreground" aria-live="polite">{seats}</span>
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                onClick={handleIncrement}
                disabled={seats >= maxAvailable || loading}
                aria-label="Add a traveler"
              >
                <Plus aria-hidden="true" />
              </Button>
            </div>
            <p className="text-[11px] text-muted-foreground">Up to {maxAvailable} seats can be booked in one order.</p>
          </div>

          <div className="pt-4 border-t border-border space-y-2 text-sm">
            <div className="flex justify-between gap-3 text-muted-foreground">
              <span>Package price{seats > 1 && unitPrice !== null ? ` (₹${formatPrice(unitPrice)} × ${seats})` : ""}</span>
              <span>{unitPrice === null ? "Unavailable" : `₹${formatPrice(subtotal)}`}</span>
            </div>
            {pricingRules.show_gst_to_user && pricingRules.gst_rate > 0 && (
              pricingRules.gst_invoice_mode === "EXCLUSIVE" ? (
                <div className="flex justify-between text-muted-foreground">
                  <span>GST ({pricingRules.gst_rate}%)</span>
                  <span>+₹{formatPrice(gstAmount)}</span>
                </div>
              ) : (
                <div className="flex justify-between text-muted-foreground">
                  <span>Includes {pricingRules.gst_rate}% GST</span>
                  <span>₹{formatPrice(gstAmount)}</span>
                </div>
              )
            )}
            <div className="pt-3 border-t border-border flex justify-between items-center">
              <span className="text-base font-bold text-foreground">Total</span>
              <span className="text-lg font-bold font-display text-foreground">
                {priceAvailable ? (Number(totalAmount) <= 0 ? "₹0 (Free)" : `₹${formatPrice(totalAmount)}`) : "Price unavailable"}
              </span>
            </div>
          </div>

          {isDeparture && !resuming && (
            <p role="status" className="body-sm text-muted-foreground">{inventoryError
              ? "Unable to check seat availability. Please refresh and try again."
              : !inventory ? "Checking seat availability…"
                : `${inventory.available_seats} seats remaining`}</p>
          )}
          {error && (
            <div className="p-3 rounded-xl bg-destructive/10 border border-destructive/30 text-destructive text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {notice && (
            <div role="status" className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-400 text-xs flex flex-col gap-2">
              <div className="flex items-start gap-2">
                <Clock className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{notice}</span>
              </div>
              {resuming && (
                <button
                  type="button"
                  disabled={cancellingHold}
                  onClick={handleCancelHoldAndRestart}
                  className="text-xs font-semibold underline underline-offset-2 hover:opacity-80 text-left self-start"
                >
                  {cancellingHold ? "Releasing hold…" : "Release held seats & choose again"}
                </button>
              )}
            </div>
          )}

          <div className="space-y-2">
            <Button
              type="button"
              variant="primary"
              size="lg"
              fullWidth
              onClick={handleInitiatePayment}
              disabled={!priceAvailable || inventoryBlocked}
              loading={loading}
              loadingText={resuming ? "Checking payment…" : "Reserving seats…"}
            >
              {Number(totalAmount) <= 0 && priceAvailable
                ? "Confirm free booking"
                : failure
                  ? FAILURE_COPY[failure.outcome].action
                  : resuming
                    ? "Resume payment"
                    : priceAvailable
                      ? `Pay ₹${totalAmount.toLocaleString()}`
                      : "Price unavailable"}
            </Button>
            {(resuming || failure) && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                fullWidth
                disabled={loading}
                loading={cancellingHold}
                onClick={handleCancelHoldAndRestart}
              >
                Cancel hold & change seat selection
              </Button>
            )}
            <p className="text-[11px] text-muted-foreground flex items-center justify-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> {Number(totalAmount) <= 0 ? "Direct confirmation · No payment needed" : "Secure payment via Cashfree"}
            </p>
          </div>
        </aside>
      </div>
    </section>
  );
}
