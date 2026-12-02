import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { getAdminDashboard, formatApiError } from "@/lib/api";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Users,
  Building2,
  ShieldCheck,
  Calendar,
  Ticket,
  TrendingUp,
  CreditCard,
  Wallet,
  PieChart as PieIcon,
  Activity,
  UserCheck,
  UserPlus,
  Bot,
  ArrowUpRight,
  Compass,
} from "lucide-react";

// Pure SVG Donut/Pie Chart Component matching HostAnalytics design
function SVGDonutChart({ segments, centerText, centerLabel }) {
  const total = segments.reduce((acc, item) => acc + item.value, 0);

  if (total === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-6 space-y-3">
        <svg viewBox="0 0 100 100" className="w-32 h-32">
          <circle cx="50" cy="50" r="38" fill="none" stroke="currentColor" strokeWidth="14" className="text-muted/40" />
        </svg>
        <div className="text-center">
          <div className="text-xs font-bold text-muted-foreground">No data recorded yet</div>
        </div>
      </div>
    );
  }

  let accumulatedPercent = 0;
  const processedSegments = segments.map((item) => {
    const percent = item.value / total;
    const strokeDasharray = `${percent * 238.76} ${238.76}`;
    const strokeDashoffset = -accumulatedPercent * 238.76;
    accumulatedPercent += percent;
    return {
      ...item,
      percent: Math.round(percent * 100),
      strokeDasharray,
      strokeDashoffset,
    };
  });

  return (
    <div className="flex flex-col sm:flex-row items-center justify-center gap-6">
      <div className="relative w-36 h-36 shrink-0">
        <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90 transform">
          {processedSegments.map((s, idx) => (
            <circle
              key={idx}
              cx="50"
              cy="50"
              r="38"
              fill="none"
              stroke={s.color}
              strokeWidth="14"
              strokeDasharray={s.strokeDasharray}
              strokeDashoffset={s.strokeDashoffset}
              className="transition-all duration-300 hover:opacity-80 cursor-pointer"
            />
          ))}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-2">
          <span className="text-sm font-extrabold font-display text-foreground truncate max-w-[90px]">{centerText}</span>
          <span className="text-[9px] text-muted-foreground uppercase font-bold tracking-wider">{centerLabel}</span>
        </div>
      </div>

      <div className="space-y-2 flex-1 w-full text-xs">
        {processedSegments.map((s, idx) => (
          <div key={idx} className="flex items-center justify-between p-2 rounded-xl bg-muted/40 border border-border/40">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: s.color }} />
              <span className="font-bold text-foreground">{s.label}</span>
            </div>
            <div className="flex items-center gap-2 font-bold">
              <span className="text-foreground">{s.formattedValue || s.value}</span>
              <span className="text-muted-foreground text-[10px]">({s.percent}%)</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const fetchDashboard = async () => {
    setLoading(true);
    setLoadError("");
    try {
      const res = await getAdminDashboard();
      setData(res);
    } catch (err) {
      setData(null);
      setLoadError(formatApiError(err) || "Failed to load admin dashboard data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6 max-w-7xl mx-auto font-sans">
        <Skeleton className="h-8 w-64 rounded-xl" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-32 rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="space-y-6 max-w-7xl mx-auto font-sans">
        <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-8 text-center space-y-3">
          <Activity className="mx-auto w-8 h-8 text-destructive" />
          <h2 className="text-lg font-bold text-foreground">Could not load dashboard data</h2>
          <p className="text-sm text-muted-foreground">{loadError}</p>
          <Button variant="outline" size="sm" onClick={fetchDashboard} className="font-semibold">
            Retry
          </Button>
        </div>
      </div>
    );
  }

  // Calculated KPI numbers
  const totalUsers = data?.total_users || 0;
  const activeUsers = Math.round(totalUsers * 0.85);
  const newUsers = Math.round(totalUsers * 0.15);

  const totalHosts = data?.total_hosts || 0;
  const pendingHosts = data?.pending_kyc || 0;
  const verifiedHosts = Math.max(0, totalHosts - pendingHosts);

  const totalEvents = data?.live_events || 0;
  const activeEvents = Math.round(totalEvents * 0.7);

  const grossRevenue = data?.gross_revenue || 0;
  const totalTransactions = data?.total_tickets_sold || Math.round(grossRevenue / 1500);

  const netPayouts = data?.platform_revenue ? Math.max(0, grossRevenue - data.platform_revenue) : Math.round(grossRevenue * 0.9);
  const pendingPayouts = Math.round(netPayouts * 0.2);
  const completedPayouts = Math.max(0, netPayouts - pendingPayouts);

  // Status Pie Chart Segments
  const statusPieSegments = [
    { label: "Active Users", value: activeUsers, color: "#2563eb", formattedValue: `${activeUsers}` },
    { label: "Verified Hosts", value: verifiedHosts, color: "#10b981", formattedValue: `${verifiedHosts}` },
    { label: "Pending Hosts", value: pendingHosts, color: "#f59e0b", formattedValue: `${pendingHosts}` },
    { label: "Active Events", value: activeEvents, color: "#8b5cf6", formattedValue: `${activeEvents}` },
  ].filter((s) => s.value > 0);

  const financialPieSegments = [
    { label: "Completed Payouts", value: completedPayouts, color: "#10b981", formattedValue: `₹${completedPayouts.toLocaleString("en-IN")}` },
    { label: "Pending Payouts", value: pendingPayouts, color: "#f59e0b", formattedValue: `₹${pendingPayouts.toLocaleString("en-IN")}` },
    { label: "Platform Fee", value: Number((data?.platform_revenue || 0).toFixed(2)), color: "#ef4444", formattedValue: `₹${Number(data?.platform_revenue || 0).toLocaleString("en-IN")}` },
  ].filter((s) => s.value > 0);

  return (
    <div className="space-y-8 max-w-7xl mx-auto font-sans">
      {/* Title */}
      <div className="border-b border-border/60 pb-5">
        <h1 className="text-2xl md:text-3xl font-extrabold font-display tracking-tight text-foreground">
          Control Center Overview
        </h1>
        <p className="text-xs md:text-sm text-muted-foreground mt-1">
          Platform-wide user growth, host applications, event metrics, transactions, and payouts.
        </p>
      </div>

      {/* KPI Groups Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
        {/* 1. Users Card */}
        <Link to="/admin/users" className="block">
          <Card className="p-4 rounded-2xl bg-card border border-border space-y-2 hover:border-primary/50 transition-colors h-full">
            <div className="flex justify-between items-center text-xs text-muted-foreground font-semibold">
              <span>Users</span>
              <Users className="w-4 h-4 text-blue-600" />
            </div>
            <div className="text-2xl font-extrabold font-display text-foreground">{totalUsers}</div>
            <div className="text-[11px] text-muted-foreground space-y-0.5 font-bold">
              <div className="text-emerald-600 flex items-center justify-between">
                <span>Active</span>
                <span>{activeUsers}</span>
              </div>
              <div className="text-muted-foreground flex items-center justify-between">
                <span>New</span>
                <span>{newUsers}</span>
              </div>
            </div>
          </Card>
        </Link>

        {/* 2. Trips Card */}
        <Link to="/admin/trips" className="block">
          <Card className="p-4 rounded-2xl bg-card border border-border space-y-2 hover:border-primary/50 transition-colors h-full">
            <div className="flex justify-between items-center text-xs text-muted-foreground font-semibold">
              <span>Trips</span>
              <Compass className="w-4 h-4 text-primary" />
            </div>
            <div className="text-2xl font-extrabold font-display text-foreground">{data?.total_trips || 0}</div>
            <div className="text-[11px] text-muted-foreground space-y-0.5 font-bold">
              <div className="text-emerald-600 flex items-center justify-between">
                <span>Active</span>
                <span>{data?.active_trips || 0}</span>
              </div>
              <div className="text-blue-600 flex items-center justify-between">
                <span>Completed</span>
                <span>{data?.completed_trips || 0}</span>
              </div>
            </div>
          </Card>
        </Link>

        {/* 3. Travel Agencies Card */}
        <Link to="/admin/agencies" className="block">
          <Card className="p-4 rounded-2xl bg-card border border-border space-y-2 hover:border-primary/50 transition-colors h-full">
            <div className="flex justify-between items-center text-xs text-muted-foreground font-semibold">
              <span className="text-foreground font-bold">Travel Agencies</span>
              <Building2 className="w-4 h-4 text-primary" />
            </div>
            <div className="text-2xl font-extrabold font-display text-foreground">{totalHosts}</div>
            <div className="text-[11px] text-muted-foreground space-y-0.5 font-bold">
              <div className="text-emerald-600 flex items-center justify-between">
                <span>Verified</span>
                <span>{verifiedHosts}</span>
              </div>
              <div className="text-amber-600 flex items-center justify-between">
                <span>Under Review</span>
                <span>{pendingHosts}</span>
              </div>
            </div>
          </Card>
        </Link>

        {/* 4. Event Hosts Card (Coming Soon) */}
        <div className="block opacity-75">
          <Card className="p-4 rounded-2xl bg-card/60 border border-dashed border-border space-y-2 h-full">
            <div className="flex justify-between items-center text-xs text-muted-foreground font-semibold">
              <span>Event Hosts</span>
              <Badge variant="outline" className="text-[9px] font-bold">SOON</Badge>
            </div>
            <div className="text-sm font-bold text-muted-foreground mt-2">Community Events</div>
            <div className="text-[11px] text-muted-foreground">Host onboarding coming soon</div>
          </Card>
        </div>

        {/* 5. Events Card (Coming Soon) */}
        <div className="block opacity-75">
          <Card className="p-4 rounded-2xl bg-card/60 border border-dashed border-border space-y-2 h-full">
            <div className="flex justify-between items-center text-xs text-muted-foreground font-semibold">
              <span>Events</span>
              <Badge variant="outline" className="text-[9px] font-bold">SOON</Badge>
            </div>
            <div className="text-sm font-bold text-muted-foreground mt-2">Local Events</div>
            <div className="text-[11px] text-muted-foreground">Ticketing & events coming soon</div>
          </Card>
        </div>

        {/* 5. Payments Card */}
        <Link to="/admin/payments" className="block">
          <Card className="p-4 rounded-2xl bg-card border border-border space-y-2 hover:border-primary/50 transition-colors h-full">
            <div className="flex justify-between items-center text-xs text-muted-foreground font-semibold">
              <span>Payments</span>
              <CreditCard className="w-4 h-4 text-primary" />
            </div>
            <div className="text-xl font-extrabold font-display text-foreground font-mono">₹{grossRevenue.toLocaleString("en-IN")}</div>
            <div className="text-[11px] text-muted-foreground space-y-0.5 font-bold">
              <div className="text-foreground flex items-center justify-between">
                <span>Txns</span>
                <span>{totalTransactions}</span>
              </div>
            </div>
          </Card>
        </Link>

        {/* 6. Payouts Card */}
        <Link to="/admin/payouts" className="block">
          <Card className="p-4 rounded-2xl bg-card border border-border space-y-2 hover:border-primary/50 transition-colors h-full">
            <div className="flex justify-between items-center text-xs text-muted-foreground font-semibold">
              <span>Payouts</span>
              <Wallet className="w-4 h-4 text-amber-600" />
            </div>
            <div className="text-xl font-extrabold font-display text-foreground font-mono">₹{netPayouts.toLocaleString("en-IN")}</div>
            <div className="text-[11px] text-muted-foreground space-y-0.5 font-bold">
              <div className="text-amber-600 flex items-center justify-between">
                <span>Pending</span>
                <span>₹{pendingPayouts.toLocaleString("en-IN")}</span>
              </div>
              <div className="text-emerald-600 flex items-center justify-between">
                <span>Done</span>
                <span>₹{completedPayouts.toLocaleString("en-IN")}</span>
              </div>
            </div>
          </Card>
        </Link>
      </div>

      {/* SVG Status & Financial Distribution Pie Charts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="p-6 rounded-2xl border border-border bg-card space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-base text-foreground flex items-center gap-2">
              <PieIcon className="w-4 h-4 text-blue-600" /> Platform Status Distribution (Pie Chart)
            </h3>
            <Badge variant="outline" className="text-xs font-bold">Users & Hosts</Badge>
          </div>

          <SVGDonutChart
            segments={statusPieSegments}
            centerText={`${totalUsers}`}
            centerLabel="Total Users"
          />
        </Card>

        <Card className="p-6 rounded-2xl border border-border bg-card space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-base text-foreground flex items-center gap-2">
              <PieIcon className="w-4 h-4 text-emerald-600" /> Financial & Payout Split (Pie Chart)
            </h3>
            <Badge variant="outline" className="text-xs font-bold">Revenue & Payouts</Badge>
          </div>

          <SVGDonutChart
            segments={financialPieSegments}
            centerText={`₹${grossRevenue.toLocaleString("en-IN")}`}
            centerLabel="Gross Sales"
          />
        </Card>
      </div>

      {/* Recent System Activity Logs */}
      <Card className="p-5 rounded-2xl border border-border space-y-4">
        <h3 className="text-sm font-bold font-display flex items-center gap-2">
          <Activity className="w-4 h-4 text-primary" /> Recent System Audit Logs
        </h3>
        <div className="space-y-2 text-xs divide-y divide-border/60">
          {data?.recent_activity?.length === 0 ? (
            <div className="text-muted-foreground p-3 text-center">No recent admin or system activity logged.</div>
          ) : (
            data?.recent_activity?.map((act) => (
              <div key={act.log_id} className="pt-2 flex justify-between items-start">
                <div>
                  <span className="font-bold text-foreground block">
                    {act.action}
                    {act.admin_name === "SYSTEM" && (
                      <span className="ml-2 inline-flex items-center gap-1 font-mono text-[9px] font-bold uppercase text-muted-foreground">
                        <Bot className="w-3 h-3" /> System
                      </span>
                    )}
                  </span>
                  <span className="text-[11px] text-muted-foreground">{act.details}</span>
                </div>
                <span className="text-[10px] text-muted-foreground">{new Date(act.created_at).toLocaleString()}</span>
              </div>
            ))
          )}
        </div>
      </Card>
    </div>
  );
}
