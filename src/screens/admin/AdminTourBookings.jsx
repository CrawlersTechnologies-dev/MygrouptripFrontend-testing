import React, { useState, useEffect, useCallback, useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { getAdminTourBookings, updateAdminTourBookingStatus, refundAdminTourBooking, getAdminTourReconciliation, reconcileAdminTourBooking, updateAdminTourTicketCheckIn, formatApiError } from "@/lib/api";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import {
  Receipt,
  Search,
  Calendar,
  Users,
  Copy,
  Check,
  ExternalLink,
  Edit,
  Clock,
  Sparkles,
  CheckCircle2,
  XCircle,
  RotateCcw,
  RefreshCw,
  CreditCard,
  ChevronLeft,
  ChevronRight,
  Package,
  Building2,
  Phone,
  Mail,
  MapPin,
  ChevronDown,
  ChevronUp,
  Download,
  Filter,
  DollarSign,
  TrendingUp,
  Landmark,
  ShieldCheck,
  Ticket,
  QrCode,
  UserCheck,
  Hash,
} from "lucide-react";

const inr = (v) => {
  if (v == null) return "—";
  const num = Number(v);
  if (isNaN(num)) return "—";
  return `₹${num.toLocaleString("en-IN", {
    minimumFractionDigits: Number.isInteger(num) ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
};

const day = (v) =>
  v
    ? new Date(v).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    })
    : "—";

const fullDateTime = (v) =>
  v
    ? new Date(v).toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
    : "—";

export default function AdminTourBookings() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTourId = searchParams.get("tour_id") || "all";

  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [tourFilter, setTourFilter] = useState(initialTourId);
  const [sortBy, setSortBy] = useState("newest");
  const [tourOptions, setTourOptions] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [counts, setCounts] = useState({
    total: 0,
    confirmed: 0,
    pending: 0,
    cancelled: 0,
    refunded: 0,
  });
  const [totals, setTotals] = useState({
    gross_inr: 0,
    commission_inr: 0,
    net_inr: 0,
  });

  // Expandable Cards State
  const [expandedIds, setExpandedIds] = useState(new Set());
  const [expandedBookingCardIds, setExpandedBookingCardIds] = useState(new Set());
  const [tripBookingFilters, setTripBookingFilters] = useState({});

  const getTripBookingFilter = (tripKey) => tripBookingFilters[tripKey] || "confirmed";
  const setTripBookingFilter = (tripKey, filter) =>
    setTripBookingFilters((prev) => ({ ...prev, [tripKey]: filter }));

  const toggleBookingCard = (bookingId) => {
    setExpandedBookingCardIds((prev) => {
      const next = new Set(prev);
      if (next.has(bookingId)) {
        next.delete(bookingId);
      } else {
        next.add(bookingId);
      }
      return next;
    });
  };

  const isConfirmedBooking = (b) => {
    const st = String(b?.status || "").toUpperCase();
    return st === "CONFIRMED" || st === "PAID";
  };

  // Edit Status Dialog State
  const [editStatusBooking, setEditStatusBooking] = useState(null);
  const [newStatus, setNewStatus] = useState("");
  const [statusNote, setStatusNote] = useState("");
  const [savingStatus, setSavingStatus] = useState(false);
  const [copiedRef, setCopiedRef] = useState(null);

  const fetchBookings = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getAdminTourBookings({
        search: search.trim() || undefined,
        status: statusFilter !== "all" && statusFilter !== "failed" ? statusFilter : undefined,
        tour_id: tourFilter !== "all" ? tourFilter : undefined,
        page,
        limit: 20,
      });

      setBookings(data?.bookings || []);
      setTotalPages(data?.total_pages || 1);
      setTotalCount(data?.total || 0);
      if (data?.counts) {
        setCounts(data.counts);
      }
      if (data?.totals) {
        setTotals(data.totals);
      }
      if (data?.tour_options) {
        setTourOptions(data.tour_options);
      }
    } catch (err) {
      toast.error(formatApiError(err, "Failed to load tour bookings history"));
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, tourFilter, page]);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  // Sync url param if changed
  useEffect(() => {
    const urlTourId = searchParams.get("tour_id") || "all";
    if (urlTourId !== tourFilter) {
      setTourFilter(urlTourId);
      setPage(1);
    }
  }, [searchParams]);

  // Expand / Collapse Handlers
  const toggleExpand = (id) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };



  // Copy to Clipboard
  const handleCopy = (ref) => {
    if (!ref) return;
    navigator.clipboard.writeText(ref);
    setCopiedRef(ref);
    toast.success(`Copied: ${ref}`);
    setTimeout(() => setCopiedRef(null), 2500);
  };

  // B21: bookings the automatic reconciler could not settle
  const [recon, setRecon] = useState({ count: 0, items: [] });
  const [reconOpen, setReconOpen] = useState(false);
  const [reconcilingId, setReconcilingId] = useState(null);
  const loadReconciliation = useCallback(async () => {
    try {
      setRecon(await getAdminTourReconciliation());
    } catch {
      // Queue is advisory; the ledger still loads without it.
    }
  }, []);
  useEffect(() => { loadReconciliation(); }, [loadReconciliation]);
  const handleReconcile = async (item) => {
    setReconcilingId(item.booking_id);
    try {
      const res = await reconcileAdminTourBooking(item.booking_id);
      toast.success(`${item.booking_reference}: ${res?.state ?? "checked"}`);
      loadReconciliation();
      fetchBookings();
    } catch (err) {
      toast.error(formatApiError(err, "Could not re-check with the gateway"));
    } finally {
      setReconcilingId(null);
    }
  };

  // B19: full gateway refund for a paid online booking
  const [refundingId, setRefundingId] = useState(null);
  const handleRefund = async (booking) => {
    const reason = window.prompt(
      `Refund ${booking.booking_reference} in full to the customer?\nSeats will be released. Enter the reason:`
    );
    if (reason === null) return;
    if (!reason.trim()) {
      toast.error("A reason is required to refund.");
      return;
    }
    setRefundingId(booking.booking_id);
    try {
      await refundAdminTourBooking(booking.booking_id, reason.trim());
      toast.success(`Refund started for ${booking.booking_reference}`);
      fetchBookings();
    } catch (err) {
      toast.error(formatApiError(err, "Refund failed"));
    } finally {
      setRefundingId(null);
    }
  };

  // Update Status
  const handleUpdateStatus = async (e) => {
    e.preventDefault();
    if (!editStatusBooking || !newStatus) return;
    setSavingStatus(true);
    try {
      await updateAdminTourBookingStatus(editStatusBooking.booking_id, {
        status: newStatus,
        note: statusNote || undefined,
      });
      toast.success(`Booking ${editStatusBooking.booking_reference} status updated to ${newStatus}`);
      setEditStatusBooking(null);
      fetchBookings();
    } catch (err) {
      toast.error(formatApiError(err, "Failed to update booking status"));
    } finally {
      setSavingStatus(false);
    }
  };

  // Toggle Ticket Check-In
  const handleToggleCheckIn = async (bookingId, ticketId, currentStatus) => {
    try {
      await updateAdminTourTicketCheckIn(ticketId, !currentStatus);
      toast.success(!currentStatus ? "Passenger checked in successfully" : "Passenger check-in revoked");
      setBookings((prev) =>
        prev.map((b) => {
          if (b.booking_id !== bookingId) return b;
          return {
            ...b,
            tickets: (b.tickets || []).map((t) =>
              t.ticket_id === ticketId
                ? { ...t, checked_in: !currentStatus, checked_in_at: !currentStatus ? new Date().toISOString() : null }
                : t
            ),
          };
        })
      );
    } catch (err) {
      toast.error(formatApiError(err, "Failed to update check-in status"));
    }
  };

  // Export to CSV
  const handleExportCSV = () => {
    if (!bookings || bookings.length === 0) {
      toast.error("No bookings to export");
      return;
    }
    const headers = [
      "Booking Reference",
      "Status",
      "Traveler Name",
      "Traveler Email",
      "Traveler Phone",
      "Tour Title",
      "Operator Name",
      "Departure Date",
      "Seats",
      "Gross Amount (INR)",
      "Platform Fee Rate (%)",
      "Platform Fee Amount (INR)",
      "Net Payable (INR)",
      "Payment Gateway",
      "Payment Reference ID",
      "Paid Date",
      "Created Date",
    ];
    const rows = bookings.map((b) => [
      `"${b.booking_reference || ""}"`,
      `"${b.status || ""}"`,
      `"${b.traveler?.name || ""}"`,
      `"${b.traveler?.email || ""}"`,
      `"${b.traveler?.phone || ""}"`,
      `"${(b.tour?.title || "").replace(/"/g, '""')}"`,
      `"${(b.agency?.display_name || "").replace(/"/g, '""')}"`,
      `"${b.departure?.start_date ? new Date(b.departure.start_date).toLocaleDateString("en-IN") : ""}"`,
      b.seats || 1,
      b.gross_inr ?? 0,
      b.commission_rate ?? 0,
      b.commission_inr ?? 0,
      b.net_payable_inr ?? 0,
      `"${b.payment_provider || ""}"`,
      `"${b.provider_payment_id || ""}"`,
      `"${b.paid_at ? new Date(b.paid_at).toLocaleString("en-IN") : ""}"`,
      `"${b.created_at ? new Date(b.created_at).toLocaleString("en-IN") : ""}"`,
    ]);
    const csvContent =
      "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `tour_bookings_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Bookings exported to CSV successfully");
  };

  // Failed / Expired bookings count
  const failedCount = useMemo(() => {
    if (counts.total != null && counts.confirmed != null && counts.total >= counts.confirmed) {
      return counts.total - counts.confirmed;
    }
    return bookings.filter((b) => !isConfirmedBooking(b)).length;
  }, [counts, bookings]);

  // Sorted Bookings
  const sortedBookings = useMemo(() => {
    let list = [...bookings];
    if (statusFilter === "failed") {
      list = list.filter((b) => !isConfirmedBooking(b));
    }
    if (sortBy === "highest") {
      list.sort((a, b) => (b.gross_inr || 0) - (a.gross_inr || 0));
    } else if (sortBy === "oldest") {
      list.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
    } else if (sortBy === "departure") {
      list.sort((a, b) => {
        const da = a.departure?.start_date ? new Date(a.departure.start_date).getTime() : 0;
        const db = b.departure?.start_date ? new Date(b.departure.start_date).getTime() : 0;
        return da - db;
      });
    } else {
      // default newest
      list.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    }
    return list;
  }, [bookings, sortBy, statusFilter]);

  // Group bookings trip-wise (by departure/tour)
  const tripGroups = useMemo(() => {
    const groups = new Map();

    for (const b of sortedBookings) {
      // Group key: unique per tour package / trip
      const tourId = b.tour?.tour_id || b.tour_id;
      const departureId = b.departure?.departure_id || b.departure_id;
      const tourTitle = b.tour?.title;

      const tripKey = tourId
        ? `tour_${tourId}`
        : (tourTitle
          ? `title_${tourTitle}`
          : (departureId ? `dep_${departureId}` : `booking_${b.booking_id}`));

      if (!groups.has(tripKey)) {
        groups.set(tripKey, {
          tripKey,
          tour_id: tourId,
          departure_id: departureId,
          tour: b.tour,
          agency: b.agency,
          departure: b.departure,
          bookings: [],
          totalGrossInr: 0,
          totalCommissionInr: 0,
          totalNetInr: 0,
          totalSeats: 0,
          confirmedSeats: 0,
          confirmedCount: 0,
          pendingCount: 0,
          cancelledCount: 0,
          refundedCount: 0,
          latestBookingDate: b.created_at,
          commissionRate: b.commission_rate != null ? Number(b.commission_rate) : null,
        });
      }

      const g = groups.get(tripKey);
      g.bookings.push(b);
      const isConfirmed = isConfirmedBooking(b);
      const bSeats = Number(b.seats) || 1;
      const bGross = Number(b.gross_inr) || 0;
      const bComm = Number(b.commission_inr) || 0;
      const bNet = b.net_payable_inr != null ? Number(b.net_payable_inr) : Math.max(0, bGross - bComm);

      // Booked counts & ledger only count confirmed / completed bookings
      if (isConfirmed) {
        g.confirmedCount++;
        g.confirmedSeats += bSeats;
        g.totalGrossInr += bGross;
        g.totalCommissionInr += bComm;
        g.totalNetInr += bNet;
      } else {
        const st = String(b.status || "").toUpperCase();
        if (st === "PENDING_PAYMENT" || st === "PENDING") g.pendingCount++;
        else if (st === "CANCELLED") g.cancelledCount++;
        else if (st === "REFUNDED") g.refundedCount++;
      }
      g.totalSeats += bSeats;

      if (g.commissionRate === null && b.commission_rate != null) {
        g.commissionRate = Number(b.commission_rate);
      }

      if (new Date(b.created_at) > new Date(g.latestBookingDate)) {
        g.latestBookingDate = b.created_at;
      }
    }

    return Array.from(groups.values());
  }, [sortedBookings]);

  // Ledger totals: Ensure truthful financial accounting for real traveler payments (confirmed only)
  const effectiveTotals = useMemo(() => {
    if (bookings.length > 0 && statusFilter === "all") {
      const confirmed = bookings.filter(isConfirmedBooking);
      const gross = confirmed.reduce((sum, b) => sum + (Number(b.gross_inr) || 0), 0);
      const comm = confirmed.reduce((sum, b) => sum + (Number(b.commission_inr) || 0), 0);
      const net = confirmed.reduce(
        (sum, b) =>
          sum +
          (b.net_payable_inr != null
            ? Number(b.net_payable_inr)
            : Math.max(0, (Number(b.gross_inr) || 0) - (Number(b.commission_inr) || 0))),
        0
      );
      return {
        gross_inr: gross,
        commission_inr: comm,
        net_inr: net,
      };
    }
    return totals;
  }, [bookings, statusFilter, totals]);

  const handleExpandAll = () => {
    setExpandedIds(new Set(tripGroups.map((g) => g.tripKey)));
  };

  const handleCollapseAll = () => {
    setExpandedIds(new Set());
  };

  const getStatusBadge = (st) => {
    switch (String(st || "").toUpperCase()) {
      case "CONFIRMED":
      case "PAID":
        return (
          <Badge className="bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 text-xs font-black px-2.5 py-0.5 rounded-lg flex items-center gap-1.5 shadow-2xs">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            Confirmed
          </Badge>
        );
      case "EXPIRED":
        return (
          <Badge className="bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/30 text-xs font-bold px-2 py-0.5 rounded-lg flex items-center gap-1 shadow-2xs">
            <Clock className="w-3 h-3 text-amber-500" /> Expired
          </Badge>
        );
      case "FAILED":
        return (
          <Badge className="bg-rose-500/10 text-rose-700 dark:text-rose-300 border border-rose-500/30 text-xs font-bold px-2 py-0.5 rounded-lg flex items-center gap-1 shadow-2xs">
            <XCircle className="w-3 h-3 text-rose-600" /> Failed
          </Badge>
        );
      case "PENDING_PAYMENT":
      case "PENDING":
        return (
          <Badge className="bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/30 text-xs font-black px-2.5 py-0.5 rounded-lg flex items-center gap-1.5 shadow-2xs">
            <Clock className="w-3.5 h-3.5 text-amber-600" /> Pending Payment
          </Badge>
        );
      case "CANCELLED":
        return (
          <Badge className="bg-rose-500/10 text-rose-700 dark:text-rose-300 border border-rose-500/30 text-xs font-black px-2.5 py-0.5 rounded-lg flex items-center gap-1.5 shadow-2xs">
            <XCircle className="w-3.5 h-3.5 text-rose-600" /> Cancelled
          </Badge>
        );
      case "REFUNDED":
        return (
          <Badge className="bg-blue-500/10 text-blue-700 dark:text-blue-300 border border-blue-500/30 text-xs font-black px-2.5 py-0.5 rounded-lg flex items-center gap-1.5 shadow-2xs">
            <RotateCcw className="w-3.5 h-3.5 text-blue-600" /> Refunded
          </Badge>
        );
      default:
        return (
          <Badge variant="outline" className="text-xs font-bold px-2.5 py-0.5 rounded-lg">
            {st}
          </Badge>
        );
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto font-sans" data-testid="admin-tour-bookings">
      {/* Title & View Switcher Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/60 pb-5">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <Link
              to="/admin/tour-packages"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold text-muted-foreground hover:text-foreground bg-muted/50 hover:bg-muted transition-colors"
            >
              <Package className="w-3.5 h-3.5" /> Tour Packages
            </Link>
            <span className="text-muted-foreground text-xs">/</span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-extrabold text-primary bg-primary/10">
              <Receipt className="w-3.5 h-3.5" /> Booking History Ledger
            </span>
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold font-display tracking-tight flex items-center gap-2 text-foreground">
            <Receipt className="w-7 h-7 text-primary" /> Tour Packages Booking History
          </h1>
          <p className="text-xs md:text-sm text-muted-foreground mt-1">
            Real-time ledger of traveler reservations, departure schedules, seat capacities, platform fees, and payment reconciliations.
          </p>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
          <Badge variant="outline" className="text-xs font-bold px-3 py-1.5">
            {tripGroups.length} {tripGroups.length === 1 ? "Trip Package" : "Trip Packages"} · {counts.confirmed} {counts.confirmed === 1 ? "Booking" : "Bookings"}
          </Badge>
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCSV}
            disabled={loading || bookings.length === 0}
            className="rounded-xl h-8 px-2.5 text-xs font-bold gap-1"
            title="Download CSV export"
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={fetchBookings}
            disabled={loading}
            className="rounded-xl h-8 px-2.5 text-xs font-bold gap-1"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
          </Button>
        </div>
      </div>

      {/* B21: Needs reconciliation queue */}
      {recon.count > 0 && (
        <Card className="p-3.5 rounded-2xl border border-amber-500/40 bg-amber-500/5">
          <button
            type="button"
            onClick={() => setReconOpen((v) => !v)}
            className="w-full flex items-center justify-between text-left"
          >
            <span className="text-sm font-extrabold text-amber-700 dark:text-amber-400">
              {recon.count} {recon.count === 1 ? "booking needs" : "bookings need"} payment reconciliation
            </span>
            <span className="text-xs font-bold text-muted-foreground">{reconOpen ? "Hide" : "Review"}</span>
          </button>
          {reconOpen && (
            <ul className="mt-3 divide-y divide-border">
              {recon.items.map((item) => (
                <li key={`${item.booking_id}-${item.reason}`} className="py-2 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-foreground truncate">
                      {item.booking_reference} · {item.status} · {inr(Number(item.total_price_paise) / 100)}
                    </p>
                    <p className="text-[11px] text-muted-foreground truncate">
                      {item.user?.name || item.user?.email || "Customer"} — {item.reason}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={reconcilingId === item.booking_id}
                    onClick={() => handleReconcile(item)}
                    className="h-7 px-2.5 rounded-xl text-xs font-bold shrink-0"
                  >
                    {reconcilingId === item.booking_id ? "Checking…" : "Re-check gateway"}
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}

      {/* Financial & Booking Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <Card
          onClick={() => { setStatusFilter(statusFilter === "CONFIRMED" ? "all" : "CONFIRMED"); setPage(1); }}
          className={`p-3.5 rounded-2xl border cursor-pointer transition-all ${statusFilter === "CONFIRMED"
            ? "bg-emerald-500/10 border-emerald-500 shadow-xs"
            : "bg-card border-border hover:bg-muted/40"
            }`}
        >
          <div className="flex justify-between items-center text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
            <span>Confirmed</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-xl font-extrabold font-display text-foreground mt-1">{counts.confirmed}</div>
          <div className="text-[10px] text-muted-foreground font-bold mt-0.5">Paid &amp; verified</div>
        </Card>

        <Card
          onClick={() => { setStatusFilter(statusFilter === "failed" ? "all" : "failed"); setPage(1); }}
          className={`p-3.5 rounded-2xl border cursor-pointer transition-all ${statusFilter === "failed"
            ? "bg-rose-500/10 border-rose-500 shadow-xs"
            : "bg-card border-border hover:bg-muted/40"
            }`}
        >
          <div className="flex justify-between items-center text-xs text-rose-600 dark:text-rose-400 font-semibold">
            <span>Failed / Expired</span>
            <XCircle className="w-4 h-4 text-rose-600" />
          </div>
          <div className="text-xl font-extrabold font-display text-rose-600 dark:text-rose-400 mt-1">{failedCount}</div>
          <div className="text-[10px] text-muted-foreground font-bold mt-0.5">Incomplete checkouts</div>
        </Card>

        <Card className="p-3.5 rounded-2xl border bg-card border-border">
          <div className="flex justify-between items-center text-xs text-muted-foreground font-semibold">
            <span>Gross Volume</span>
            <TrendingUp className="w-4 h-4 text-primary" />
          </div>
          <div className="text-lg font-extrabold font-mono text-foreground mt-1">{inr(effectiveTotals.gross_inr)}</div>
          <div className="text-[10px] text-muted-foreground font-bold mt-0.5">Total paid by travelers</div>
        </Card>

        <Card className="p-3.5 rounded-2xl border bg-card border-border">
          <div className="flex justify-between items-center text-xs text-primary font-semibold">
            <span>Platform Fee</span>
            <DollarSign className="w-4 h-4 text-primary" />
          </div>
          <div className="text-lg font-extrabold font-mono text-primary mt-1 flex items-baseline gap-1">
            <span>{inr(effectiveTotals.commission_inr)}</span>
            {tripGroups.length === 1 && tripGroups[0]?.commissionRate != null && (
              <span className="text-xs font-semibold text-primary/80">({tripGroups[0].commissionRate}%)</span>
            )}
          </div>
          <div className="text-[10px] text-muted-foreground font-bold mt-0.5">Platform earnings</div>
        </Card>

        <Card className="p-3.5 rounded-2xl border bg-card border-border">
          <div className="flex justify-between items-center text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
            <span>Operator Net</span>
            <Landmark className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-lg font-extrabold font-mono text-emerald-600 mt-1">{inr(effectiveTotals.net_inr)}</div>
          <div className="text-[10px] text-muted-foreground font-bold mt-0.5">Disbursed to agencies</div>
        </Card>
      </div>

      {/* Search & Filter Toolbar */}
      <Card className="p-4 rounded-2xl border border-border bg-card flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="relative w-full md:w-96">
          <Search className="w-4 h-4 absolute left-3 top-3 text-muted-foreground" />
          <Input
            placeholder="Search by ref #MT, traveler, email, phone, or tour..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && fetchBookings()}
            className="pl-9 h-10 text-xs rounded-xl"
          />
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto flex-wrap">
          {/* Status Filter Buttons */}
          <div className="flex items-center gap-1 bg-muted/60 p-1 rounded-xl border border-border/60">
            {["all", "CONFIRMED", "PENDING_PAYMENT", "CANCELLED", "REFUNDED"].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => { setStatusFilter(st); setPage(1); }}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold capitalize transition-all ${statusFilter === st
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
                  }`}
              >
                {st === "CONFIRMED"
                  ? "Confirmed"
                  : st === "PENDING_PAYMENT"
                    ? "Pending"
                    : st === "CANCELLED"
                      ? "Cancelled"
                      : st === "REFUNDED"
                        ? "Refunded"
                        : "All"}
              </button>
            ))}
          </div>

          {/* Tour Package Filter */}
          <Select
            value={tourFilter}
            onValueChange={(val) => {
              setTourFilter(val);
              setPage(1);
              if (val === "all") {
                searchParams.delete("tour_id");
              } else {
                searchParams.set("tour_id", val);
              }
              setSearchParams(searchParams);
            }}
          >
            <SelectTrigger className="h-9 w-44 rounded-xl text-xs font-semibold bg-muted/30">
              <SelectValue placeholder="All Tour Packages" />
            </SelectTrigger>
            <SelectContent className="max-h-64">
              <SelectItem value="all">All Tour Packages</SelectItem>
              {tourOptions.map((t) => (
                <SelectItem key={t.tour_id} value={t.tour_id}>
                  {t.title} ({t.agency_name})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Sort By */}
          <Select value={sortBy} onValueChange={setSortBy}>
            <SelectTrigger className="h-9 w-32 rounded-xl text-xs font-semibold bg-muted/30">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="newest">Newest First</SelectItem>
              <SelectItem value="oldest">Oldest First</SelectItem>
              <SelectItem value="highest">Highest Amount</SelectItem>
              <SelectItem value="departure">Departure Date</SelectItem>
            </SelectContent>
          </Select>

          {/* Expand / Collapse All Toggle */}
          <Button
            variant="ghost"
            size="sm"
            onClick={expandedIds.size === tripGroups.length && tripGroups.length > 0 ? handleCollapseAll : handleExpandAll}
            className="rounded-xl h-9 px-2.5 text-xs font-bold text-muted-foreground hover:text-foreground"
            title="Expand or collapse all trip cards"
          >
            {expandedIds.size === tripGroups.length && tripGroups.length > 0 ? (
              <span className="flex items-center gap-1"><ChevronUp className="w-3.5 h-3.5" /> Collapse All</span>
            ) : (
              <span className="flex items-center gap-1"><ChevronDown className="w-3.5 h-3.5" /> Expand All</span>
            )}
          </Button>
        </div>
      </Card>

      {/* Full-Width Booking Cards with Click to Expand All History */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <Card key={i} className="h-28 rounded-2xl border border-border bg-muted/30 animate-pulse" />
          ))}
        </div>
      ) : tripGroups.length === 0 ? (
        <Card className="p-12 text-center text-muted-foreground rounded-2xl border-dashed">
          <Receipt className="w-10 h-10 mx-auto text-muted-foreground/50 mb-3" />
          <h3 className="font-bold text-base text-foreground">No tour package bookings found</h3>
          <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
            {search || statusFilter !== "all" || tourFilter !== "all"
              ? "No reservations matched your filter criteria."
              : "No traveler has placed a tour package booking yet."}
          </p>
          {(search || statusFilter !== "all" || tourFilter !== "all") && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setSearch("");
                setStatusFilter("all");
                setTourFilter("all");
                searchParams.delete("tour_id");
                setSearchParams(searchParams);
                setPage(1);
              }}
              className="mt-4 rounded-xl text-xs font-bold"
            >
              Clear Filters
            </Button>
          )}
        </Card>
      ) : (
        <div className="space-y-4">
          {tripGroups.map((trip) => {
            const isExpanded = expandedIds.has(trip.tripKey);

            return (
              <Card
                key={trip.tripKey}
                className={`overflow-hidden rounded-2xl border transition-all duration-200 ${isExpanded
                  ? "border-primary/80 shadow-md bg-card ring-1 ring-primary/20"
                  : "border-border/80 bg-card shadow-xs hover:shadow-md hover:border-primary/40"
                  }`}
              >
                {/* Trip Card Header Bar */}
                <div
                  onClick={() => toggleExpand(trip.tripKey)}
                  className="p-4 sm:p-5 cursor-pointer flex flex-col xl:flex-row items-start xl:items-center justify-between gap-5 select-none hover:bg-muted/15 transition-colors"
                >
                  {/* Left: Media Badge + Tour Info + Operator Profile + Schedule */}
                  <div className="flex items-start gap-4 min-w-0 flex-1 w-full xl:w-auto">
                    {/* Visual Media Badge */}
                    {trip.tour?.cover_image_url && !trip.tour.cover_image_url.includes("placeholder") ? (
                      <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden bg-muted/40 shrink-0 border border-border/80 shadow-xs relative group flex items-center justify-center">
                        <img
                          src={trip.tour.cover_image_url}
                          alt={trip.tour.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent pointer-events-none" />
                        <div className="absolute bottom-1.5 left-1.5 right-1.5 flex items-center justify-center gap-1 text-[9px] font-black text-white uppercase tracking-wider bg-black/60 backdrop-blur-xs py-0.5 px-1.5 rounded-md border border-white/10 shadow-2xs truncate">
                          <MapPin className="w-2.5 h-2.5 text-primary shrink-0" />
                          <span className="truncate">{trip.tour.destination_city || trip.tour.start_city || "Tour"}</span>
                        </div>
                      </div>
                    ) : (
                      <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-gradient-to-br from-primary via-rose-500 to-indigo-600 text-white shrink-0 shadow-xs border border-white/10 flex flex-col items-center justify-center p-2 text-center relative overflow-hidden group">
                        <Package className="w-6 h-6 mb-1 text-white drop-shadow-sm group-hover:scale-110 transition-transform" />
                        <span className="text-[10px] font-black tracking-wide uppercase line-clamp-1 leading-tight text-white drop-shadow-xs">
                          {trip.tour?.destination_city || trip.tour?.title?.slice(0, 10) || "Package"}
                        </span>
                      </div>
                    )}

                    <div className="min-w-0 space-y-2 flex-1">
                      {/* Trip Meta Badges: Booked Count Only */}
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge className="bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 text-xs font-black px-2.5 py-0.5 rounded-lg flex items-center gap-1.5 shadow-2xs">
                          <Ticket className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                          <span>{trip.confirmedCount} {trip.confirmedCount === 1 ? "Booking" : "Bookings"}</span>
                        </Badge>

                        <Badge variant="outline" className="text-xs font-bold px-2 py-0.5 bg-muted/40 text-foreground border-border/80">
                          <Users className="w-3.5 h-3.5 mr-1 text-muted-foreground" />
                          {trip.confirmedSeats} {trip.confirmedSeats === 1 ? "seat" : "seats"} booked
                        </Badge>

                        {trip.latestBookingDate && (
                          <span className="text-[11px] text-muted-foreground font-medium hidden sm:inline-flex items-center gap-1">
                            <Clock className="w-3 h-3 text-muted-foreground/70" />
                            Latest booking {day(trip.latestBookingDate)}
                          </span>
                        )}
                      </div>

                      {/* Tour Package Title & Duration */}
                      <div className="flex items-center gap-2 flex-wrap">
                        <div className="w-6 h-6 rounded-md bg-primary/10 text-primary flex items-center justify-center shrink-0">
                          <Package className="w-3.5 h-3.5" />
                        </div>
                        <h2 className="font-display font-black text-base sm:text-lg text-foreground tracking-tight hover:text-primary transition-colors line-clamp-1">
                          {trip.tour?.title || "Tour Package"}
                        </h2>
                        {trip.departure?.start_date && trip.departure?.end_date && (
                          <Badge variant="secondary" className="text-[10px] font-extrabold rounded-md px-1.5 py-0.5 border border-border/60">
                            {Math.max(1, Math.round((new Date(trip.departure.end_date).getTime() - new Date(trip.departure.start_date).getTime()) / (1000 * 60 * 60 * 24)) + 1)} Days
                          </Badge>
                        )}
                      </div>

                      {/* Tour Operator Details:
                          Row 1: Profile      Phone
                          Row 2: Location     Email 
                      */}
                      <div className="space-y-1.5 pt-0.5">
                        {/* Row 1: Profile (Left) & Phone (Right) */}
                        <div className="flex items-center gap-2 flex-wrap">
                          <div className="inline-flex items-center gap-2 bg-purple-500/10 text-purple-900 dark:text-purple-200 border border-purple-500/25 px-2.5 py-1 rounded-xl shadow-2xs">
                            <Avatar className="w-5 h-5 rounded-md border border-purple-500/30">
                              {trip.agency?.logo_url && (
                                <AvatarImage src={trip.agency.logo_url} alt={trip.agency?.display_name} className="object-cover" />
                              )}
                              <AvatarFallback className="bg-purple-600 text-white font-black text-[10px] rounded-md">
                                {(trip.agency?.display_name || "TO").slice(0, 2).toUpperCase()}
                              </AvatarFallback>
                            </Avatar>
                            <span className="font-extrabold text-foreground text-xs">
                              {trip.agency?.display_name || "Tour Operator"}
                            </span>
                            <Badge className="bg-purple-500/20 text-purple-700 dark:text-purple-300 border-none text-[9px] font-black uppercase tracking-wider px-1.5 py-0 rounded">
                              Tour Operator
                            </Badge>
                          </div>

                          {trip.agency?.contact_phone && (
                            <a
                              href={`tel:${trip.agency.contact_phone}`}
                              onClick={(e) => e.stopPropagation()}
                              className="inline-flex items-center gap-1.5 text-xs font-mono text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 transition-colors bg-emerald-500/10 hover:bg-emerald-500/20 px-2.5 py-1 rounded-xl border border-emerald-500/25"
                              title="Call tour operator"
                            >
                              <Phone className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                              <span>{trip.agency.contact_phone}</span>
                            </a>
                          )}
                        </div>

                        {/* Row 2: Location (Left) & Email (Right) */}
                        {(trip.agency?.city || trip.agency?.contact_email) && (
                          <div className="flex items-center gap-2 flex-wrap">
                            {trip.agency?.city && (
                              <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground bg-muted/50 px-2.5 py-1 rounded-xl border border-border/40">
                                <MapPin className="w-3.5 h-3.5 text-primary shrink-0" />
                                <span>{trip.agency.city}{trip.agency?.state ? `, ${trip.agency.state}` : ""}</span>
                              </span>
                            )}

                            {trip.agency?.contact_email && (
                              <a
                                href={`mailto:${trip.agency.contact_email}`}
                                onClick={(e) => e.stopPropagation()}
                                className="inline-flex items-center gap-1.5 text-xs font-mono text-muted-foreground hover:text-foreground transition-colors bg-muted/40 hover:bg-muted px-2.5 py-1 rounded-xl border border-border/40"
                                title="Email tour operator"
                              >
                                <Mail className="w-3.5 h-3.5 text-primary shrink-0" />
                                <span>{trip.agency.contact_email}</span>
                              </a>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Departure Schedule */}
                      {trip.departure && (
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-800 dark:text-amber-200 text-xs font-semibold">
                          <Calendar className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                          <span>
                            Departure: <strong>{day(trip.departure.start_date)}</strong>
                            {trip.departure.end_date && ` → ${day(trip.departure.end_date)}`}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Right: Trip Financial Ledger + View Bookings Action */}
                  <div className="flex flex-col sm:flex-row xl:flex-row items-stretch sm:items-center justify-between xl:justify-end gap-3 w-full xl:w-auto pt-3 xl:pt-0 border-t xl:border-t-0 border-border/60">
                    <div className="bg-muted/40 hover:bg-muted/60 border border-border/80 rounded-2xl p-3 min-w-[210px] space-y-1.5 shrink-0 transition-colors shadow-2xs">
                      <div className="flex items-baseline justify-between gap-3">
                        <span className="text-[10px] font-extrabold text-muted-foreground uppercase tracking-wider">Gross Total</span>
                        <span className="text-xl font-black font-mono text-foreground tracking-tight">{inr(trip.totalGrossInr)}</span>
                      </div>
                      <div className="flex items-center justify-between text-xs pt-1 border-t border-border/50">
                        <span className="text-muted-foreground flex items-center gap-1.5 text-[11px]">
                          <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0" /> Platform Fee:
                        </span>
                        <span className="font-mono font-bold text-primary">
                          {inr(trip.totalCommissionInr)}
                          {trip.commissionRate != null
                            ? ` (${trip.commissionRate}%)`
                            : (trip.totalGrossInr > 0 && trip.totalCommissionInr > 0
                              ? ` (${(Math.round((trip.totalCommissionInr / trip.totalGrossInr) * 1000) / 10)}%)`
                              : "")}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-muted-foreground flex items-center gap-1.5 text-[11px]">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" /> Operator Net:
                        </span>
                        <span className="font-mono font-black text-emerald-600 dark:text-emerald-400">
                          {inr(trip.totalNetInr)}
                        </span>
                      </div>
                    </div>

                    <Button
                      size="sm"
                      variant={isExpanded ? "default" : "outline"}
                      className={`rounded-2xl h-11 px-4 text-xs font-black gap-2 transition-all shadow-xs shrink-0 ${isExpanded
                        ? "bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm"
                        : "border-border/80 hover:border-primary/60 hover:bg-primary/5 text-foreground"
                        }`}
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleExpand(trip.tripKey);
                      }}
                    >
                      <span>{isExpanded ? "Close Bookings" : `View Bookings (${trip.confirmedCount})`}</span>
                      {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </Button>
                  </div>
                </div>

                {/* Expanded Section: Bookings & Travelers for THIS Trip */}
                {isExpanded && (() => {
                  const confirmedBookings = trip.bookings.filter(isConfirmedBooking);
                  const failedBookings = trip.bookings.filter((b) => !isConfirmedBooking(b));
                  const currentFilter = getTripBookingFilter(trip.tripKey);
                  const displayedBookings =
                    currentFilter === "confirmed"
                      ? confirmedBookings
                      : currentFilter === "failed"
                        ? failedBookings
                        : trip.bookings;

                  return (
                    <div className="p-4 sm:p-6 bg-muted/20 border-t border-border space-y-5 animate-in fade-in-50 duration-200">
                      {/* Section Header with Status Toggle */}
                      <div className="flex items-center justify-between border-b border-border/60 pb-3 flex-wrap gap-3">
                        <div className="flex items-center gap-2">
                          <Ticket className="w-4.5 h-4.5 text-primary shrink-0" />
                          <div>
                            <span className="font-extrabold text-sm text-foreground">
                              Bookings &amp; Travelers for this Trip
                            </span>
                            <span className="text-xs text-muted-foreground ml-2 hidden sm:inline">
                              ({currentFilter === "confirmed"
                                ? `${trip.confirmedCount} confirmed · ${trip.confirmedSeats} seats booked`
                                : currentFilter === "failed"
                                  ? `${failedBookings.length} failed/expired attempts`
                                  : `${trip.bookings.length} total · ${trip.confirmedCount} confirmed`})
                            </span>
                          </div>
                        </div>

                        {/* Toggle: Confirmed (Active by default) | Failed / Expired | All */}
                        <div className="inline-flex items-center gap-1 p-1 bg-background/80 dark:bg-card/80 rounded-xl border border-border/80 shadow-2xs">
                          <button
                            type="button"
                            onClick={() => setTripBookingFilter(trip.tripKey, "confirmed")}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${currentFilter === "confirmed"
                              ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 shadow-2xs"
                              : "text-muted-foreground hover:text-foreground hover:bg-muted/40"
                              }`}
                            title="Show only confirmed traveler bookings"
                          >
                            <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                            <span>Confirmed</span>
                            <span
                              className={`text-[10px] font-mono px-1.5 py-0.2 rounded-md ${currentFilter === "confirmed"
                                ? "bg-emerald-500/20 text-emerald-800 dark:text-emerald-200 font-black"
                                : "bg-muted text-muted-foreground font-semibold"
                                }`}
                            >
                              {confirmedBookings.length}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setTripBookingFilter(trip.tripKey, "failed")}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${currentFilter === "failed"
                              ? "bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30 shadow-2xs"
                              : "text-muted-foreground hover:text-foreground hover:bg-muted/40"
                              }`}
                            title="Show all failed, expired, and abandoned booking attempts"
                          >
                            <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
                            <span>Failed / Expired</span>
                            <span
                              className={`text-[10px] font-mono px-1.5 py-0.2 rounded-md ${currentFilter === "failed"
                                ? "bg-rose-500/20 text-rose-800 dark:text-rose-200 font-black"
                                : "bg-muted text-muted-foreground font-semibold"
                                }`}
                            >
                              {failedBookings.length}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setTripBookingFilter(trip.tripKey, "all")}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${currentFilter === "all"
                              ? "bg-primary/15 text-primary border border-primary/30 shadow-2xs font-extrabold"
                              : "text-muted-foreground hover:text-foreground hover:bg-muted/40"
                              }`}
                            title="Show all bookings regardless of status"
                          >
                            <span>All</span>
                            <span
                              className={`text-[10px] font-mono px-1.5 py-0.2 rounded-md ${currentFilter === "all"
                                ? "bg-primary/20 text-primary font-black"
                                : "bg-muted text-muted-foreground font-semibold"
                                }`}
                            >
                              {trip.bookings.length}
                            </span>
                          </button>
                        </div>
                      </div>

                      {/* Empty state for current filter */}
                      {displayedBookings.length === 0 ? (
                        <div className="p-8 text-center rounded-2xl border border-dashed border-border/80 bg-card/60 space-y-2.5">
                          <div className="w-10 h-10 rounded-full bg-muted/80 text-muted-foreground flex items-center justify-center mx-auto">
                            {currentFilter === "confirmed" ? (
                              <Ticket className="w-5 h-5" />
                            ) : (
                              <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                            )}
                          </div>
                          <div>
                            <h4 className="text-sm font-bold text-foreground">
                              {currentFilter === "confirmed"
                                ? "No Confirmed Bookings Yet"
                                : currentFilter === "failed"
                                  ? "No Failed or Expired Tickets"
                                  : "No Bookings Found"}
                            </h4>
                            <p className="text-xs text-muted-foreground max-w-md mx-auto mt-0.5">
                              {currentFilter === "confirmed"
                                ? `No traveler has completed checkout for this departure yet.${failedBookings.length > 0
                                  ? ` There are ${failedBookings.length} expired or failed checkout attempts.`
                                  : ""
                                }`
                                : currentFilter === "failed"
                                  ? "All reservations for this departure were completed successfully without failure."
                                  : "No bookings recorded for this departure."}
                            </p>
                          </div>
                          {currentFilter === "confirmed" && failedBookings.length > 0 && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setTripBookingFilter(trip.tripKey, "failed")}
                              className="mt-2 text-xs font-bold gap-1.5 rounded-xl border-border/80"
                            >
                              <XCircle className="w-3.5 h-3.5 text-rose-500" />
                              <span>Show {failedBookings.length} Failed / Expired Tickets</span>
                            </Button>
                          )}
                        </div>
                      ) : (
                        /* List of customer bookings for this trip */
                        <div className="space-y-3.5">
                          {displayedBookings.map((b) => {
                            const leadTicket = b.tickets?.[0];
                            const cleanRef = b.booking_reference?.startsWith("#")
                              ? b.booking_reference
                              : `#${b.booking_reference}`;
                            const isCardExpanded = expandedBookingCardIds.has(b.booking_id);

                            return (
                              <div
                                key={b.booking_id}
                                className={`p-3.5 sm:p-4 rounded-xl border transition-all space-y-3 cursor-pointer ${isCardExpanded
                                  ? "border-primary/50 bg-card shadow-sm ring-1 ring-primary/20"
                                  : "border-border/70 bg-card hover:border-primary/40 hover:shadow-xs"
                                  }`}
                                onClick={() => toggleBookingCard(b.booking_id)}
                              >
                                {/* Main Simple Unified Row */}
                                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs">
                                  {/* Left: User Profile (Avatar) + Name + Email / Phone */}
                                  <div className="flex items-center gap-3 min-w-0 flex-1">
                                    <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center font-extrabold text-sm shrink-0 border border-primary/20 overflow-hidden shadow-2xs">
                                      {b.traveler?.picture ? (
                                        <img
                                          src={b.traveler.picture}
                                          alt=""
                                          className="w-full h-full object-cover"
                                        />
                                      ) : (
                                        <span>
                                          {(b.traveler?.name || leadTicket?.attendee_name || "U")
                                            .split(" ")
                                            .map((w) => w[0])
                                            .slice(0, 2)
                                            .join("")
                                            .toUpperCase()}
                                        </span>
                                      )}
                                    </div>

                                    <div className="space-y-0.5 min-w-0">
                                      <div className="flex items-center gap-2 flex-wrap">
                                        <strong className="text-foreground text-sm font-extrabold tracking-tight">
                                          {b.traveler?.name || leadTicket?.attendee_name || "Customer"}
                                        </strong>
                                        {getStatusBadge(b.status)}
                                      </div>

                                      <div className="flex items-center gap-2 flex-wrap text-[11px] text-muted-foreground">
                                        {(b.traveler?.email || leadTicket?.attendee_email) && (
                                          <a
                                            href={`mailto:${b.traveler?.email || leadTicket?.attendee_email}`}
                                            onClick={(e) => e.stopPropagation()}
                                            className="hover:text-primary transition-colors truncate max-w-[240px]"
                                            title={b.traveler?.email || leadTicket?.attendee_email}
                                          >
                                            {b.traveler?.email || leadTicket?.attendee_email}
                                          </a>
                                        )}
                                        {(b.traveler?.phone || leadTicket?.attendee_phone) && (
                                          <>
                                            <span>•</span>
                                            <a
                                              href={`tel:${b.traveler?.phone || leadTicket?.attendee_phone}`}
                                              onClick={(e) => e.stopPropagation()}
                                              className="font-mono text-emerald-600 dark:text-emerald-400 font-semibold hover:underline"
                                            >
                                              {b.traveler?.phone || leadTicket?.attendee_phone}
                                            </a>
                                          </>
                                        )}
                                      </div>
                                    </div>
                                  </div>

                                  {/* Center & Right: Book ID + Booked Time + Method + Seats + Amount + Actions */}
                                  <div className="flex items-center gap-3 sm:gap-4 flex-wrap lg:flex-nowrap justify-between lg:justify-end shrink-0 pt-2 lg:pt-0 border-t lg:border-0 border-border/40">
                                    {/* Book ID, Booked Time, and Payment Method */}
                                    <div className="space-y-1 text-left lg:text-right shrink-0">
                                      {/* Book ID with Copy */}
                                      <div className="flex items-center lg:justify-end gap-1.5">
                                        <span className="text-[10px] font-bold text-muted-foreground/80 uppercase tracking-wider">
                                          Book ID:
                                        </span>
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            handleCopy(cleanRef);
                                          }}
                                          className="font-mono text-xs font-bold text-foreground hover:text-primary transition-colors inline-flex items-center gap-1.5 bg-muted/60 hover:bg-muted px-2 py-0.5 rounded-lg border border-border/70"
                                          title="Click to copy Book ID"
                                        >
                                          <span>{cleanRef}</span>
                                          {copiedRef === cleanRef ? (
                                            <Check className="w-2.5 h-2.5 text-emerald-600" />
                                          ) : (
                                            <Copy className="w-2.5 h-2.5 text-muted-foreground" />
                                          )}
                                        </button>
                                      </div>

                                      {/* Booked Time */}
                                      <div className="flex items-center lg:justify-end gap-1.5 text-[11px] text-muted-foreground">
                                        <Clock className="w-3 h-3 text-muted-foreground/70 shrink-0" />
                                        <span className="text-muted-foreground/90">Booked:</span>
                                        <span className="font-semibold text-foreground">
                                          {fullDateTime(b.created_at || b.paid_at)}
                                        </span>
                                      </div>

                                      {/* Payment Method / Gateway ID */}
                                      <div className="flex items-center lg:justify-end gap-1.5 text-[11px] text-muted-foreground">
                                        <span className="font-bold text-foreground/80 uppercase tracking-wider text-[10px] bg-muted/50 px-1.5 py-0.2 rounded border border-border/40">
                                          {b.payment_method || (b.payment_details?.method ? b.payment_details.method.toUpperCase() : b.payment_provider || "RAZORPAY")}
                                        </span>
                                        {b.provider_payment_id && (
                                          <button
                                            type="button"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              handleCopy(b.provider_payment_id);
                                            }}
                                            className="font-mono text-[10px] text-muted-foreground hover:text-foreground inline-flex items-center gap-0.5"
                                            title={`Gateway Payment ID: ${b.provider_payment_id}`}
                                          >
                                            <span>({b.provider_payment_id.slice(-8)})</span>
                                            {copiedRef === b.provider_payment_id ? (
                                              <Check className="w-2 h-2 text-emerald-600" />
                                            ) : (
                                              <Copy className="w-2 h-2" />
                                            )}
                                          </button>
                                        )}
                                      </div>
                                    </div>

                                    {/* Seat Count */}
                                    <Badge
                                      variant="outline"
                                      className="text-xs font-bold px-2.5 py-1 bg-muted/40 text-foreground border-border/80 shrink-0"
                                    >
                                      <Users className="w-3 h-3 mr-1 text-muted-foreground" />
                                      {b.seats || 1} {b.seats === 1 ? "seat" : "seats"}
                                    </Badge>

                                    {/* Total Amount */}
                                    <div className="text-right shrink-0 min-w-[70px]">
                                      <span className="font-mono font-black text-sm text-foreground block">
                                        {inr(b.gross_inr)}
                                      </span>
                                      <span className="text-[10px] text-muted-foreground block font-medium">
                                        {isConfirmedBooking(b) ? "Paid" : "Total"}
                                      </span>
                                    </div>

                                    {/* Quick Check-In Button (Confirmed only) */}
                                    {isConfirmedBooking(b) && leadTicket?.ticket_id && (
                                      <Button
                                        size="sm"
                                        variant={leadTicket.checked_in ? "outline" : "default"}
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleToggleCheckIn(b.booking_id, leadTicket.ticket_id, leadTicket.checked_in);
                                        }}
                                        className={`h-8 px-3 text-xs font-bold rounded-xl gap-1 shrink-0 ${leadTicket.checked_in
                                          ? "text-emerald-600 border-emerald-500/30 hover:bg-emerald-500/10"
                                          : "bg-emerald-600 hover:bg-emerald-700 text-white"
                                          }`}
                                        title={leadTicket.checked_in ? "Passenger Checked In (Click to undo)" : "Check In Passenger"}
                                      >
                                        <UserCheck className="w-3.5 h-3.5" />
                                        <span>{leadTicket.checked_in ? "Checked In" : "Check In"}</span>
                                      </Button>
                                    )}

                                    {/* Refund paid online booking (B19) */}
                                    {isConfirmedBooking(b) && b.provider_order_id && (
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        disabled={refundingId === b.booking_id}
                                        title="Refund this booking in full through the payment gateway"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleRefund(b);
                                        }}
                                        className="h-8 px-2.5 rounded-xl text-xs font-bold gap-1 text-rose-600 border-rose-500/30 hover:bg-rose-500/10 shrink-0"
                                      >
                                        <RotateCcw className="w-3 h-3" />
                                        <span className="hidden sm:inline">{refundingId === b.booking_id ? "Refunding…" : "Refund"}</span>
                                      </Button>
                                    )}

                                    {/* Change Status Action Button */}
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      disabled={Boolean(b.provider_order_id)}
                                      title={b.provider_order_id ? "Online status is managed by payment gateway" : "Change manual reservation status"}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setEditStatusBooking(b);
                                        setNewStatus(b.status);
                                        setStatusNote("");
                                      }}
                                      className="h-8 px-2.5 rounded-xl text-xs font-bold gap-1 text-muted-foreground hover:text-foreground shrink-0"
                                    >
                                      <Edit className="w-3 h-3" />
                                      <span className="hidden sm:inline">Status</span>
                                    </Button>

                                    {/* Card Expand / Slide-down Toggle Button */}
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        toggleBookingCard(b.booking_id);
                                      }}
                                      className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors shrink-0"
                                      title={isCardExpanded ? "Hide booking details" : "Slide down full booking details"}
                                    >
                                      {isCardExpanded ? (
                                        <ChevronUp className="w-4 h-4 text-primary" />
                                      ) : (
                                        <ChevronDown className="w-4 h-4" />
                                      )}
                                    </button>
                                  </div>
                                </div>

                                {/* Compact Co-Travelers (Only if seats > 1 and card not expanded) */}
                                {!isCardExpanded && b.tickets && b.tickets.length > 1 && (
                                  <div className="pt-2 border-t border-border/40 text-xs">
                                    <div className="flex items-center gap-2 flex-wrap">
                                      <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                                        Co-Travelers ({b.tickets.length - 1}):
                                      </span>
                                      {b.tickets.slice(1).map((t, coIdx) => (
                                        <span
                                          key={t.ticket_id || coIdx}
                                          className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-muted/40 border border-border/50 text-[11px]"
                                        >
                                          <span className="font-semibold text-foreground">
                                            {t.attendee_name || `Passenger #${coIdx + 2}`}
                                          </span>
                                          {t.checked_in && (
                                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                          )}
                                        </span>
                                      ))}
                                    </div>
                                  </div>
                                )}

                                {/* Slide-Down Detailed Panel */}
                                {isCardExpanded && (
                                  <div
                                    className="pt-3 border-t border-border/50 text-xs space-y-3 animate-in fade-in-50 duration-200"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 p-3 rounded-lg bg-muted/30 border border-border/50">
                                      <div>
                                        <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
                                          Booking Reference
                                        </span>
                                        <span className="font-mono font-bold text-foreground text-xs">
                                          {cleanRef}
                                        </span>
                                        {b.booking_id && b.booking_id !== b.booking_reference && (
                                          <span
                                            className="text-[10px] text-muted-foreground block font-mono truncate"
                                            title={b.booking_id}
                                          >
                                            Internal ID: {b.booking_id}
                                          </span>
                                        )}
                                      </div>

                                      <div>
                                        <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
                                          Exact Timestamps
                                        </span>
                                        <div className="space-y-0.5 text-[11px] text-muted-foreground mt-0.5">
                                          <div className="flex items-center gap-1">
                                            <Clock className="w-3 h-3 text-primary/70 shrink-0" />
                                            <span>Booked:</span>
                                            <strong className="text-foreground">
                                              {fullDateTime(b.created_at)}
                                            </strong>
                                          </div>
                                          {b.paid_at && (
                                            <div className="flex items-center gap-1">
                                              <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
                                              <span>Paid:</span>
                                              <strong className="text-foreground">
                                                {fullDateTime(b.paid_at)}
                                              </strong>
                                            </div>
                                          )}
                                        </div>
                                      </div>

                                      <div>
                                        <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
                                          Gateway &amp; Payment
                                        </span>
                                        <span className="font-semibold text-foreground text-xs block">
                                          {b.payment_method || b.payment_provider || "RAZORPAY"}
                                        </span>
                                        <span className="text-[10px] text-muted-foreground block font-mono">
                                          {b.provider_payment_id
                                            ? `Payment: ${b.provider_payment_id}`
                                            : (isConfirmedBooking(b) ? "Paid" : "Incomplete / Unpaid")}
                                        </span>
                                      </div>

                                      <div>
                                        <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
                                          Financial Breakdown
                                        </span>
                                        <div className="space-y-0.5 text-[11px]">
                                          <div className="flex justify-between">
                                            <span className="text-muted-foreground">Gross Paid:</span>
                                            <strong className="font-mono text-foreground">{inr(b.gross_inr)}</strong>
                                          </div>
                                          <div className="flex justify-between">
                                            <span className="text-muted-foreground">Platform Fee:</span>
                                            <strong className="font-mono text-primary">{inr(b.commission_inr)}</strong>
                                          </div>
                                          <div className="flex justify-between border-t border-border/40 pt-0.5">
                                            <span className="text-muted-foreground">Net to Agency:</span>
                                            <strong className="font-mono text-emerald-600 dark:text-emerald-400">
                                              {inr(b.net_payable_inr)}
                                            </strong>
                                          </div>
                                        </div>
                                      </div>
                                    </div>

                                    {/* All Ticket Attendees */}
                                    {b.tickets && b.tickets.length > 0 && (
                                      <div className="space-y-1.5">
                                        <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
                                          Ticket Attendees &amp; Check-In ({b.tickets.length}):
                                        </span>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                                          {b.tickets.map((t, tIdx) => (
                                            <div
                                              key={t.ticket_id || tIdx}
                                              className="flex items-center justify-between p-2.5 rounded-lg bg-muted/20 border border-border/60 text-xs"
                                            >
                                              <div className="min-w-0 pr-2">
                                                <span className="font-bold text-foreground block truncate">
                                                  {t.attendee_name || `Passenger #${tIdx + 1}`}
                                                </span>
                                                <span className="text-[10px] text-muted-foreground block truncate">
                                                  {t.attendee_email || t.attendee_phone || "No direct phone/email"}
                                                </span>
                                                {t.ticket_id && (
                                                  <span className="text-[9px] font-mono text-muted-foreground block truncate">
                                                    Ticket: {t.ticket_id}
                                                  </span>
                                                )}
                                              </div>
                                              <Badge
                                                variant={t.checked_in ? "default" : "outline"}
                                                className={`text-[10px] font-bold px-2 py-0.5 shrink-0 ${t.checked_in
                                                  ? "bg-emerald-600 text-white border-transparent"
                                                  : "text-muted-foreground"
                                                  }`}
                                              >
                                                {t.checked_in ? "Checked In" : "Not Checked In"}
                                              </Badge>
                                            </div>
                                          ))}
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })()}
              </Card>
            );
          })}
        </div>
      )}

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between border-t border-border/60 pt-4 text-xs">
          <span className="text-muted-foreground">
            Showing Page <strong>{page}</strong> of <strong>{totalPages}</strong> ({totalCount} total bookings)
          </span>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-xl h-8 px-3 font-bold"
            >
              <ChevronLeft className="w-4 h-4 mr-1" /> Previous
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="rounded-xl h-8 px-3 font-bold"
            >
              Next <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          </div>
        </div>
      )}

      {/* Modify Status Modal */}
      <Dialog open={!!editStatusBooking} onOpenChange={(open) => !open && setEditStatusBooking(null)}>
        <DialogContent className="sm:max-w-md rounded-2xl p-6">
          <DialogHeader>
            <DialogTitle className="font-display text-lg font-bold">
              Update Booking #{editStatusBooking?.booking_reference}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Modify the reservation status for traveler {editStatusBooking?.traveler?.name}.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleUpdateStatus} className="space-y-4 pt-2">
            <div>
              <label className="text-xs font-bold text-foreground block mb-1.5">Lifecycle Status</label>
              <Select value={newStatus} onValueChange={setNewStatus}>
                <SelectTrigger className="h-10 rounded-xl text-xs">
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="CONFIRMED">✅ CONFIRMED (Manual reservation)</SelectItem>
                  <SelectItem value="PENDING_PAYMENT">⏳ PENDING_PAYMENT (Awaiting completion)</SelectItem>
                  <SelectItem value="CANCELLED">❌ CANCELLED (Reservation revoked)</SelectItem>

                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-xs font-bold text-foreground block mb-1.5">
                Audit Note / Reason <span className="text-muted-foreground font-normal">(required)</span>
              </label>
              <Input
                required
                placeholder="Reason for administrative update..."
                value={statusNote}
                onChange={(e) => setStatusNote(e.target.value)}
                className="h-10 text-xs rounded-xl"
              />
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setEditStatusBooking(null)}
                className="rounded-xl text-xs font-bold"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={savingStatus}
                className="rounded-xl text-xs font-bold bg-primary gap-1"
              >
                {savingStatus && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                Save Changes
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
