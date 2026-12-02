import { QRCodeSVG } from "qrcode.react";
import { CHECKOUT_MESSAGES, confirmPayment, isResumable, loadCashfreeScript, openCheckoutAndConfirm, resumableCheckout } from "@/utils/loadCashfree";
import { isConfirmedBooking } from "@/lib/paymentConfirmation";
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { bookEventTicket, createPaymentOrder, verifyPaymentSignature, getEventDetail } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import useEventInventorySocket from "@/hooks/useEventInventorySocket";
import { toast } from "sonner";
import { Ticket, QrCode, CheckCircle2, ShieldCheck, CreditCard, Sparkles, Loader2, ArrowRight, Crown, Receipt, ExternalLink, Users } from "lucide-react";

export function EventBookingModal({ isOpen, onClose, event, onBookingSuccess }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [selectedTicket, setSelectedTicket] = useState(event?.ticket_types?.[0] || null);
  const [ticketCount, setTicketCount] = useState(1);
  const [participantName, setParticipantName] = useState(user?.name || "");
  const [participantEmail, setParticipantEmail] = useState(user?.email || "");
  const [participantPhone, setParticipantPhone] = useState(user?.phone || user?.phone_number || "");
  const [attendeeNames, setAttendeeNames] = useState([]);
  const [attendeeEmails, setAttendeeEmails] = useState([]);
  const buildAttendeeLists = () => {
    const names = [];
    const emails = [];
    for (let i = 0; i < ticketCount; i++) {
      names.push((attendeeNames[i] || "").trim() || (i === 0 ? participantName.trim() : (user?.name || "").trim()));
      emails.push((attendeeEmails[i] || "").trim() || (i === 0 ? participantEmail.trim() : (user?.email || "").trim()));
    }
    return { attendee_names: names, attendee_emails: emails };
  };
  const hasSavedPhone = Boolean(user?.phone || user?.phone_number);
  const [paymentMethod, setPaymentMethod] = useState("upi");
  const [paymentState, setPaymentState] = useState("form"); // 'form' | 'waiting' | 'unconfirmed' | 'success'
  const [loading, setLoading] = useState(false);
  const [bookingResult, setBookingResult] = useState(null);
  const [checkout, setCheckout] = useState(null);
  const [checkoutOutcome, setCheckoutOutcome] = useState(null);

  useEffect(() => {
    if (isOpen) loadCashfreeScript();
  }, [isOpen]);

  const [savePhone, setSavePhone] = useState(true);

  useEffect(() => {
    if (!checkout || paymentState !== "unconfirmed") return undefined;
    const timer = setTimeout(() => {
      setCheckout(null);
      setPaymentState("form");
      toast.info("Your ticket hold has ended. Check My Tickets before paying again.");
    }, Math.max(0, checkout.expiresAt - Date.now()));
    return () => clearTimeout(timer);
  }, [checkout, paymentState]);

  const tickets = event?.ticket_types || [];
  const activeTicket = selectedTicket || tickets[0];

  useEventInventorySocket(
    event?.event_id,
    (payload) => {
      if (payload && Array.isArray(payload.ticket_types)) {
        const match = payload.ticket_types.find((t) => t.ticket_type_id === activeTicket?.ticket_type_id);
        if (match) {
          const avail = Math.max(0, match.quantity - match.quantity_sold);
          if (avail <= 0) {
            toast.error("Tickets are no longer available");
            setTicketCount(0);
          } else if (ticketCount > avail) {
            setTicketCount(avail);
            toast.info(`Available ticket count updated to ${avail}`);
          }
        }
      }
    },
    isOpen && Boolean(event?.event_id)
  );

  useEffect(() => {
    if (user) {
      if (!participantName) setParticipantName(user.name || "");
      if (!participantEmail) setParticipantEmail(user.email || "");
      if (!participantPhone && (user.phone || user.phone_number)) {
        setParticipantPhone(user.phone || user.phone_number || "");
      }
    }
  }, [user]);

  useEffect(() => {
    if (isOpen && event?.ticket_types?.length) {
      setBookingResult(null);
      // An unfinished checkout for this event is resumed, never replaced by a second order.
      if (isResumable(checkout)) {
        setPaymentState("unconfirmed");
        return;
      }
      setSelectedTicket(event.ticket_types[0]);
      setTicketCount(1);
      setPaymentState("form");
    }
  }, [isOpen, event]);

  if (!event) return null;

  const unitPrice = activeTicket?.price || 0;
  const totalPrice = unitPrice * ticketCount;

  const handleBooking = async (e) => {
    e.preventDefault();
    if (!activeTicket) {
      toast.error("Please select a ticket type");
      return;
    }

    // Mandatory Phone Number Validation
    const cleanPhone = (participantPhone || "").replace(/\D/g, "");
    if (!cleanPhone || cleanPhone.length < 10 || cleanPhone.length > 12) {
      toast.error("Please enter a valid 10-digit mobile phone number");
      return;
    }

    try {
      setLoading(true);

      // Pre-checkout latest API inventory check (Never trust frontend state alone)
      try {
        const latestDetail = await getEventDetail(event.event_id);
        const latestPass = latestDetail.ticket_types?.find(t => t.ticket_type_id === activeTicket.ticket_type_id);
        if (latestPass) {
          const currentAvail = Math.max(0, (latestPass.quantity || 0) - (latestPass.quantity_sold || 0));
          if (currentAvail <= 0) {
            toast.error("Tickets are no longer available");
            setLoading(false);
            return;
          }
          if (ticketCount > currentAvail) {
            toast.error(`Only ${currentAvail} ${currentAvail === 1 ? 'ticket' : 'tickets'} remaining. Please adjust quantity.`);
            setTicketCount(currentAvail);
            setLoading(false);
            return;
          }
        }
      } catch {
        /* fallback to backend validation */
      }

      setPaymentState("waiting");

      // 1. Create Payment Order / Free Pass Order
      const orderRes = await createPaymentOrder(event.event_id, {
        ticket_type_id: activeTicket.ticket_type_id,
        ticket_count: ticketCount,
        participant_name: participantName,
        participant_email: participantEmail,
        participant_phone: participantPhone,
        ...buildAttendeeLists(),
        save_phone_number: !hasSavedPhone ? savePhone : false,
      });

      if (orderRes.free_event === true && isConfirmedBooking(orderRes)) {
        toast.success("Free Pass booked successfully! 🎟️");
        setBookingResult({
          ...orderRes,
          ticket_name: activeTicket?.name || "Standard Pass",
          ticket_count: ticketCount,
          total_price: 0,
        });
        setPaymentState("success");
        if (onBookingSuccess) onBookingSuccess(orderRes);
        if (onClose) onClose();
        return;
      }

      if (orderRes.payment_provider !== "cashfree" || !orderRes.payment_session_id) {
        throw new Error("Cashfree checkout is unavailable. Please refresh and try again.");
      }
      const ticket = { ticket_name: activeTicket.name, ticket_count: ticketCount, total_price: orderRes.amount_in_paise / 100 };
      await runCheckout(resumableCheckout({
        paymentSessionId: orderRes.payment_session_id,
        mode: orderRes.cashfree_env,
        expiresAt: orderRes.expires_at,
        verify: async () => ({ ...(await verifyPaymentSignature(event.event_id, { order_id: orderRes.provider_order_id })), ...ticket }),
      }));
    } catch (err) {
      setPaymentState("form");
      toast.error(err?.response?.data?.detail || err?.message || "Booking could not be started. You have not been charged.");
    } finally {
      setLoading(false);
    }
  };

  const settleCheckout = ({ outcome, result }) => {
    if (outcome === "redirecting") return;
    if (outcome === "confirmed") {
      setCheckout(null);
      setBookingResult(result);
      setPaymentState("success");
      toast.success("Payment confirmed. Your digital pass is ready.");
      onBookingSuccess?.(result);
      return;
    }
    setCheckoutOutcome(outcome);
    setPaymentState("unconfirmed");
  };

  // The order is kept before checkout opens, so retrying resumes it instead of creating a second order.
  const runCheckout = async (pending) => {
    setCheckout(pending);
    setPaymentState("waiting");
    settleCheckout(await openCheckoutAndConfirm(pending));
  };

  const handleResume = async () => {
    if (loading || !isResumable(checkout)) return;
    setLoading(true);
    try {
      await runCheckout(checkout);
    } catch {
      settleCheckout({ outcome: "unavailable" });
    } finally {
      setLoading(false);
    }
  };

  const handleCheckStatus = async () => {
    if (loading || !checkout) return;
    setLoading(true);
    try {
      settleCheckout(await confirmPayment(checkout));
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setBookingResult(null);
    setPaymentState("form");
    setLoading(false);
    if (onClose) onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[500px] max-h-[90dvh] overflow-y-auto p-0 bg-card border-border rounded-2xl">
        {paymentState === "form" ? (
          <div className="p-6 space-y-5">
            <DialogHeader>
              <div className="flex items-center justify-between">
                <Badge variant="outline" className="text-xs px-2.5 py-0.5 border-primary/30 text-primary bg-primary/10">
                  {(totalPrice === 0 || Number(activeTicket?.price || 0) === 0 || event.event_type === "free") ? "Free Registration" : "Paid Ticket"}
                </Badge>
                {/* <div className="text-xs text-muted-foreground font-mono">
                  {event.city ? `📍 ${event.city}` : ""}
                </div> */}
              </div>
              <DialogTitle className="text-xl font-bold font-display mt-2">
                {event.title}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Select your ticket and fill participant details to get instant access.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleBooking} className="space-y-4">
              {/* Ticket Type Selection */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                  <Ticket className="w-3.5 h-3.5 text-primary" /> Select Ticket Type
                </label>
                <div className="space-y-2">
                  {tickets.map((t) => {
                    const isVip = t.name.toLowerCase().includes("vip");
                    const isSelected = activeTicket?.ticket_type_id === t.ticket_type_id;

                    return (
                      <div
                        key={t.ticket_type_id}
                        onClick={() => setSelectedTicket(t)}
                        className={`p-3.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between relative overflow-hidden ${isVip
                          ? isSelected
                            ? "border-amber-400 bg-amber-500/10 shadow-[0_0_20px_rgba(245,158,11,0.25)] ring-2 ring-amber-400"
                            : "border-amber-500/40 bg-amber-500/5 hover:border-amber-400"
                          : isSelected
                            ? "border-primary bg-primary/5 shadow-sm ring-1 ring-primary"
                            : "border-border/60 hover:bg-muted/40"
                          }`}
                      >
                        {isVip && (
                          <div className="absolute top-0 right-0 bg-gradient-to-l from-amber-500 to-yellow-400 text-black text-[9px] font-black px-2 py-0.5 rounded-bl-lg tracking-wider flex items-center gap-1">
                            <Crown className="w-3 h-3" /> VIP PASS
                          </div>
                        )}

                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5">
                            {isVip ? <Crown className="w-4 h-4 text-amber-500 fill-amber-400" /> : <Ticket className="w-4 h-4 text-primary" />}
                            <span className={`text-sm font-extrabold ${isVip ? "text-amber-500" : "text-foreground"}`}>
                              {t.name}
                            </span>
                          </div>
                          {t.description && <div className="text-xs text-muted-foreground">{t.description}</div>}
                          <div className="text-[11px] text-muted-foreground flex items-center gap-1">
                            <Sparkles className="w-3 h-3 text-amber-400" />
                            {t.quantity - t.quantity_sold} seats remaining
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <div className={`text-lg font-black ${isVip ? "text-amber-500" : "text-primary"}`}>
                            {t.price === 0 ? "FREE" : `₹${t.price}`}
                          </div>
                          {isSelected && (
                            <Badge className={`text-[10px] font-extrabold mt-1 ${isVip ? "bg-amber-500 text-black" : "bg-primary text-primary-foreground"}`}>
                              Selected
                            </Badge>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Quantity Selector */}
              {(() => {
                const avail = Math.max(0, (activeTicket?.quantity ?? 10) - (activeTicket?.quantity_sold ?? activeTicket?.booked_count ?? 0));
                const maxPerUser = activeTicket?.max_per_user || 5;
                const maxAllowed = Math.min(maxPerUser, avail);
                const soldOut = avail <= 0;

                return (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between p-3 rounded-xl bg-muted/30 border border-border/40">
                      <span className="text-xs font-medium">Quantity</span>
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          disabled={ticketCount <= 1 || soldOut}
                          onClick={() => setTicketCount(Math.max(1, ticketCount - 1))}
                          className="w-7 h-7 rounded-lg bg-card border flex items-center justify-center text-sm font-bold hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          -
                        </button>
                        <span className="text-sm font-bold w-4 text-center">{soldOut ? 0 : ticketCount}</span>
                        <button
                          type="button"
                          disabled={ticketCount >= maxAllowed || soldOut}
                          onClick={() => setTicketCount(Math.min(maxAllowed, ticketCount + 1))}
                          className="w-7 h-7 rounded-lg bg-card border flex items-center justify-center text-sm font-bold hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          +
                        </button>
                      </div>
                    </div>
                    {avail > 0 && avail < 5 && (
                      <p className="text-[11px] font-bold text-amber-600 dark:text-amber-400 px-1 flex items-center gap-1">
                        ⚠️ Only {avail} {avail === 1 ? "ticket" : "tickets"} available
                      </p>
                    )}
                    {soldOut && (
                      <p className="text-[11px] font-bold text-red-600 dark:text-red-400 px-1 flex items-center gap-1">
                        🚫 Tickets for this pass are completely sold out
                      </p>
                    )}
                  </div>
                );
              })()}

              {/* Per-Attendee Details (multi-ticket bookings) */}
              {ticketCount > 1 && (
                <div className="space-y-2 pt-1">
                  <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-primary" /> Attendee Details (per ticket)
                  </label>
                  {Array.from({ length: ticketCount }).map((_, idx) => (
                    <div key={idx} className="grid grid-cols-[auto_1fr_1fr] gap-2 items-center">
                      <span className="text-[10px] font-bold text-muted-foreground w-4 text-center">#{idx + 1}</span>
                      <Input
                        className="h-9 text-sm rounded-xl"
                        placeholder={`Attendee ${idx + 1} name`}
                        value={attendeeNames[idx] || ""}
                        onChange={(e) =>
                          setAttendeeNames((prev) => {
                            const next = [...prev];
                            next[idx] = e.target.value;
                            return next;
                          })
                        }
                      />
                      <Input
                        className="h-9 text-sm rounded-xl"
                        type="email"
                        placeholder={`Attendee ${idx + 1} email`}
                        value={attendeeEmails[idx] || ""}
                        onChange={(e) =>
                          setAttendeeEmails((prev) => {
                            const next = [...prev];
                            next[idx] = e.target.value;
                            return next;
                          })
                        }
                      />
                    </div>
                  ))}
                </div>
              )}

              {/* Participant Info */}
              <div className="space-y-3 pt-1">
                <div>
                  <label className="text-xs font-semibold text-muted-foreground">Phone Number *</label>
                  <Input
                    required
                    type="tel"
                    placeholder="10-digit mobile number"
                    value={participantPhone}
                    onChange={(e) => setParticipantPhone(e.target.value)}
                    className="h-10 text-sm mt-1 rounded-xl"
                  />
                </div>

                {!hasSavedPhone && (
                  <div className="flex items-center gap-2 pt-1">
                    <input
                      type="checkbox"
                      id="save_phone_checkbox"
                      checked={savePhone}
                      onChange={(e) => setSavePhone(e.target.checked)}
                      className="w-4 h-4 rounded border-border text-primary focus:ring-primary accent-primary cursor-pointer"
                    />
                    <label htmlFor="save_phone_checkbox" className="text-xs font-medium text-muted-foreground cursor-pointer select-none">
                      Save this phone number for future bookings
                    </label>
                  </div>
                )}
              </div>

              {/* Payment Method (If Paid) */}
              {totalPrice > 0 && (
                <div className="space-y-2 pt-2 border-t border-border/40">
                  <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                    <CreditCard className="w-3.5 h-3.5 text-primary" /> Payment Method (Cashfree)
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {["upi", "card", "netbanking"].map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setPaymentMethod(m)}
                        className={`py-2 px-3 rounded-lg border text-xs font-semibold uppercase transition-colors ${paymentMethod === m ? "border-primary bg-primary/10 text-primary" : "border-border hover:bg-muted"
                          }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Price Summary & Submit */}
              <div className="pt-3 border-t border-border/60 flex items-center justify-between">
                <div>
                  <div className="text-[11px] text-muted-foreground">Total Payable</div>
                  <div className="text-xl font-black text-primary">
                    {totalPrice === 0 ? "₹0 (Free)" : `₹${totalPrice}`}
                  </div>
                </div>
                <Button
                  type="submit"
                  disabled={loading || Math.max(0, (activeTicket?.quantity ?? 10) - (activeTicket?.quantity_sold ?? activeTicket?.booked_count ?? 0)) <= 0}
                  className="rounded-xl px-6 bg-primary text-primary-foreground hover:bg-primary/90 min-h-[44px] disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? (
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  ) : Math.max(0, (activeTicket?.quantity ?? 10) - (activeTicket?.quantity_sold ?? activeTicket?.booked_count ?? 0)) <= 0 ? (
                    "Sold Out 🚫"
                  ) : (
                    <>
                      {totalPrice === 0 ? "Book Free Pass" : "Pay & Book Pass"}
                      <ArrowRight className="w-4 h-4 ml-1.5" />
                    </>
                  )}
                </Button>
              </div>
            </form>
          </div>
        ) : paymentState === "waiting" ? (
          /* Waiting for Payment Confirmation Screen */
          <div className="p-8 space-y-4 text-center bg-card">
            <div className="w-16 h-16 rounded-full bg-primary/10 text-primary mx-auto flex items-center justify-center animate-pulse">
              <Loader2 className="w-8 h-8 animate-spin" />
            </div>
            <div className="space-y-1">
              <Badge className="bg-amber-500/15 text-amber-600 border-amber-500/20 text-xs px-3 py-1 font-bold">
                Payment Pending ⏳
              </Badge>
              <h3 className="text-lg font-bold font-display mt-2">Waiting for Payment Confirmation...</h3>
              <p className="text-xs text-muted-foreground max-w-xs mx-auto">
                Complete your payment in the Cashfree window. We confirm it with Cashfree before issuing your pass.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-muted/30 border border-border text-xs space-y-1 text-left">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Event:</span>
                <strong className="text-foreground">{event.title}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Pass:</span>
                <strong className="text-foreground">{activeTicket?.name}</strong>
              </div>
            </div>
          </div>
        ) : paymentState === "unconfirmed" || !bookingResult ? (
          /* Checkout closed or payment not yet confirmed: the same order is resumed, never replaced */
          <div className="p-8 space-y-5 text-center bg-card">
            <div className="w-16 h-16 rounded-full bg-amber-500/10 text-amber-600 mx-auto flex items-center justify-center">
              <ShieldCheck className="w-8 h-8" />
            </div>
            <div className="space-y-1">
              <Badge className="bg-amber-500/15 text-amber-600 border-amber-500/20 text-xs px-3 py-1 font-bold">
                {checkoutOutcome === "attempted" ? "Confirming payment" : "Payment not completed"}
              </Badge>
              <h3 className="text-lg font-bold font-display mt-2">Your pass is not confirmed yet</h3>
              <p role="status" className="text-xs text-muted-foreground max-w-xs mx-auto">
                {CHECKOUT_MESSAGES[checkoutOutcome] || CHECKOUT_MESSAGES.not_paid}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-2 pt-2">
              <Button variant="outline" onClick={handleCheckStatus} disabled={loading || !checkout} className="flex-1 rounded-xl font-bold">
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Check payment status"}
              </Button>
              <Button onClick={handleResume} disabled={loading || !isResumable(checkout)} className="flex-1 rounded-xl font-bold">
                Resume payment
              </Button>
            </div>
            <Button variant="ghost" onClick={handleClose} className="w-full rounded-xl text-xs">
              Back to Event
            </Button>
          </div>
        ) : (
          /* Confirmation & QR Pass Screen (Success Popup) */
          <div className="p-6 space-y-5 text-center bg-gradient-to-b from-primary/5 via-card to-card">
            <div className="w-16 h-16 rounded-full bg-emerald-500/15 text-emerald-500 mx-auto flex items-center justify-center border border-emerald-500/30 shadow-md">
              <CheckCircle2 className="w-9 h-9" />
            </div>
            <div className="space-y-1">
              <Badge className="bg-emerald-500/15 text-emerald-600 border-emerald-500/30 text-xs px-3 py-1 font-bold rounded-full">
                🎉 Ticket Pass Confirmed
              </Badge>
              <h3 className="text-xl font-bold font-display tracking-tight mt-2 text-foreground">{event.title}</h3>
              <p className="text-xs text-muted-foreground">
                Payment confirmed. View your entry pass in My Tickets.
              </p>
            </div>

            {/* QR Ticket Pass Box */}
            <div className="p-5 rounded-2xl bg-card border border-border shadow-sm max-w-[340px] mx-auto space-y-4">
              <div className="w-44 h-44 mx-auto bg-white border border-border/80 rounded-2xl p-2.5 flex items-center justify-center shadow-inner">
                {bookingResult.qr_code_hash
                  ? <QRCodeSVG value={bookingResult.qr_code_hash} size={160} title="Event QR Ticket Code" />
                  : <p className="text-xs text-muted-foreground text-center">Your confirmed pass is available in My Tickets.</p>}
              </div>

              <div className="text-left space-y-2 text-xs border-t border-border/60 pt-3">
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground font-medium">Booking ID</span>
                  <span className="font-mono font-bold text-foreground text-xs">#{bookingResult.order_reference || bookingResult.order_id}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground font-medium">Attendee</span>
                  <span className="font-semibold text-foreground">{participantName || user?.name || "Attendee"}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground font-medium font-sans">Pass Type</span>
                  <span className="font-semibold text-foreground">
                    {bookingResult.ticket_name || activeTicket?.name} ({(bookingResult.ticket_count || ticketCount)} {(bookingResult.ticket_count || ticketCount) > 1 ? "Tickets" : "Ticket"})
                  </span>
                </div>
                <div className="flex justify-between items-center pt-1 border-t border-border/40">
                  <span className="text-muted-foreground font-medium">Total Paid</span>
                  <span className="font-extrabold text-primary text-sm">
                    {bookingResult.total_price === 0 ? "₹0 (Free Pass)" : `₹${bookingResult.total_price || totalPrice}`}
                  </span>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="space-y-2 pt-1">
              <Button
                onClick={() => {
                  handleClose();
                  navigate("/user/events/my-tickets");
                }}
                className="w-full rounded-xl min-h-[44px] font-bold bg-primary text-primary-foreground hover:bg-primary/90 flex items-center justify-center gap-2"
              >
                <Receipt className="w-4 h-4" />
                View All My Tickets & Receipts
                <ExternalLink className="w-3.5 h-3.5" />
              </Button>

              <Button
                variant="outline"
                onClick={handleClose}
                className="w-full rounded-xl min-h-[40px] text-xs font-semibold text-muted-foreground hover:text-foreground"
              >
                Close & Back to Event
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
