import { QRCodeSVG } from "qrcode.react";
import { getEventBookingState } from "@/lib/paymentConfirmation";
import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { getMyEventBookings, cancelPendingBooking, reconcilePaymentOrder } from "@/lib/api";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import {
  Ticket,
  QrCode,
  Calendar,
  MapPin,
  Share2,
  CheckCircle2,
  Clock,
  XCircle,
  Compass,
  ArrowRight,
  Printer,
  Crown,
  Sparkles,
  Navigation,
  Search,
  RefreshCw,
  X,
  Receipt,
  ShieldCheck,
  AlertCircle,
  ExternalLink,
} from "lucide-react";
import { displayOrderReference } from "@/utils/reference";

export default function MyTickets() {
  // App Router: `useSearchParams()` returns the params object directly (it is
  // not a [params, setParams] tuple) and is null until the router is ready.
  const searchParams = useSearchParams();
  const highlightedBookingId = searchParams?.get("booking_id") ?? null;
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState("all"); // Default: All Tickets
  const [searchQuery, setSearchQuery] = useState("");

  const [checkingPayment, setCheckingPayment] = useState(false);
  const [activeQrModal, setActiveQrModal] = useState(null);
  const [activeReceiptModal, setActiveReceiptModal] = useState(null);

  const fetchMyBookings = async (isManualRefresh = false) => {
    try {
      if (isManualRefresh) setRefreshing(true);
      else setLoading(true);

      const data = await getMyEventBookings();
      const list = Array.isArray(data) ? data : data?.bookings || data?.transactions || data?.history || [];
      setBookings(list);

      if (highlightedBookingId) {
        const found = list.find(
          (b) => (b.booking_id || "").toLowerCase() === highlightedBookingId.toLowerCase()
        );
        if (found && getEventBookingState(found) === "confirmed" && found.qr_code_hash) {
          setActiveQrModal(found);
        }
      }

      if (isManualRefresh) {
        toast.success("Booking statuses updated! 🔄");
      }
    } catch {
      toast.error("Failed to load event passes & tickets");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchMyBookings();
  }, [highlightedBookingId]);

  const getNormalizedStatus = getEventBookingState;

  // Calculate relative event start timing
  const getRelativeTimeBadge = (startDateStr) => {
    if (!startDateStr) return null;
    const now = new Date();
    now.setHours(0, 0, 0, 0);

    const eventDate = new Date(startDateStr);
    if (isNaN(eventDate.getTime())) return null;
    eventDate.setHours(0, 0, 0, 0);

    const diffTime = eventDate.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 0) {
      return { label: "⚡ Starts Today", color: "bg-emerald-500/15 text-emerald-600 border-emerald-500/30 font-bold" };
    }
    if (diffDays === 1) {
      return { label: "🌅 Starts Tomorrow", color: "bg-blue-500/15 text-blue-600 border-blue-500/30 font-bold" };
    }
    if (diffDays > 1 && diffDays <= 7) {
      return { label: `📅 In ${diffDays} Days`, color: "bg-primary/15 text-primary border-primary/30 font-bold" };
    }
    if (diffDays < 0) {
      return { label: "✨ Past Event", color: "bg-muted text-muted-foreground border-border/80 font-medium" };
    }
    return { label: `🗓️ ${startDateStr}`, color: "bg-muted/60 text-foreground border-border/80 font-medium" };
  };

  // Filtered lists & counts
  const normalizedBookings = useMemo(() => {
    return bookings.map((b) => ({
      ...b,
      normStatus: getNormalizedStatus(b),
    }));
  }, [bookings]);

  const searchFilteredBookings = useMemo(() => {
    if (!searchQuery.trim()) return normalizedBookings;
    const q = searchQuery.toLowerCase().trim();
    return normalizedBookings.filter(
      (b) =>
        (b.event_title || "").toLowerCase().includes(q) ||
        (b.ticket_name || "").toLowerCase().includes(q) ||
        (b.booking_id || "").toLowerCase().includes(q) ||
        (b.city || "").toLowerCase().includes(q)
    );
  }, [normalizedBookings, searchQuery]);

  const confirmedList = useMemo(
    () => searchFilteredBookings.filter((b) => b.normStatus === "confirmed"),
    [searchFilteredBookings]
  );
  const processingList = useMemo(
    () => searchFilteredBookings.filter((b) => b.normStatus === "processing"),
    [searchFilteredBookings]
  );
  const failedList = useMemo(
    () => searchFilteredBookings.filter((b) => b.normStatus === "failed"),
    [searchFilteredBookings]
  );

  const confirmedCount = useMemo(
    () => normalizedBookings.filter((b) => b.normStatus === "confirmed").length,
    [normalizedBookings]
  );
  const confirmedSeatsCount = useMemo(
    () =>
      normalizedBookings
        .filter((b) => b.normStatus === "confirmed")
        .reduce((sum, b) => sum + (b.ticket_count || 1), 0),
    [normalizedBookings]
  );
  const processingCount = useMemo(
    () => normalizedBookings.filter((b) => b.normStatus === "processing").length,
    [normalizedBookings]
  );
  const failedCount = useMemo(
    () => normalizedBookings.filter((b) => b.normStatus === "failed").length,
    [normalizedBookings]
  );
  const allCount = normalizedBookings.length;

  const currentTabList = useMemo(() => {
    if (activeTab === "confirmed") return confirmedList;
    if (activeTab === "processing") return processingList;
    if (activeTab === "failed") return failedList;
    return searchFilteredBookings;
  }, [activeTab, confirmedList, processingList, failedList, searchFilteredBookings]);

  const checkPaymentStatus = async (booking) => {
    if (checkingPayment) return;
    if (String(booking.refund_status || "").toUpperCase() === "PENDING") { await fetchMyBookings(true); return; }
    const orderId = booking.razorpay_order_id || booking.provider_order_id || booking.order_id;
    if (!orderId) { await fetchMyBookings(true); return; }
    setCheckingPayment(true);
    try {
      const result = await reconcilePaymentOrder(orderId);
      if (result.status === "PAID") toast.success("Payment confirmed. Your ticket status has been refreshed.");
      else toast.info("Payment is not confirmed yet. Please check again before retrying payment.");
    } catch {
      toast.info("We could not confirm this payment yet. Please check again later.");
    } finally {
      await fetchMyBookings();
      setCheckingPayment(false);
    }
  };

  // Handlers
  const handleCancelPending = async (bookingId) => {
    try {
      await cancelPendingBooking(bookingId);
      toast.success("Pending booking cancelled. Order moved to Failed.");
      fetchMyBookings(true);
    } catch {
      toast.error("Failed to cancel pending booking");
    }
  };

  const handlePrintReceipt = () => {
    window.print();
  };

  const handleGetDirections = (b) => {
    const loc = encodeURIComponent(`${b.venue_name || ""} ${b.city || ""}`);
    window.open(`https://www.google.com/maps/search/?api=1&query=${loc}`, "_blank");
  };

  const handleAddToCalendar = (b) => {
    const title = encodeURIComponent(b.event_title);
    const details = encodeURIComponent(`Event Ticket Pass: ${b.ticket_name} (Booking ID: #${b.order_reference || b.booking_reference || b.order_id})`);
    const location = encodeURIComponent(`${b.venue_name || ""}, ${b.city || ""}`);
    const dateStr = (b.start_date || "").replace(/-/g, "");
    const calendarUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&details=${details}&location=${location}&dates=${dateStr}/${dateStr}`;
    window.open(calendarUrl, "_blank");
  };

  const handleShareTicket = async (b) => {
    const shareData = {
      title: b.event_title,
      text: `I'm attending ${b.event_title}! Pass: ${b.ticket_name} (Booking ID: #${b.order_reference || b.booking_reference || b.order_id})`,
      url: window.location.origin + `/user/events/${b.event_id}`,
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch {
        // User cancelled
      }
    } else {
      navigator.clipboard.writeText(shareData.url);
      toast.success("Event ticket link copied to clipboard!");
    }
  };

  const emptyStateMessages = {
    confirmed: {
      title: "No Confirmed Passes Yet",
      description: "You don't have any confirmed tickets yet. Explore active community events and book your entry pass!",
    },
    processing: {
      title: "No Pending Payments",
      description: "No payments are currently being processed. Any pending order verification will appear here.",
    },
    failed: {
      title: "No Failed Bookings",
      description: "No failed bookings. All your transactions are clean and clear!",
    },
    all: {
      title: "No Bookings Found",
      description: "You haven't booked any events yet. Check out upcoming host events and claim your passes!",
    },
  };

  return (
    <div className="min-h-screen bg-white px-4 pb-24 pt-5 font-sans text-slate-900 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">

        {/* Header Section */}
        <div className="flex flex-col justify-between gap-4 rounded-[28px] border border-orange-100 bg-gradient-to-br from-[#FFF3EC] via-white to-white p-6 md:flex-row md:items-center">
          <div className="space-y-1">
            <h1 className="flex items-center gap-3 text-[28px] font-extrabold tracking-[-0.02em] text-slate-900 sm:text-[34px]">
              <div className="grid h-11 w-11 place-items-center rounded-2xl bg-amber-100 text-amber-700">
                <Ticket className="w-6 h-6" />
              </div>
              My event tickets
            </h1>
            <p className="text-sm text-muted-foreground font-medium">
              View and manage your event tickets and booking status.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              onClick={() => fetchMyBookings(true)}
              disabled={refreshing}
              className="rounded-2xl text-xs font-bold gap-1.5 h-11 px-4 border-border/80 hover:bg-muted"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin text-primary" : ""}`} />
              Refresh
            </Button>

            <Link href="/events">
              <Button className="h-11 gap-2 rounded-2xl bg-[#FF5A2C] px-5 text-sm font-extrabold text-white hover:bg-[#E8481C]">
                <Compass className="w-4 h-4" /> Explore Events
              </Button>
            </Link>
          </div>
        </div>

        {/* Search Bar & Filter Chips Controls */}
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">

            {/* Filter Segmented Chips */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0 no-scrollbar">
              {[
                { key: "confirmed", label: "Confirmed", icon: CheckCircle2, count: confirmedCount, badgeColor: "bg-emerald-500/20 text-emerald-600" },
                { key: "processing", label: "Processing", icon: Clock, count: processingCount, badgeColor: "bg-amber-500/20 text-amber-600" },
                { key: "failed", label: "Failed", icon: XCircle, count: failedCount, badgeColor: "bg-red-500/20 text-red-600" },
                { key: "all", label: "All", icon: Ticket, count: allCount, badgeColor: "bg-primary/20 text-primary" },
              ].map((tab) => {
                const Icon = tab.icon;
                const isSelected = activeTab === tab.key;

                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveTab(tab.key)}
                    className={`px-4 py-2.5 rounded-2xl text-xs font-bold flex items-center gap-2 transition-all shrink-0 cursor-pointer ${isSelected
                      ? "bg-primary text-primary-foreground shadow-md ring-2 ring-primary/40"
                      : "bg-card border border-border/80 text-muted-foreground hover:text-foreground hover:bg-muted/40"
                      }`}
                  >
                    <Icon className={`w-4 h-4 ${isSelected ? "text-primary-foreground" : "text-muted-foreground"}`} />
                    <span>{tab.label}</span>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full font-black ${isSelected ? "bg-primary-foreground/20 text-primary-foreground" : tab.badgeColor
                        }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Real-time Ticket Search Bar */}
            <div className="relative flex-1 max-w-xs">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search by event or booking ID..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 pr-8 h-11 text-xs rounded-2xl bg-card border-border/80"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Tickets Grid / List View */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="p-5 rounded-3xl space-y-4 border-border/60 bg-card">
                <Skeleton className="h-44 w-full rounded-2xl" />
                <Skeleton className="h-5 w-3/4 rounded-xl" />
                <Skeleton className="h-4 w-1/2 rounded-xl" />
                <Skeleton className="h-10 w-full rounded-2xl" />
              </Card>
            ))}
          </div>
        ) : currentTabList.length === 0 ? (
          /* Clean Empty State */
          <Card className="p-12 text-center space-y-5 rounded-3xl border-dashed border-border/80 bg-card/60 backdrop-blur-sm">
            <div className="w-16 h-16 rounded-full bg-primary/10 text-primary mx-auto flex items-center justify-center">
              <Ticket className="w-8 h-8" />
            </div>
            <div className="space-y-1 max-w-md mx-auto">
              <h3 className="text-xl font-bold font-display text-foreground">
                {emptyStateMessages[activeTab]?.title}
              </h3>
              <p className="text-xs text-muted-foreground">
                {emptyStateMessages[activeTab]?.description}
              </p>
            </div>
            <Link href="/events">
              <Button className="rounded-2xl font-bold px-6 h-11 bg-primary text-primary-foreground hover:bg-primary/90">
                Explore Events <ArrowRight className="w-4 h-4 ml-1.5" />
              </Button>
            </Link>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {currentTabList.map((b) => {
              const isVip = (b.ticket_name || "").toLowerCase().includes("vip");
              const relativeBadge = getRelativeTimeBadge(b.start_date);

              /* Confirmed Ticket Card */
              if (b.normStatus === "confirmed") {
                return (
                  <Card
                    key={b.booking_id}
                    className={`overflow-hidden rounded-3xl border transition-all flex flex-col justify-between relative shadow-sm hover:shadow-md ${isVip
                      ? "border-amber-400/70 bg-gradient-to-br from-amber-500/10 via-card to-card"
                      : "border-emerald-500/30 bg-card hover:border-emerald-500/60"
                      }`}
                  >
                    {isVip && (
                      <div className="absolute top-0 right-0 bg-gradient-to-l from-amber-500 to-yellow-400 text-black text-[9px] font-black px-3 py-1 rounded-bl-xl tracking-wider flex items-center gap-1 shadow-sm z-10">
                        <Crown className="w-3 h-3 fill-black" /> VIP PASS
                      </div>
                    )}

                    <div className="p-5 space-y-4">
                      {/* Banner Image & Top Badges */}
                      <div className="relative h-40 rounded-2xl overflow-hidden bg-muted">
                        {(() => {
                          const img = b.event_cover || b.cover_thumbnail || b.event?.cover_thumbnail || b.event?.banner_url || "https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?auto=format&fit=crop&w=800&q=80";
                          return <img src={img} alt={b.event_title} className="w-full h-full object-cover" />;
                        })()}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />

                        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between">
                          <Badge className="bg-emerald-500/90 text-white font-bold text-[10px] backdrop-blur-md">
                            🟢 Confirmed
                          </Badge>
                          {relativeBadge && (
                            <Badge className={`text-[10px] backdrop-blur-md ${relativeBadge.color}`}>
                              {relativeBadge.label}
                            </Badge>
                          )}
                        </div>
                      </div>

                      {/* Content Details */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-extrabold text-base text-foreground font-display line-clamp-1">
                            {b.event_title}
                          </h3>
                        </div>

                        <div className="space-y-1 text-xs text-muted-foreground">
                          <div className="flex items-center gap-2">
                            <Calendar className="w-3.5 h-3.5 text-primary shrink-0" />
                            <span>{b.start_date || "Upcoming"} • {b.start_time || "TBA"}</span>
                          </div>
                          <div className="flex items-center gap-2 line-clamp-1">
                            <MapPin className="w-3.5 h-3.5 text-primary shrink-0" />
                            <span>{b.venue_name || b.city || "Online Venue"}</span>
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-2 border-t border-border/50 text-xs">
                          <span className="text-muted-foreground font-medium">Pass Type</span>
                          <span className="font-bold text-foreground">
                            {b.ticket_name} ({b.ticket_count || 1} {(b.ticket_count || 1) > 1 ? "Tickets" : "Ticket"})
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Action Toolbar */}
                    <div className="p-4 bg-muted/20 border-t border-border/60 grid grid-cols-3 gap-2">
                      <Button
                        size="sm"
                        disabled={!b.qr_code_hash}
                        onClick={() => setActiveQrModal(b)}
                        className="rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white gap-1 h-10"
                      >
                        <QrCode className="w-3.5 h-3.5" /> Pass
                      </Button>

                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setActiveReceiptModal(b)}
                        className="rounded-xl text-xs font-bold gap-1 h-10 border-border/80"
                      >
                        <Receipt className="w-3.5 h-3.5 text-primary" /> Receipt
                      </Button>

                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleShareTicket(b)}
                        className="rounded-xl text-xs font-bold gap-1 h-10 border-border/80"
                      >
                        <Share2 className="w-3.5 h-3.5 text-purple-500" /> Share
                      </Button>
                    </div>
                  </Card>
                );
              }

              /* Processing Ticket Card */
              if (b.normStatus === "processing") {
                return (
                  <Card
                    key={b.booking_id}
                    className="overflow-hidden rounded-3xl border border-amber-500/40 bg-amber-500/5 transition-all flex flex-col justify-between shadow-sm"
                  >
                    <div className="p-5 space-y-4">
                      <div className="flex items-center justify-between">
                        <Badge className="bg-amber-500/20 text-amber-600 border-amber-500/40 text-xs font-bold px-3 py-1 flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5" /> {String(b.refund_status || "").toUpperCase() === "PENDING" ? "Refund processing" : "Processing Payment"}
                        </Badge>
                        <span className="font-mono text-[10px] text-muted-foreground">
                          ID: {b.booking_id?.toUpperCase()}
                        </span>
                      </div>

                      <div className="space-y-1">
                        <h3 className="font-extrabold text-base text-foreground font-display line-clamp-1">
                          {b.event_title}
                        </h3>
                        <p className="text-xs text-muted-foreground">{b.ticket_name} ({b.ticket_count || 1} {(b.ticket_count || 1) > 1 ? "Tickets" : "Ticket"})</p>
                      </div>

                      {/* Informational Box */}
                      <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-700 dark:text-amber-300 flex items-start gap-2.5">
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>
                          {String(b.refund_status || "").toUpperCase() === "PENDING" ? "Your refund is awaiting confirmation. Refresh to check its status." : "Your payment is awaiting confirmation. Check its status before retrying payment."}
                        </span>
                      </div>
                    </div>

                    <div className="p-4 bg-muted/20 border-t border-border/60 flex items-center gap-2">
                      <Button
                        onClick={() => checkPaymentStatus(b)}
                        disabled={refreshing || checkingPayment}
                        className="flex-1 rounded-2xl text-xs font-bold h-10 bg-amber-500 text-black hover:bg-amber-400 gap-1.5"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
                        Check payment status
                      </Button>
                      {String(b.refund_status || "").toUpperCase() !== "PENDING" && <Button
                        variant="outline"
                        onClick={() => handleCancelPending(b.booking_id)}
                        className="flex-1 rounded-2xl text-xs font-bold h-10 border-red-500/40 text-red-600 hover:bg-red-500/10 gap-1.5"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Cancel Order
                      </Button>}
                    </div>
                  </Card>
                );
              }

              /* Failed Ticket Card */
              return (
                <Card
                  key={b.booking_id}
                  className="overflow-hidden rounded-3xl border border-red-500/30 bg-card hover:border-red-500/60 transition-all flex flex-col justify-between shadow-sm"
                >
                  <div className="p-5 space-y-4">
                    <div className="flex items-center justify-between">
                      <Badge className="bg-red-500/15 text-red-600 border-red-500/30 text-xs font-bold px-3 py-1 flex items-center gap-1.5">
                        <XCircle className="w-3.5 h-3.5 text-red-600" /> {String(b.payment_status || "").toUpperCase() === "REFUNDED" ? "Refunded" : String(b.status || "").toUpperCase() === "EXPIRED" ? "Booking expired" : String(b.status || "").toUpperCase() === "CANCELLED" ? "Booking cancelled" : "Payment Failed"}
                      </Badge>
                      <span className="font-mono text-[10px] text-muted-foreground">
                        ID: {b.booking_id?.toUpperCase()}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <h3 className="font-extrabold text-base text-foreground font-display line-clamp-1">
                        {b.event_title}
                      </h3>
                      <div className="flex items-center justify-between text-xs text-muted-foreground pt-1">
                        <span className="font-medium">Pass Type</span>
                        <span className="font-semibold text-foreground">{b.ticket_name} ({b.ticket_count || 1} {(b.ticket_count || 1) > 1 ? "Tickets" : "Ticket"})</span>
                      </div>
                    </div>
                  </div>

                  <div className="p-4 bg-muted/20 border-t border-border/60">
                    <Link href={`/events/${b.event_id}`}>
                      <Button
                        className="w-full rounded-2xl text-xs font-bold h-10 bg-red-600 text-white hover:bg-red-700 gap-1.5 shadow-sm"
                      >
                        Try Again <ArrowRight className="w-3.5 h-3.5" />
                      </Button>
                    </Link>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* QR Code Pass Modal */}
      {activeQrModal && getEventBookingState(activeQrModal) === "confirmed" && activeQrModal.qr_code_hash && (
        <Dialog open={Boolean(activeQrModal)} onOpenChange={() => setActiveQrModal(null)}>
          <DialogContent className="max-w-md rounded-3xl p-0 overflow-hidden bg-card border-border">
            <DialogHeader className="p-4 bg-primary text-primary-foreground">
              <DialogTitle className="text-center text-xs font-black tracking-widest uppercase flex items-center justify-center gap-2">
                <Ticket className="w-4 h-4" /> OFFICIAL EVENT ENTRY PASS
              </DialogTitle>
            </DialogHeader>

            <div className="p-6 space-y-5 text-center">
              <div className="space-y-1">
                <Badge className="bg-emerald-500/15 text-emerald-600 border-emerald-500/30 text-xs px-3 py-0.5 font-bold">
                  🟢 Confirmed Entry Pass
                </Badge>
                <h2 className="text-xl font-extrabold font-display text-foreground mt-1">
                  {activeQrModal.event_title}
                </h2>
                <p className="text-xs text-muted-foreground flex items-center justify-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-primary" /> {activeQrModal.start_date} at {activeQrModal.start_time}
                </p>
              </div>

              {/* QR Code Graphic Box */}
              <div className="p-5 rounded-2xl bg-card border border-border/80 shadow-inner max-w-[280px] mx-auto space-y-3">
                <div className="w-44 h-44 mx-auto bg-white rounded-2xl p-2.5 flex items-center justify-center border border-border">
                  <QRCodeSVG value={activeQrModal.qr_code_hash} size={160} title="Event QR Ticket Code" />
                </div>
                <div className="text-[10px] text-muted-foreground font-mono truncate">
                  HASH: {activeQrModal.qr_code_hash}
                </div>
              </div>

              {/* Attendee Details */}
              <div className="space-y-2 text-xs border-t border-border/60 pt-3 text-left">
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground font-medium">Booking ID</span>
                  <span className="font-mono font-bold text-foreground">{displayOrderReference(activeQrModal.order_reference, activeQrModal.booking_reference)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground font-medium">Attendee Name</span>
                  <span className="font-semibold text-foreground">{activeQrModal.participant_name || "Guest"}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground font-medium">Pass Type</span>
                  <span className="font-bold text-primary">{activeQrModal.ticket_name} ({activeQrModal.ticket_count || 1} {(activeQrModal.ticket_count || 1) > 1 ? "Tickets" : "Ticket"})</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground font-medium">Venue</span>
                  <span className="font-semibold text-foreground line-clamp-1">{activeQrModal.venue_name || activeQrModal.city}</span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
                <Button variant="outline" size="sm" onClick={handlePrintReceipt} className="rounded-xl text-xs font-bold gap-1">
                  <Printer className="w-3.5 h-3.5" /> PDF
                </Button>
                <Button variant="outline" size="sm" onClick={() => handleAddToCalendar(activeQrModal)} className="rounded-xl text-xs font-bold gap-1">
                  <Calendar className="w-3.5 h-3.5 text-blue-500" /> Calendar
                </Button>
                <Button variant="outline" size="sm" onClick={() => handleGetDirections(activeQrModal)} className="rounded-xl text-xs font-bold gap-1">
                  <Navigation className="w-3.5 h-3.5 text-emerald-500" /> Map
                </Button>
                <Button variant="outline" size="sm" onClick={() => handleShareTicket(activeQrModal)} className="rounded-xl text-xs font-bold gap-1">
                  <Share2 className="w-3.5 h-3.5 text-purple-500" /> Share
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Official Tax Receipt Modal */}
      {activeReceiptModal && (
        <Dialog open={Boolean(activeReceiptModal)} onOpenChange={() => setActiveReceiptModal(null)}>
          <DialogContent className="max-w-md rounded-3xl p-0 overflow-hidden bg-card border-border">
            <DialogHeader className="p-4 bg-primary text-primary-foreground">
              <DialogTitle className="text-center text-xs font-black tracking-widest uppercase flex items-center justify-center gap-2">
                <ShieldCheck className="w-4 h-4" /> OFFICIAL PAYMENT RECEIPT
              </DialogTitle>
            </DialogHeader>

            <div className="p-6 space-y-4 text-xs">
              <div className="text-center space-y-1 border-b border-border/60 pb-4">
                <span className="text-[10px] text-muted-foreground uppercase font-bold">Total Paid Amount</span>
                <h2 className="text-3xl font-black text-primary font-display">
                  {activeReceiptModal.total_price === 0 ? "₹0 (Free Pass)" : `₹${activeReceiptModal.total_price}`}
                </h2>
                <Badge className="bg-emerald-500/15 text-emerald-600 border-emerald-500/30 font-bold">
                  <CheckCircle2 className="w-3 h-3 mr-1" /> Payment Verified
                </Badge>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between py-1 border-b border-border/40">
                  <span className="text-muted-foreground font-medium">Event</span>
                  <strong className="text-foreground text-right line-clamp-1">{activeReceiptModal.event_title}</strong>
                </div>
                <div className="flex justify-between py-1 border-b border-border/40">
                  <span className="text-muted-foreground font-medium">Pass Type</span>
                  <strong className="text-foreground">{activeReceiptModal.ticket_name} ({activeReceiptModal.ticket_count || 1} Seat)</strong>
                </div>
                <div className="flex justify-between py-1 border-b border-border/40">
                  <span className="text-muted-foreground font-medium">Booking ID</span>
                  <strong className="font-mono text-foreground">{displayOrderReference(activeReceiptModal.order_reference, activeReceiptModal.booking_reference)}</strong>
                </div>
                {activeReceiptModal.razorpay_order_id && (
                  <div className="flex justify-between py-1 border-b border-border/40">
                    <span className="text-muted-foreground font-medium">Payment Order ID</span>
                    <strong className="font-mono text-foreground">{activeReceiptModal.razorpay_order_id}</strong>
                  </div>
                )}
                <div className="flex justify-between py-1 border-b border-border/40">
                  <span className="text-muted-foreground font-medium">Payment Gateway</span>
                  <span className="font-bold text-foreground uppercase">{activeReceiptModal.payment_provider || "Razorpay / Free Pass"}</span>
                </div>
              </div>

              <div className="pt-2">
                <Button onClick={handlePrintReceipt} className="w-full rounded-2xl font-bold gap-2 h-11 bg-primary text-primary-foreground">
                  <Printer className="w-4 h-4" /> Download / Print Official Receipt
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
