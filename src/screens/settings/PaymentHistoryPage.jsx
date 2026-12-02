import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import AccountShell from "@/components/account/AccountShell";
import {
  CreditCard,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Search,
  Calendar,
  MapPin,
  Building2,
  Copy,
  ExternalLink,
  Receipt,
  Download,
  AlertCircle,
  RefreshCw,
  Clock,
  ArrowRight,
} from "lucide-react";
import { toast } from "sonner";
import { getPaymentHistory } from "@/lib/api";
import { displayOrderReference, formatOrderReference } from "@/utils/reference";

export default function PaymentHistoryPage() {
  const router = useRouter();
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL"); // "ALL" | "PAID" | "FAILED" | "REFUNDED"
  const [selectedPayment, setSelectedPayment] = useState(null);

  const fetchHistory = async (isManual = false) => {
    try {
      if (isManual) setRefreshing(true);
      else setLoading(true);

      const res = await getPaymentHistory();
      const list = res?.history || [];
      setPayments(list);

      if (isManual) {
        toast.success("Payment history refreshed!");
      }
    } catch (err) {
      toast.error("Failed to load payment history");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const copyToClipboard = (text, label) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    toast.success(`${label} copied to clipboard!`);
  };

  // Filter & Search logic
  const filteredPayments = payments.filter((item) => {
    if (statusFilter !== "ALL" && item.status !== statusFilter) {
      return false;
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const tripMatch = (item.trip_name || "").toLowerCase().includes(q);
      const destMatch = (item.destination || item.start_location || "").toLowerCase().includes(q);
      const opMatch = (item.operator_name || "").toLowerCase().includes(q);
      const refMatch = (item.order_reference || item.order_id || item.payment_id || "").toLowerCase().includes(q);
      return tripMatch || destMatch || opMatch || refMatch;
    }

    return true;
  });

  // Calculate high-level summary metrics
  const totalPaid = payments
    .filter((p) => p.status === "PAID")
    .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
  const paidCount = payments.filter((p) => p.status === "PAID").length;
  const failedCount = payments.filter((p) => p.status === "FAILED").length;
  const refundedCount = payments.filter((p) => p.status === "REFUNDED").length;

  const formatDate = (isoString) => {
    if (!isoString) return "N/A";
    try {
      const d = new Date(isoString);
      return d.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
    } catch {
      return isoString;
    }
  };

  const formatDateTime = (isoString) => {
    if (!isoString) return "N/A";
    try {
      const d = new Date(isoString);
      return d.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return isoString;
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case "PAID":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
            <CheckCircle2 className="w-3 h-3" /> PAID
          </span>
        );
      case "REFUNDED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
            <RotateCcw className="w-3 h-3" /> REFUNDED
          </span>
        );
      case "PENDING":
      case "REFUND_PENDING":
      default:
        return <span className="text-xs font-bold text-amber-700">{status === "REFUND_PENDING" ? "REFUND PROCESSING" : "PAYMENT PENDING"}</span>;
      case "FAILED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20">
            <XCircle className="w-3 h-3" /> FAILED
          </span>
        );
    }
  };

  return (
    <AccountShell
      title="Payment History"
      description="Your trip payments, receipts and refund statuses."
      actions={
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => fetchHistory(true)}
          disabled={refreshing}
          className="rounded-xl font-bold text-xs gap-1.5 self-start sm:self-auto shrink-0 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      }
    >
    <div className="w-full min-w-0 space-y-6">

      {/* Summary Stat Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card className="p-4 rounded-2xl border-border bg-card shadow-none space-y-1">
          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block">
            Total Paid
          </span>
          <div className="text-xl font-black text-foreground">
            ₹{totalPaid.toLocaleString("en-IN")}
          </div>
        </Card>
        <Card className="p-4 rounded-2xl border-border bg-card shadow-none space-y-1">
          <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider block">
            Successful
          </span>
          <div className="text-xl font-black text-emerald-600 dark:text-emerald-400">
            {paidCount}
          </div>
        </Card>
        <Card className="p-4 rounded-2xl border-border bg-card shadow-none space-y-1">
          <span className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 uppercase tracking-wider block">
            Failed
          </span>
          <div className="text-xl font-black text-rose-600 dark:text-rose-400">
            {failedCount}
          </div>
        </Card>
        <Card className="p-4 rounded-2xl border-border bg-card shadow-none space-y-1">
          <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-400 uppercase tracking-wider block">
            Refunded
          </span>
          <div className="text-xl font-black text-amber-600 dark:text-amber-400">
            {refundedCount}
          </div>
        </Card>
      </div>

      {/* Filters & Search Controls */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
          <Input
            placeholder="Search payments by trip, operator, or booking ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 rounded-xl text-xs h-10 border-border bg-card"
          />
        </div>

        {/* Status Filter Pills */}
        <div className="flex items-center gap-1.5 p-1 bg-secondary/50 border border-border rounded-xl self-start sm:self-auto overflow-x-auto">
          {["ALL", "PAID", "PENDING", "FAILED", "REFUNDED"].map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer shrink-0 ${statusFilter === status
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {/* Transaction List / Table */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="p-4 rounded-2xl border-border bg-card space-y-2">
              <Skeleton className="h-5 w-1/3" />
              <Skeleton className="h-4 w-1/2" />
            </Card>
          ))}
        </div>
      ) : filteredPayments.length === 0 ? (
        <Card className="p-10 rounded-3xl border-border bg-card text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-secondary text-muted-foreground flex items-center justify-center mx-auto">
            <CreditCard className="w-6 h-6 opacity-60" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-bold text-foreground">No payment records found</h3>
            <p className="text-xs text-muted-foreground max-w-sm mx-auto">
              {searchQuery || statusFilter !== "ALL"
                ? "Try clearing your search query or switching status filters."
                : "Your verified trip payments, failed transactions, and refunds will appear here."}
            </p>
          </div>
          {(searchQuery || statusFilter !== "ALL") && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setSearchQuery("");
                setStatusFilter("ALL");
              }}
              className="rounded-xl font-bold text-xs"
            >
              Reset Filters
            </Button>
          )}
        </Card>
      ) : (
        <Card className="border-border shadow-none divide-y divide-border overflow-hidden rounded-2xl">
          {filteredPayments.map((item) => (
            <div
              key={item.order_id}
              onClick={() => setSelectedPayment(item)}
              className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-muted/40 transition-colors cursor-pointer group"
            >
              <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                <div
                  className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border ${item.status === "PAID"
                      ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                      : item.status === "REFUNDED"
                        ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20"
                        : "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20"
                    }`}
                >
                  {item.status === "PAID" ? (
                    <CheckCircle2 className="w-5 h-5" />
                  ) : item.status === "REFUNDED" ? (
                    <RotateCcw className="w-5 h-5" />
                  ) : (
                    <XCircle className="w-5 h-5" />
                  )}
                </div>

                <div className="min-w-0 space-y-0.5">
                  <h4 className="text-sm font-bold text-foreground truncate group-hover:text-primary transition-colors">
                    {item.trip_name}
                  </h4>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
                    <span className="font-mono text-[11px] font-semibold">
                      {displayOrderReference(item.order_reference, item.booking_reference)}
                    </span>
                    <span className="text-muted-foreground/40">•</span>
                    <span>{formatDate(item.created_at)}</span>
                    {item.operator_name && (
                      <>
                        <span className="text-muted-foreground/40">•</span>
                        <span className="truncate max-w-[150px]">{item.operator_name}</span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-1 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-border/50">
                <div className="text-base font-black text-foreground">
                  ₹{Number(item.amount || 0).toLocaleString("en-IN")}
                </div>
                <div>{getStatusBadge(item.status)}</div>
              </div>
            </div>
          ))}
        </Card>
      )}

      {/* Payment Details Modal */}
      {selectedPayment && (
        <Dialog open={Boolean(selectedPayment)} onOpenChange={(open) => !open && setSelectedPayment(null)}>
          <DialogContent className="max-w-lg p-6 rounded-3xl bg-card border-border shadow-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader className="space-y-2 text-left pr-8">
              <div className="flex items-center justify-between">
                {getStatusBadge(selectedPayment.status)}
                <span className="text-xs text-muted-foreground font-medium">
                  {formatDateTime(selectedPayment.created_at)}
                </span>
              </div>
              <DialogTitle className="font-display text-xl font-bold text-foreground">
                Payment Details
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                {selectedPayment.status === "PAID"
                  ? "This payment was verified and confirmed by the payment gateway."
                  : selectedPayment.status === "REFUNDED"
                    ? "This booking was cancelled and refund was processed to your original payment method."
                    : selectedPayment.status === "FAILED"
                      ? "This payment attempt was not completed or was rejected by your bank."
                      : "This payment or refund is still awaiting confirmation."}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-2 text-xs">
              {/* Trip Reference Box */}
              <div className="p-3.5 rounded-2xl bg-secondary/40 border border-border flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold shrink-0">
                  <Calendar className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <h5 className="font-bold text-foreground truncate">{selectedPayment.trip_name}</h5>
                  <p className="text-[11px] text-muted-foreground truncate">
                    {selectedPayment.start_location}  {selectedPayment.destination}
                  </p>
                </div>
              </div>

              {/* Transaction Key Details */}
              <div className="p-4 rounded-2xl border border-border bg-card space-y-2.5">
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Booking ID</span>
                  <button
                    type="button"
                    disabled={!formatOrderReference(selectedPayment.order_reference, selectedPayment.booking_reference)}
                    onClick={() =>
                      copyToClipboard(
                        formatOrderReference(selectedPayment.order_reference, selectedPayment.booking_reference),
                        "Booking ID"
                      )
                    }
                    className="font-mono font-bold text-foreground flex items-center gap-1 hover:text-primary transition-colors cursor-pointer"
                  >
                    {displayOrderReference(selectedPayment.order_reference, selectedPayment.booking_reference)}
                    <Copy className="w-3 h-3" />
                  </button>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Payment ID</span>
                  <span className="font-mono text-muted-foreground truncate max-w-[200px]">
                    {selectedPayment.payment_id}
                  </span>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Payment Method</span>
                  <span className="font-semibold text-foreground">
                    {selectedPayment.payment_method || "Online Gateway"}
                  </span>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Operator / Host</span>
                  <span className="font-semibold text-foreground truncate max-w-[200px]">
                    {selectedPayment.operator_name || "Travel Agency"}
                  </span>
                </div>

                {selectedPayment.failure_reason && (
                  <div className="pt-2 border-t border-border/60">
                    <span className="text-rose-600 dark:text-rose-400 font-semibold block mb-0.5">
                      Failure Reason
                    </span>
                    <span className="text-muted-foreground">{selectedPayment.failure_reason}</span>
                  </div>
                )}

                {selectedPayment.refund_reason && (
                  <div className="pt-2 border-t border-border/60">
                    <span className="text-amber-600 dark:text-amber-400 font-semibold block mb-0.5">
                      Refund Information
                    </span>
                    <span className="text-muted-foreground">
                      ₹{Number(selectedPayment.refund_amount || selectedPayment.amount).toLocaleString("en-IN")} refunded
                      {selectedPayment.refunded_at ? ` on ${formatDate(selectedPayment.refunded_at)}` : ""}
                      {selectedPayment.refund_reason ? ` (${selectedPayment.refund_reason})` : ""}
                    </span>
                  </div>
                )}
              </div>

              {/* Itemized Price Breakdown */}
              <div className="p-4 rounded-2xl bg-secondary/30 border border-border/70 space-y-2">
                <div className="flex justify-between text-muted-foreground">
                  <span>
                    Fare ({selectedPayment.seats || 1} Seat{selectedPayment.seats > 1 ? "s" : ""})
                  </span>
                  <span className="font-semibold text-foreground">
                    ₹{Number(selectedPayment.amount || 0).toLocaleString("en-IN")}
                  </span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>Platform & Service Fee</span>
                  <span className="text-emerald-600 dark:text-emerald-400 font-semibold">FREE (₹0)</span>
                </div>
                <div className="border-t border-border/60 pt-2 flex justify-between items-center text-sm">
                  <span className="font-bold text-foreground">Total Amount</span>
                  <span className="font-black text-foreground text-base">
                    ₹{Number(selectedPayment.amount || 0).toLocaleString("en-IN")}
                  </span>
                </div>
              </div>
            </div>

            <DialogFooter className="flex flex-col sm:flex-row gap-2 pt-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setSelectedPayment(null)}
                className="rounded-2xl text-xs h-10"
              >
                Close
              </Button>

              {selectedPayment.status === "PAID" ? (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      window.print();
                    }}
                    className="rounded-2xl font-bold text-xs h-10 gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" /> Download Receipt
                  </Button>
                  <Button
                    type="button"
                    onClick={() => {
                      setSelectedPayment(null);
                      router.push(`/user/my-bookings?order_id=${selectedPayment.order_id}`);
                    }}
                    className="rounded-2xl font-bold text-xs h-10 px-5 bg-primary text-primary-foreground shadow-xs gap-1.5 cursor-pointer"
                  >
                    <Receipt className="w-3.5 h-3.5" /> View Booking Pass
                  </Button>
                </>
              ) : selectedPayment.status === "FAILED" ? (
                <Button
                  type="button"
                  onClick={() => {
                    setSelectedPayment(null);
                    router.push(`/trips/${selectedPayment.trip_id}`);
                  }}
                  className="rounded-2xl font-bold text-xs h-10 px-6 bg-primary text-primary-foreground shadow-xs gap-1.5 cursor-pointer"
                >
                  <ArrowRight className="w-3.5 h-3.5" /> Retry Booking
                </Button>
              ) : null}
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
    </AccountShell>
  );
}
