import React, { useState, useEffect } from "react";
import { getAdminBookings, reviewAdminRefund, formatApiError } from "@/lib/api";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Ticket, RotateCcw, CheckCircle2, XCircle } from "lucide-react";

const REFUND_BADGES = {
  requested: { label: "Refund Requested", className: "bg-amber-500/15 text-amber-600 border-amber-500/30" },
  processing: { label: "Refund Processing", className: "bg-amber-500/15 text-amber-600 border-amber-500/30" },
  pending: { label: "Refund Pending", className: "bg-amber-500/15 text-amber-600 border-amber-500/30" },
  failed: { label: "Refund Failed", className: "bg-red-500/15 text-red-600 border-red-500/30" },
  refunded: { label: "Refunded", className: "bg-red-500/15 text-red-600 border-red-500/30" },
};
const OPEN_REFUND_STATES = ["requested", "failed"];
const IN_FLIGHT_REFUND_STATES = ["processing", "pending"];

export default function AdminTickets() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [actingOn, setActingOn] = useState(null);

  const fetchBookings = async () => {
    try {
      setLoading(true);
      const data = await getAdminBookings({ refund_status: filter });
      setBookings(data || []);
    } catch (err) {
      toast.error("Failed to load bookings log");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, [filter]);

  const handleRefundAction = async (bookingId, action) => {
    if (actingOn) return;
    setActingOn(bookingId);
    try {
      const updated = await reviewAdminRefund(bookingId, action);
      if (action === "reject") toast.success("Refund rejected");
      else if (updated?.refund_status === "refunded") toast.success("Refund completed");
      else toast.success("Refund sent to the payment gateway and pending confirmation");
    } catch (err) {
      toast.error(formatApiError(err) || "Failed to process refund");
    } finally {
      setActingOn(null);
      fetchBookings();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold font-display tracking-tight flex items-center gap-2">
            <Ticket className="w-6 h-6 text-primary" /> Ticket Sales & Refund Queue
          </h1>
          <p className="text-xs text-muted-foreground">Monitor platform ticket sales, QR validations, and process attendee refund requests.</p>
        </div>
      </div>

      <Card className="p-4 rounded-2xl border border-border flex gap-2">
        {["all", "requested", "pending", "failed", "refunded"].map((f) => (
          <Button
            key={f}
            size="sm"
            variant={filter === f ? "default" : "outline"}
            onClick={() => setFilter(f)}
            className="rounded-xl text-xs capitalize"
          >
            {f === "requested" ? "Refund Requests" : f === "pending" ? "Awaiting Gateway" : f === "failed" ? "Failed Refunds" : f}
          </Button>
        ))}
      </Card>

      <Card className="rounded-2xl border border-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-muted/40 border-b border-border text-muted-foreground font-semibold uppercase">
              <tr>
                <th className="p-4">Booking ID</th>
                <th className="p-4">Attendee</th>
                <th className="p-4">Event & Pass</th>
                <th className="p-4">Amount</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Refund Decision</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {loading ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-muted-foreground">Loading ticket sales log...</td>
                </tr>
              ) : bookings.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-muted-foreground">No bookings found.</td>
                </tr>
              ) : (
                bookings.map((b) => (
                  <tr key={b.booking_id} className="hover:bg-muted/20">
                    <td className="p-4 font-mono font-bold text-foreground">{b.booking_id.toUpperCase()}</td>
                    <td className="p-4">
                      <div className="font-bold text-foreground">{b.user?.name}</div>
                      <div className="text-[11px] text-muted-foreground">{b.user?.email}</div>
                    </td>
                    <td className="p-4">
                      <div className="font-bold text-foreground">{b.event?.title}</div>
                      <div className="text-[11px] text-muted-foreground">{b.ticket_type?.name} (x{b.ticket_count})</div>
                    </td>
                    <td className="p-4 font-mono font-bold text-foreground">₹{b.total_price}</td>
                    <td className="p-4">
                      <Badge
                        className={`text-[10px] font-bold ${
                          REFUND_BADGES[b.refund_status]?.className || "bg-emerald-500/15 text-emerald-600 border-emerald-500/30"
                        }`}
                      >
                        {REFUND_BADGES[b.refund_status]?.label || b.status}
                      </Badge>
                    </td>
                    <td className="p-4 text-right space-x-2">
                      {OPEN_REFUND_STATES.includes(b.refund_status) && ["confirmed", "checked_in"].includes(b.status) && (
                        <>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={Boolean(actingOn)}
                            onClick={() => handleRefundAction(b.booking_id, "reject")}
                            className="rounded-xl text-[11px] h-8 text-destructive"
                          >
                            Reject
                          </Button>
                          <Button
                            size="sm"
                            disabled={Boolean(actingOn)}
                            onClick={() => handleRefundAction(b.booking_id, "approve")}
                            className="rounded-xl text-[11px] h-8 bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
                          >
                            {actingOn === b.booking_id ? "Processing…" : b.refund_status === "failed" ? "Retry Refund" : "Approve Refund 💸"}
                          </Button>
                        </>
                      )}
                      {IN_FLIGHT_REFUND_STATES.includes(b.refund_status) && (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={Boolean(actingOn)}
                          onClick={() => handleRefundAction(b.booking_id, "approve")}
                          className="rounded-xl text-[11px] h-8"
                        >
                          {actingOn === b.booking_id ? "Checking…" : "Check Status"}
                        </Button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
