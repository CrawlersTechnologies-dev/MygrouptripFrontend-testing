import React, { useState, useEffect } from "react";
import { useLocation, Link } from "react-router-dom";
import {
  getAdminSettlements,
  getAdminBookings,
  formatApiError,
} from "@/lib/api";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import SettlementControls from "@/components/admin/SettlementControls";
import DeparturePayoutsPanel from "@/components/admin/DeparturePayoutsPanel";
import { useAuth } from "@/contexts/AuthContext";
import { hasFullAdminAccess } from "@/lib/adminAccess";
import {
  Building2,
  TrendingUp,
  Clock,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  RotateCcw,
  Search,
  Landmark,
  CreditCard,
  Percent,
  Calendar,
  Layers,
  ArrowUpRight,
  ShieldCheck,
  Ban,
  RefreshCw,
  Store,
  Play,
  Receipt,
  Check,
} from "lucide-react";

const PAGE_SIZE = 10;

export default function AdminPayments() {
  const location = useLocation();
  const isEventsTab = location.pathname.includes("/admin/payments") && !location.pathname.includes("/admin/payouts");
  const [activeTab, setActiveTab] = useState(isEventsTab ? "events" : "agencies"); // 'agencies' | 'events'

  useEffect(() => {
    if (location.pathname.includes("/admin/payouts")) {
      setActiveTab("agencies");
    } else if (location.pathname.includes("/admin/payments")) {
      setActiveTab("events");
    }
  }, [location.pathname]);
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState({ metrics: {}, settlements: [] });
  const [eventBookings, setEventBookings] = useState([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  const [previewTripId, setPreviewTripId] = useState(null);
  const [payTrip, setPayTrip] = useState(null);
  const [page, setPage] = useState(1);
  useEffect(() => { setPage(1); }, [activeTab, statusFilter]);
  const { user } = useAuth();
  const canPay = hasFullAdminAccess(user);

  // Bank Details Modal State
  const [bankModal, setBankModal] = useState({
    isOpen: false,
    trip: null,
  });

  // Individual Passenger Bookings Modal State
  const [bookingsModal, setBookingsModal] = useState({
    isOpen: false,
    departure: null,
  });

  // Client-side SWR Cache for instant navigation
  const cacheRef = React.useRef({});

  const fetchSettlements = async (forceRefresh = false) => {
    const cacheKey = `${activeTab}_${statusFilter}_${searchQuery.trim()}`;
    const cached = cacheRef.current[cacheKey];

    if (!forceRefresh && cached) {
      if (activeTab === "agencies") {
        setData(cached.data);
      } else {
        setEventBookings(cached.data);
      }
      setLoading(false);
      // If cache is less than 30 seconds old, avoid background refetch
      if (Date.now() - cached.timestamp < 30000) {
        return;
      }
    } else if (!cached) {
      setLoading(true);
    }

    try {
      if (activeTab === "agencies") {
        const res = await getAdminSettlements({
          status: statusFilter !== "all" ? statusFilter : undefined,
          search: searchQuery.trim() || undefined,
        });
        const resultData = res || { metrics: {}, settlements: [] };
        setData(resultData);
        cacheRef.current[cacheKey] = { data: resultData, timestamp: Date.now() };
      } else {
        const res = await getAdminBookings({ refund_status: "all" });
        const resultData = res || [];
        setEventBookings(resultData);
        cacheRef.current[cacheKey] = { data: resultData, timestamp: Date.now() };
      }
    } catch (err) {
      console.error("Failed to load finance data", err);
      toast.error(formatApiError(err, "Failed to load financial records"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettlements();
  }, [activeTab, statusFilter]);

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    fetchSettlements(true);
  };

  const metrics = data.metrics || {};
  const settlements = data.settlements || [];
  const pageCount = Math.max(1, Math.ceil(settlements.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const pagedSettlements = settlements.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const round2 = (val) => Number((Math.round((val || 0) * 100) / 100).toFixed(2));
  const eventGross = round2(eventBookings.reduce((sum, b) => sum + (b.total_price || 0), 0));
  const eventCommission = round2(eventBookings.reduce((sum, b) => sum + (b.commission_amount || 0), 0));
  const eventPayout = round2(eventBookings.reduce((sum, b) => sum + (b.settlement_amount || 0), 0));

  return (
    <div className="space-y-6 font-sans">
      {/* Header with Tab Switcher */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border/60 pb-4">
        <div>
          <h1 className="text-2xl font-bold font-display tracking-tight flex items-center gap-2 text-foreground">
            <Building2 className="w-6 h-6 text-primary" /> Finance & Settlements Audit Hub
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Admin review of payments, platform commissions and settlement records.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex bg-muted p-1 rounded-xl border border-border">
            <button
              onClick={() => setActiveTab("agencies")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${activeTab === "agencies"
                ? "bg-background text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
                }`}
            >
              ✈️ Agency Departures
            </button>
            <button
              onClick={() => setActiveTab("events")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${activeTab === "events"
                ? "bg-background text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
                }`}
            >
              🎪 Community Events
            </button>
          </div>

          <Link to="/admin/vendors">
            <Button
              variant="outline"
              size="sm"
              className="rounded-xl text-xs font-bold h-9 px-3 gap-1.5 border-emerald-500/30 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50/50"
            >
              <Store className="w-3.5 h-3.5" /> Cashfree Vendors
            </Button>
          </Link>

          <Button
            variant="outline"
            size="sm"
            onClick={() => fetchSettlements(true)}
            disabled={loading}
            className="rounded-xl text-xs font-bold h-9 px-3 gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
          </Button>
        </div>
      </div>

      {/* Metrics Banner */}
      {activeTab === "agencies" && <SettlementControls tripId={previewTripId} onClose={() => setPreviewTripId(null)} onHoldChange={() => fetchSettlements(true)} onChooseHold={setPreviewTripId} />}

      {activeTab === "agencies" ? (
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
          <Card className="p-4 rounded-2xl bg-card border border-border shadow-xs space-y-1">
            <div className="text-[11px] text-muted-foreground font-semibold flex items-center justify-between">
              <span>Gross Sales</span>
              <CreditCard className="w-3.5 h-3.5 text-primary" />
            </div>
            <div className="text-xl font-black font-display font-mono">
              ₹{(metrics.total_gross || 0).toLocaleString()}
            </div>
            <p className="text-[10px] text-muted-foreground">Total collected</p>
          </Card>

          <Card className="p-4 rounded-2xl bg-card border border-border shadow-xs space-y-1">
            <div className="text-[11px] text-muted-foreground font-semibold flex items-center justify-between">
              <span>Platform Comm.</span>
              <Percent className="w-3.5 h-3.5 text-emerald-600" />
            </div>
            <div className="text-xl font-black font-display font-mono text-emerald-600">
              ₹{(metrics.total_platform_commission || 0).toLocaleString()}
            </div>
            <p className="text-[10px] text-muted-foreground">Platform revenue</p>
          </Card>

          <Card className="p-4 rounded-2xl bg-card border border-emerald-500/30 bg-emerald-500/5 shadow-xs space-y-1">
            <div className="text-[11px] text-emerald-700 dark:text-emerald-300 font-semibold flex items-center justify-between">
              <span>Eligible Payouts</span>
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            </div>
            <div className="text-xl font-black font-display font-mono text-emerald-600">
              ₹{(metrics.total_eligible || 0).toLocaleString()}
            </div>
            <p className="text-[10px] text-emerald-600/80">Completed departures</p>
          </Card>

          <Card className="p-4 rounded-2xl bg-card border border-border shadow-xs space-y-1">
            <div className="text-[11px] text-muted-foreground font-semibold flex items-center justify-between">
              <span>Pending</span>
              <Clock className="w-3.5 h-3.5 text-amber-500" />
            </div>
            <div className="text-xl font-black font-display font-mono text-amber-600 dark:text-amber-400">
              ₹{(metrics.total_pending || 0).toLocaleString()}
            </div>
            <p className="text-[10px] text-muted-foreground">Upcoming/Active</p>
          </Card>

          <Card className="p-4 rounded-2xl bg-card border border-border shadow-xs space-y-1">
            <div className="text-[11px] text-muted-foreground font-semibold flex items-center justify-between">
              <span>Settled</span>
              <Landmark className="w-3.5 h-3.5 text-primary" />
            </div>
            <div className="text-xl font-black font-display font-mono text-primary">
              ₹{(metrics.total_settled || 0).toLocaleString()}
            </div>
            <p className="text-[10px] text-muted-foreground">Bank transferred</p>
          </Card>

          <Card className="p-4 rounded-2xl bg-card border border-destructive/20 bg-destructive/5 shadow-xs space-y-1">
            <div className="text-[11px] text-destructive font-semibold flex items-center justify-between">
              <span>On Hold / Failed</span>
              <AlertCircle className="w-3.5 h-3.5 text-destructive" />
            </div>
            <div className="text-xl font-black font-display font-mono text-destructive">
              ₹{((metrics.total_on_hold || 0) + (metrics.total_failed || 0)).toLocaleString()}
            </div>
            <p className="text-[10px] text-destructive/80">Requires review</p>
          </Card>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="p-5 rounded-2xl bg-card border border-border shadow-xs space-y-1">
            <div className="text-xs text-muted-foreground font-semibold">Total Gross Ticket Volume</div>
            <div className="text-3xl font-extrabold font-display font-mono">₹{eventGross}</div>
          </Card>
          <Card className="p-5 rounded-2xl bg-card border border-border shadow-xs space-y-1">
            <div className="text-xs text-muted-foreground font-semibold">Platform Revenue (Commission)</div>
            <div className="text-3xl font-extrabold font-display font-mono text-emerald-600">₹{eventCommission}</div>
          </Card>
          <Card className="p-5 rounded-2xl bg-card border border-border shadow-xs space-y-1">
            <div className="text-xs text-muted-foreground font-semibold">Net Host Payouts</div>
            <div className="text-3xl font-extrabold font-display font-mono text-primary">₹{eventPayout}</div>
          </Card>
        </div>
      )}

      {/* Main Content Area: One Trip, One Settlement */}
      {activeTab === "agencies" ? (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2">
            <div>
              <h2 className="text-base font-bold flex items-center gap-2 text-foreground">
                <Building2 className="w-4.5 h-4.5 text-primary" /> Trip Departures Settlements
                <Badge className="bg-primary/10 text-primary border border-primary/20 text-[10px] font-bold">
                  Recorded ledger
                </Badge>
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Review recorded departure totals. Use the stage preview above to track advance and final payments.
              </p>
            </div>
          </div>
          {/* Filters and Search Bar */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-muted/20 p-3 rounded-2xl border border-border">
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: "all", label: "All Departures" },
                { id: "eligible", label: "Eligible 🟢" },
                { id: "pending", label: "Pending 🟡" },
                { id: "advance_paid", label: "Advance paid 💸" },
                { id: "processing", label: "Processing ⏳" },
                { id: "settled", label: "Settled 🏁" },
                { id: "on_hold", label: "On Hold 🛑" },
                { id: "failed", label: "Failed ❌" },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setStatusFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${statusFilter === tab.id
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                    }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <form onSubmit={handleSearch} className="flex items-center gap-2">
              <div className="relative min-w-[220px]">
                <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-muted-foreground" />
                <Input
                  placeholder="Search agency or trip..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="h-8 text-xs pl-8 rounded-xl bg-background"
                />
              </div>
              <Button type="submit" size="sm" className="h-8 rounded-xl text-xs font-bold px-3">
                Search
              </Button>
            </form>
          </div>

          {/* Settlements Table */}
          <Card className="rounded-2xl border border-border overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-muted/40 border-b border-border text-muted-foreground font-semibold uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="p-4">Agency &amp; Departure</th>
                    <th className="p-4">Trip Count (Seats &amp; Bookings)</th>
                    <th className="p-4">Financial Split</th>
                    <th className="p-4">Bank Details</th>
                    <th className="p-4">Settlement Status</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {loading ? (
                    <tr>
                      <td colSpan={6} className="p-12 text-center text-muted-foreground">
                        <RefreshCw className="w-6 h-6 animate-spin mx-auto text-primary mb-2" />
                        Calculating financial ledger &amp; settlements...
                      </td>
                    </tr>
                  ) : settlements.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-12 text-center text-muted-foreground">
                        <Building2 className="w-8 h-8 text-muted-foreground/40 mx-auto mb-2" />
                        No commercial departure settlements found matching the criteria.
                      </td>
                    </tr>
                  ) : (
                    pagedSettlements.map((s) => (
                      <tr key={s.trip_id} className="hover:bg-muted/20 transition-colors">
                        {/* Agency & Departure */}
                        <td className="p-4">
                          <div className="flex items-center gap-3">
                            <div className="relative w-10 h-10 rounded-xl overflow-hidden bg-muted flex items-center justify-center shrink-0 border border-border">
                              <Building2 className="w-5 h-5 text-muted-foreground" aria-hidden="true" />
                              {s.cover_url && (
                                <img
                                  src={s.cover_url}
                                  alt=""
                                  className="absolute inset-0 w-full h-full object-cover"
                                  onError={(event) => { event.currentTarget.style.display = "none"; }}
                                />
                              )}
                            </div>
                            <div className="space-y-0.5 min-w-0">
                              <div className="font-bold text-foreground truncate max-w-[220px]" title={s.trip_name}>
                                {s.trip_name}
                              </div>
                              <div className="text-[11px] text-muted-foreground font-medium flex items-center gap-1.5 flex-wrap">
                                <span className="font-semibold text-foreground/80">{s.agency_name}</span>
                                <span>•</span>
                                <Badge
                                  variant="outline"
                                  className={`text-[9px] py-0 px-1 font-bold ${s.trip_status === "completed" || s.is_completed
                                    ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20"
                                    : "bg-muted text-muted-foreground"
                                    }`}
                                >
                                  {s.trip_status === "completed" || s.is_completed ? "Departure Completed 🏁" : `Departure: ${s.trip_status}`}
                                </Badge>
                                {String(s.tour_status || "").toUpperCase() === "ARCHIVED" && (
                                  <Badge variant="outline" className="text-[9px] py-0 px-1 bg-amber-500/10 text-amber-700 border-amber-500/20" title="Removed from the active trip catalog; retained for admin and financial history.">
                                    Delete trip
                                  </Badge>
                                )}
                              </div>
                              {s.tour_id && (
                                <div className="text-[10px] text-muted-foreground font-mono break-all">Trip ID: {s.tour_id}</div>
                              )}
                              {s.destination && (
                                <div className="text-[10px] text-muted-foreground/80 truncate max-w-[220px]">
                                  📍 {s.start_location ? `${s.start_location} → ` : ""}{s.destination}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* Seat Sales */}
                        <td className="p-4 space-y-1">
                          <div className="font-mono font-bold text-foreground">
                            {s.confirmed_seats} seats
                            {s.total_seats > 0 && (
                              <span className="text-muted-foreground font-normal text-[10px] ml-1">/ {s.total_seats} cap</span>
                            )}
                          </div>
                          <div className="text-[10px] text-muted-foreground flex items-center gap-1.5 flex-wrap">
                            <span className="font-medium">{s.total_bookings} bookings</span>
                            {s.total_bookings > 0 && (
                              <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-none text-[9px] py-0 px-1.5 font-bold">
                                ✓ Paid Bookings
                              </Badge>
                            )}
                          </div>
                        </td>

                        {/* Financial Split */}
                        <td className="p-4 space-y-1">
                          <div className="font-mono font-bold text-foreground">
                            Gross: ₹{s.gross_sales.toLocaleString()}
                          </div>
                          <div className="text-[11px] font-mono text-emerald-600 flex items-center gap-1 font-semibold">
                            <span>Fee ({s.commission_rate_percentage}%):</span>
                            <span>₹{s.platform_commission.toLocaleString()}</span>
                          </div>
                          <div className="text-[11px] font-mono font-bold text-primary">
                            Net: ₹{s.net_agency_earnings.toLocaleString()}
                          </div>
                        </td>

                        {/* Bank Details */}
                        <td className="p-4">
                          {s.bank_account ? (
                            <button
                              onClick={() => setBankModal({ isOpen: true, trip: s })}
                              className="text-left space-y-0.5 group"
                            >
                              <div className="font-bold text-foreground flex items-center gap-1 group-hover:text-primary transition-colors">
                                <Landmark className="w-3.5 h-3.5 text-muted-foreground" />
                                <span>{s.bank_account.bank_name || "Verified Bank"}</span>
                              </div>
                              <div className="text-[10px] text-muted-foreground font-mono">
                                A/C: •••• {s.bank_account.bank_account_number?.slice(-4) || "XXXX"}
                              </div>
                              <div className="text-[9px]">
                                <Badge
                                  variant="outline"
                                  className={`text-[8px] py-0 px-1 font-bold ${s.bank_account.verification_status === "verified"
                                    ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20"
                                    : "bg-amber-500/10 text-amber-600 border-amber-500/20"
                                    }`}
                                >
                                  {s.bank_account.verification_status === "verified" ? "✓ Bank Verified" : "Verification Pending"}
                                </Badge>
                              </div>
                            </button>
                          ) : (
                            <Badge variant="outline" className="text-[10px] text-destructive bg-destructive/5">
                              No Bank Account
                            </Badge>
                          )}
                        </td>

                        {/* Settlement Status */}
                        <td className="p-4 space-y-1">
                          {s.local_holds?.trip?.active && <Badge className="bg-amber-50 text-amber-900 border border-amber-200 text-[10px]">Local trip hold</Badge>}
                          {s.local_holds?.partner?.active && <Badge className="bg-amber-50 text-amber-900 border border-amber-200 text-[10px]">Local partner hold</Badge>}
                          {s.settlement_status === "ELIGIBLE" && !s.local_holds?.trip?.active && !s.local_holds?.partner?.active && (
                            <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 text-[10px] font-bold">
                              Eligible for Payout 🟢
                            </Badge>
                          )}
                          {s.settlement_status === "PENDING" && (
                            <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 text-[10px] font-bold">
                              Pending Departure 🟡
                            </Badge>
                          )}
                          {s.settlement_status === "NO_EARNINGS" && (
                            <Badge variant="outline" className="bg-muted text-muted-foreground text-[10px] font-bold">
                              Nothing to pay · no paid bookings
                            </Badge>
                          )}
                          {s.settlement_status === "ADVANCE_PAID" && (
                            <div className="space-y-0.5">
                              <Badge className="bg-sky-500/15 text-sky-700 dark:text-sky-300 border border-sky-500/30 text-[10px] font-bold">
                                Advance paid 💸
                              </Badge>
                              <div className="text-[10px] text-muted-foreground font-mono">
                                ₹{(s.paid_amount || 0).toLocaleString("en-IN")} of ₹{(s.net_agency_earnings || 0).toLocaleString("en-IN")}
                              </div>
                            </div>
                          )}
                          {s.settlement_status === "PROCESSING" && (
                            <Badge className="bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-500/30 text-[10px] font-bold">
                              Processing ⏳
                            </Badge>
                          )}
                          {s.settlement_status === "SETTLED" && (
                            <div className="space-y-0.5">
                              <Badge className="bg-primary/10 text-primary border border-primary/20 text-[10px] font-bold">
                                Settled 🏁
                              </Badge>
                              {s.payout_reference && (
                                <div className="text-[9px] text-muted-foreground font-mono truncate max-w-[120px]" title={s.payout_reference}>
                                  Ref: {s.payout_reference}
                                </div>
                              )}
                            </div>
                          )}
                          {s.settlement_status === "ON_HOLD" && (
                            <Badge className="bg-destructive/15 text-destructive border border-destructive/30 text-[10px] font-bold">
                              On Hold 🛑
                            </Badge>
                          )}
                          {s.settlement_status === "FAILED" && (
                            <Badge className="bg-destructive text-white border-none text-[10px] font-bold">
                              Failed ❌
                            </Badge>
                          )}
                        </td>

                        {/* Actions column */}
                        <td className="p-4 text-right">
                          <div className="flex justify-end gap-2">
                            {canPay && s.departure_id && s.net_agency_earnings > 0 && !["SETTLED", "NO_EARNINGS"].includes(s.settlement_status) && (
                              <Button size="sm" data-testid={`pay-trip-${s.departure_id}`} onClick={() => setPayTrip(s)} className="gap-1.5">
                                <Landmark className="w-3.5 h-3.5" /> Pay
                              </Button>
                            )}
                            <Button size="sm" variant="outline" onClick={() => setPreviewTripId(s.trip_id)}>Preview &amp; holds</Button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            {!loading && settlements.length > PAGE_SIZE && (
              <nav aria-label="Departure settlements pages" className="flex items-center justify-between gap-3 border-t border-border p-3 text-xs">
                <span className="text-muted-foreground">
                  Showing {(currentPage - 1) * PAGE_SIZE + 1}–{Math.min(currentPage * PAGE_SIZE, settlements.length)} of {settlements.length} departures
                </span>
                <div className="flex items-center gap-2">
                  <Button size="sm" variant="outline" className="h-8 rounded-xl text-xs" disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)}>Previous</Button>
                  <span className="font-semibold tabular-nums">Page {currentPage} of {pageCount}</span>
                  <Button size="sm" variant="outline" className="h-8 rounded-xl text-xs" disabled={currentPage >= pageCount} onClick={() => setPage(currentPage + 1)}>Next</Button>
                </div>
              </nav>
            )}
          </Card>

        </div>
      ) : (
        /* Event Tickets Audit Table */
        <Card className="rounded-2xl border border-border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-muted/40 border-b border-border text-muted-foreground font-semibold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="p-4">Transaction ID</th>
                  <th className="p-4">Event Title</th>
                  <th className="p-4">Gross Total</th>
                  <th className="p-4">Commission</th>
                  <th className="p-4">Net Host Payout</th>
                  <th className="p-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-muted-foreground">
                      Loading event records...
                    </td>
                  </tr>
                ) : eventBookings.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-muted-foreground">
                      No event payout records found.
                    </td>
                  </tr>
                ) : (
                  eventBookings.map((b) => (
                    <tr key={b.booking_id} className="hover:bg-muted/20">
                      <td className="p-4 font-mono font-bold">{b.payment_id || (b.booking_id || "").toUpperCase()}</td>
                      <td className="p-4 font-bold text-foreground">{b.event?.title || "Community Event"}</td>
                      <td className="p-4 font-mono font-bold text-foreground">₹{round2(b.total_price)}</td>
                      <td className="p-4 font-mono text-emerald-600 font-bold">₹{round2(b.commission_amount)}</td>
                      <td className="p-4 font-mono text-primary font-bold">₹{round2(b.settlement_amount)}</td>
                      <td className="p-4">
                        <Badge className="bg-emerald-500/15 text-emerald-600 border-none font-bold text-[10px]">
                          {b.settlement_status === "completed" ? "Settled 🟢" : "Pending 🟡"}
                        </Badge>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* View Bank Account Modal */}
      <Dialog
        open={bankModal.isOpen}
        onOpenChange={(open) => !open && setBankModal((prev) => ({ ...prev, isOpen: false }))}
      >
        <DialogContent className="sm:max-w-md rounded-3xl">
          <DialogHeader>
            <DialogTitle className="font-display font-bold text-lg flex items-center gap-2">
              <Landmark className="w-5 h-5 text-primary" /> Agency Bank Details
            </DialogTitle>
            <DialogDescription className="text-xs">
              Recorded bank details for <strong>{bankModal.trip?.agency_name}</strong>
            </DialogDescription>
          </DialogHeader>

          {bankModal.trip?.bank_account ? (
            <div className="space-y-3 py-2 text-xs">
              <div className="p-4 rounded-2xl bg-muted/40 border border-border space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Account Holder:</span>
                  <span className="font-bold text-foreground">{bankModal.trip.bank_account.account_holder_name}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Bank Name:</span>
                  <span className="font-bold text-foreground">{bankModal.trip.bank_account.bank_name}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Account Number:</span>
                  <span className="font-mono font-bold text-foreground">{bankModal.trip.bank_account.bank_account_number}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">IFSC Code:</span>
                  <span className="font-mono font-bold text-foreground">{bankModal.trip.bank_account.ifsc_code}</span>
                </div>
                {bankModal.trip.bank_account.upi_id && (
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground">UPI ID:</span>
                    <span className="font-mono font-bold text-foreground">{bankModal.trip.bank_account.upi_id}</span>
                  </div>
                )}
                <div className="flex justify-between items-center pt-1 border-t border-border/40">
                  <span className="text-muted-foreground">Account Type:</span>
                  <div className="flex items-center gap-1.5">
                    {bankModal.trip.bank_account.is_primary && (
                      <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 text-[9px] font-bold py-0 px-1.5 rounded-sm">
                        Primary Account
                      </Badge>
                    )}
                    <Badge
                      variant="outline"
                      className={`text-[9px] uppercase font-bold px-1.5 py-0 rounded-sm ${bankModal.trip.bank_account.verification_status === "verified"
                        ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/30"
                        : bankModal.trip.bank_account.verification_status === "rejected" ||
                          bankModal.trip.bank_account.verification_status === "failed"
                          ? "bg-destructive/10 text-destructive border-destructive/30"
                          : "bg-amber-500/10 text-amber-600 border-amber-500/30"
                        }`}
                    >
                      {bankModal.trip.bank_account.verification_status || "Pending"}
                    </Badge>
                  </div>
                </div>
              </div>

              {bankModal.trip.bank_account.verification_status === "verified" ? (
                <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-300 flex items-center gap-2 font-bold text-[11px]">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>Recorded bank status does not authorize a settlement release.</span>
                </div>
              ) : bankModal.trip.bank_account.verification_status === "rejected" ||
                bankModal.trip.bank_account.verification_status === "failed" ? (
                <div className="p-3 rounded-2xl bg-destructive/10 border border-destructive/20 text-destructive flex items-center gap-2 font-bold text-[11px]">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>Bank details unverified or rejected. Payouts are held until updated.</span>
                </div>
              ) : (
                <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-700 dark:text-amber-300 flex items-center gap-2 font-bold text-[11px]">
                  <Clock className="w-4 h-4 shrink-0" />
                  <span>Bank account verification pending. Payouts will process once verified.</span>
                </div>
              )}
            </div>
          ) : (
            <div className="py-6 text-center text-muted-foreground text-xs">
              No bank account on file for this agency.
            </div>
          )}

          <DialogFooter>
            <Button
              onClick={() => setBankModal({ isOpen: false, trip: null })}
              className="rounded-xl text-xs font-bold w-full"
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Individual Passenger Bookings Modal */}
      <Dialog
        open={bookingsModal.isOpen}
        onOpenChange={(open) => {
          if (!open) setBookingsModal({ isOpen: false, departure: null });
        }}
      >
        <DialogContent className="max-w-3xl rounded-3xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display font-bold text-base flex items-center gap-2">
              <Receipt className="w-5 h-5 text-primary" /> Departure Passenger Bookings &amp; Payments
            </DialogTitle>
            <DialogDescription className="text-xs">
              {bookingsModal.departure?.trip_name} · Agency: {bookingsModal.departure?.agency_name}
            </DialogDescription>
          </DialogHeader>

          {bookingsModal.departure && (
            <div className="space-y-4 pt-1">
              <div className="grid grid-cols-3 gap-3 bg-muted/30 p-3 rounded-2xl border border-border text-xs">
                <div>
                  <span className="text-muted-foreground block text-[10px]">Total Gross Collected</span>
                  <span className="font-mono font-bold text-foreground text-sm">
                    ₹{bookingsModal.departure.gross_sales?.toLocaleString()}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground block text-[10px]">Platform Fee ({bookingsModal.departure.commission_rate_percentage}%)</span>
                  <span className="font-mono font-bold text-emerald-600 text-sm">
                    ₹{bookingsModal.departure.platform_commission?.toLocaleString()}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground block text-[10px]">Net Payable to Agency</span>
                  <span className="font-mono font-black text-primary text-sm">
                    ₹{bookingsModal.departure.net_agency_earnings?.toLocaleString()}
                  </span>
                </div>
              </div>

              {!bookingsModal.departure.bookings || bookingsModal.departure.bookings.length === 0 ? (
                <div className="py-8 text-center text-xs text-muted-foreground">
                  No confirmed bookings recorded for this departure.
                </div>
              ) : (
                <div className="rounded-2xl border border-border overflow-hidden">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-muted/50 border-b border-border text-muted-foreground text-[10px] uppercase font-semibold">
                      <tr>
                        <th className="p-3">Booking Ref</th>
                        <th className="p-3">Traveler</th>
                        <th className="p-3">Seats</th>
                        <th className="p-3">Amount</th>
                        <th className="p-3">Platform Fee</th>
                        <th className="p-3">Net</th>
                        <th className="p-3">Payment ID / Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60">
                      {bookingsModal.departure.bookings.map((b) => (
                        <tr key={b.booking_id} className="hover:bg-muted/20">
                          <td className="p-3 font-mono font-bold text-foreground">
                            {b.booking_reference}
                          </td>
                          <td className="p-3">
                            <div className="font-semibold text-foreground">{b.traveler_name}</div>
                            {b.traveler_email && (
                              <div className="text-[10px] text-muted-foreground">{b.traveler_email}</div>
                            )}
                          </td>
                          <td className="p-3 font-mono">{b.seats} seats</td>
                          <td className="p-3 font-mono font-bold">₹{b.total_price?.toLocaleString()}</td>
                          <td className="p-3 font-mono text-emerald-600 font-semibold">₹{(b.commission ?? 0).toLocaleString()}</td>
                          <td className="p-3 font-mono font-bold text-primary">₹{(b.net_amount ?? b.total_price).toLocaleString()}</td>
                          <td className="p-3 space-y-0.5">
                            <div className="font-mono text-[10px] text-muted-foreground truncate max-w-[120px]" title={b.provider_payment_id}>
                              {b.provider_payment_id || b.payment_provider}
                            </div>
                            {b.paid_at && (
                              <div className="text-[9px] text-muted-foreground">
                                {new Date(b.paid_at).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                              </div>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          <DialogFooter>
            <Button
              onClick={() => setBookingsModal({ isOpen: false, departure: null })}
              className="rounded-xl text-xs font-bold w-full"
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Trip-wise payout */}
      <Dialog open={Boolean(payTrip)} onOpenChange={(open) => { if (!open) setPayTrip(null); }}>
        <DialogContent className="max-w-3xl rounded-3xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display font-bold text-base flex items-center gap-2">
              <Landmark className="w-4 h-4 text-primary" /> Pay {payTrip?.trip_name}
            </DialogTitle>
            <DialogDescription className="text-xs">
              {payTrip?.agency_name} · Pay the advance or final balance now. Amounts are refreshed from verified Cashfree bookings.
            </DialogDescription>
          </DialogHeader>
          {payTrip && <DeparturePayoutsPanel key={payTrip.departure_id} departureId={payTrip.departure_id} onPaid={() => fetchSettlements(true)} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}
