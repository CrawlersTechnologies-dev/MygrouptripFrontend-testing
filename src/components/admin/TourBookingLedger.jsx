import React, { useEffect, useState } from "react";
import { Compass, RefreshCw } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { getAdminTourBookingLedger, formatApiError } from "@/lib/api";

const GATEWAY_LABELS = { cashfree: "Cashfree", razorpay: "Razorpay" };
const inr = (v) => (v == null ? "—" : `₹${Number(v).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`);
const day = (v) => (v ? new Date(v).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—");

/** Paid tour-package bookings with the commission fixed at payment time. */
export default function TourBookingLedger() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await getAdminTourBookingLedger({ limit: 100 }));
    } catch (err) {
      setError(formatApiError(err, "Failed to load tour bookings"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const totals = data?.totals;
  const rows = data?.bookings || [];

  return (
    <Card className="p-4 border-border space-y-3" data-testid="tour-booking-ledger">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold flex items-center gap-2 text-foreground">
            <Compass className="w-4 h-4 text-primary" /> Tour package bookings &amp; commission
          </h2>
          <p className="text-[11px] text-muted-foreground">
            Paid bookings only. Commission is the rate charged when each booking was paid
            {data?.platform_commission_rate != null ? `; platform default is now ${data.platform_commission_rate}%` : ""}.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={load} disabled={loading} className="h-8 text-xs gap-1.5">
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
        </Button>
      </div>

      {totals && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
          <div className="rounded-xl bg-muted/40 p-2.5"><div className="text-muted-foreground">Paid bookings</div><div className="font-bold text-base">{totals.bookings}</div></div>
          <div className="rounded-xl bg-muted/40 p-2.5"><div className="text-muted-foreground">Gross</div><div className="font-bold text-base">{inr(totals.gross_inr)}</div></div>
          <div className="rounded-xl bg-muted/40 p-2.5"><div className="text-muted-foreground">Commission</div><div className="font-bold text-base text-primary">{inr(totals.commission_inr)}</div></div>
          <div className="rounded-xl bg-muted/40 p-2.5"><div className="text-muted-foreground">Net to agencies</div><div className="font-bold text-base">{inr(totals.net_payable_inr)}</div></div>
        </div>
      )}

      {error ? (
        <p className="text-xs text-destructive">{error}</p>
      ) : loading && !data ? (
        <p className="text-xs text-muted-foreground">Loading…</p>
      ) : rows.length === 0 ? (
        <p className="text-xs text-muted-foreground">No paid tour bookings yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="text-muted-foreground border-b border-border">
              <tr>
                <th className="py-2 pr-3">Booking ID</th>
                <th className="py-2 pr-3">Agency / tour</th>
                <th className="py-2 pr-3">Departure</th>
                <th className="py-2 pr-3 text-right">Gross</th>
                <th className="py-2 pr-3 text-right">Commission</th>
                <th className="py-2 pr-3 text-right">Net</th>
                <th className="py-2 pr-3">Payment</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((b) => (
                <tr key={b.booking_id}>
                  <td className="py-2 pr-3">
                    <div className="font-mono font-bold text-foreground">
                      {b.booking_reference ? (b.booking_reference.startsWith("#") ? b.booking_reference : `#${b.booking_reference}`) : "—"}
                    </div>
                    <div className="text-muted-foreground">{b.traveler_name || "—"} · {b.seats ?? "—"} seat(s)</div>
                  </td>
                  <td className="py-2 pr-3">
                    <div className="font-semibold">{b.agency_name || "—"}</div>
                    <div className="text-muted-foreground truncate max-w-[220px]">{b.tour_title || "—"}</div>
                  </td>
                  <td className="py-2 pr-3 whitespace-nowrap">{day(b.departure_date)}</td>
                  <td className="py-2 pr-3 text-right font-mono">{inr(b.gross_inr)}</td>
                  <td className="py-2 pr-3 text-right font-mono">
                    {b.commission_inr == null ? <span className="text-muted-foreground" title="Paid before commission was recorded per booking">Not recorded</span> : <>{inr(b.commission_inr)} <span className="text-muted-foreground">({b.commission_rate}%)</span></>}
                  </td>
                  <td className="py-2 pr-3 text-right font-mono">{inr(b.net_payable_inr)}</td>
                  <td className="py-2 pr-3">
                    <div>{b.payment_provider ? GATEWAY_LABELS[b.payment_provider] || b.payment_provider : "—"}</div>
                    {b.payment_reference && <div className="font-mono text-muted-foreground truncate max-w-[140px]" title={b.payment_reference}>{b.payment_reference}</div>}
                    <div className="text-muted-foreground">{day(b.paid_at)}</div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
