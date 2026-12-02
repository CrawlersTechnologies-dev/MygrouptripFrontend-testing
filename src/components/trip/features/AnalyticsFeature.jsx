import { useEffect, useState, useMemo } from "react";
import { Loader2, Users, Activity, AlertCircle, CheckCircle2, Clock, TrendingUp, PieChart as PieIcon, Wallet, Layers, ShieldCheck } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { api, formatApiError } from "@/lib/api";
import { toast } from "sonner";

export default function AnalyticsFeature({ tripId }) {
  const [dashboard, setDashboard] = useState(null);
  const [distAnalysis, setDistAnalysis] = useState([]);
  const [expenseSummary, setExpenseSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("members");
  const [hoveredSlice, setHoveredSlice] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    Promise.all([
      api.get(`/trips/${tripId}/dashboard`).catch(() => ({ data: null })),
      api.get(`/trips/${tripId}/distance-analysis`).catch(() => ({ data: [] })),
      api.get(`/trips/${tripId}/expenses/summary`).catch(() => ({ data: null })),
    ])
      .then(([d, da, ex]) => {
        if (cancelled) return;
        setDashboard(d?.data || null);
        setDistAnalysis(da?.data || []);
        setExpenseSummary(ex?.data || null);
      })
      .catch((err) => {
        if (!cancelled) toast.error(formatApiError(err.response?.data?.detail) || err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [tripId]);

  // Slices for Member Journey Donut Chart
  const memberSlices = useMemo(() => {
    if (!dashboard) return [];
    const total = dashboard.total || 1;
    const arrived = dashboard.arrived || 0;
    const active = dashboard.active || 0;
    const delayed = dashboard.delayed || 0;
    const pending = Math.max(0, total - (arrived + active + delayed));

    return [
      { id: "arrived", label: "Arrived", count: arrived, color: "#34C759", bg: "bg-[#34C759]", icon: CheckCircle2 },
      { id: "active", label: "On Route", count: active, color: "#002FA7", bg: "bg-[#002FA7]", icon: Activity },
      { id: "delayed", label: "Delayed", count: delayed, color: "#FF3B30", bg: "bg-[#FF3B30]", icon: AlertCircle },
      { id: "pending", label: "Pending", count: pending, color: "#64748B", bg: "bg-[#64748B]", icon: Clock },
    ].filter((s) => s.count > 0 || total === 0);
  }, [dashboard]);

  // Expense Categories Donut Slices
  const expenseSlices = useMemo(() => {
    if (!expenseSummary) return [];
    const rows = expenseSummary.rows || [];
    const totalExp = expenseSummary.total_expenses || 0;
    if (totalExp === 0) return [];

    const colors = ["#002FA7", "#34C759", "#FF9500", "#AF52DE", "#5AC8FA", "#FF3B30"];
    return rows.map((r, i) => ({
      id: r.user_id || i,
      label: r.name || "Member",
      value: r.paid || 0,
      color: colors[i % colors.length],
      pct: totalExp > 0 ? Math.round(((r.paid || 0) / totalExp) * 100) : 0,
    })).filter((s) => s.value > 0);
  }, [expenseSummary]);

  const [mobileMetricView, setMobileMetricView] = useState("summary"); // 'summary' | 'status' | 'all'

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12 text-muted-foreground gap-2 text-sm font-medium">
        <Loader2 className="w-5 h-5 animate-spin text-primary" /> Crunching live telemetry & expense analytics…
      </div>
    );
  }

  const maxGap = Math.max(1, ...distAnalysis.map((p) => p.gap_km || 0));

  return (
    <div className="space-y-5 font-sans" data-testid="analytics-feature">
      {/* Top Header Metrics Bar */}
      {dashboard && (
        <div className="space-y-2">
          {/* Mobile Tag Toggle Switcher */}
          <div className="flex md:hidden items-center justify-between bg-muted/40 p-1 rounded-xl border border-border/40 text-[11px] font-bold">
            <span className="text-muted-foreground px-1.5 uppercase tracking-wider text-[9px]">Metrics View</span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setMobileMetricView("summary")}
                className={`px-2 py-0.5 rounded-lg transition-all ${mobileMetricView === "summary" ? "bg-card text-foreground shadow-xs border border-border/60" : "text-muted-foreground"
                  }`}
              >
                Overview
              </button>
              <button
                type="button"
                onClick={() => setMobileMetricView("status")}
                className={`px-2 py-0.5 rounded-lg transition-all ${mobileMetricView === "status" ? "bg-card text-foreground shadow-xs border border-border/60" : "text-muted-foreground"
                  }`}
              >
                Live Status
              </button>
              <button
                type="button"
                onClick={() => setMobileMetricView("all")}
                className={`px-2 py-0.5 rounded-lg transition-all ${mobileMetricView === "all" ? "bg-card text-foreground shadow-xs border border-border/60" : "text-muted-foreground"
                  }`}
              >
                All 6
              </button>
            </div>
          </div>

          {/* Desktop: Grid of 6 | Mobile: Filtered Grid of 3 or 6 based on tag switch */}
          <div className="grid grid-cols-3 md:grid-cols-6 gap-2 sm:gap-2.5">
            {(mobileMetricView === "summary" || mobileMetricView === "all") && (
              <Stat label="Total Members" value={dashboard.total} icon={Users} />
            )}
            {(mobileMetricView === "status" || mobileMetricView === "all") && (
              <Stat label="On Route" value={dashboard.active} icon={Activity} color="text-[#002FA7]" />
            )}
            {(mobileMetricView === "status" || mobileMetricView === "all") && (
              <Stat label="Arrived" value={dashboard.arrived} icon={CheckCircle2} color="text-[#34C759]" />
            )}
            {(mobileMetricView === "status" || mobileMetricView === "all") && (
              <Stat label="Delayed" value={dashboard.delayed} icon={AlertCircle} color="text-[#FF3B30]" />
            )}
            {(mobileMetricView === "summary" || mobileMetricView === "all") && (
              <Stat label="Avg ETA" value={dashboard.avg_eta_minutes ? `${dashboard.avg_eta_minutes}m` : "—"} icon={Clock} />
            )}
            {(mobileMetricView === "summary" || mobileMetricView === "all") && (
              <Stat label="Group Progress" value={`${dashboard.group_progress_pct || 0}%`} icon={TrendingUp} color="text-purple-600 dark:text-purple-400" />
            )}
          </div>
        </div>
      )}

      {/* Mode Switcher Tabs */}
      <div className="flex items-center gap-1 p-1 bg-muted/60 rounded-xl border border-border/50 text-xs font-bold">
        <button
          type="button"
          onClick={() => setActiveTab("members")}
          className={`flex-1 py-2 px-2 sm:px-3 rounded-lg transition-all flex items-center justify-center gap-1.5 ${activeTab === "members" ? "bg-card text-foreground shadow-xs border border-border/50" : "text-muted-foreground hover:text-foreground"
            }`}
        >
          <PieIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#002FA7] shrink-0" />
          <span className="hidden sm:inline">Member Status Pie</span>
          <span className="sm:hidden">Status</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("expenses")}
          className={`flex-1 py-2 px-2 sm:px-3 rounded-lg transition-all flex items-center justify-center gap-1.5 ${activeTab === "expenses" ? "bg-card text-foreground shadow-xs border border-border/50" : "text-muted-foreground hover:text-foreground"
            }`}
        >
          <Wallet className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#34C759] shrink-0" />
          <span className="hidden sm:inline">Expense Share Pie</span>
          <span className="sm:hidden">Expenses</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("distance")}
          className={`flex-1 py-2 px-2 sm:px-3 rounded-lg transition-all flex items-center justify-center gap-1.5 ${activeTab === "distance" ? "bg-card text-foreground shadow-xs border border-border/50" : "text-muted-foreground hover:text-foreground"
            }`}
        >
          <Layers className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-purple-600 shrink-0" />
          <span className="hidden sm:inline">Distance Spread</span>
          <span className="sm:hidden">Gaps</span>
        </button>
      </div>

      {/* TAB 1: MEMBER STATUS PIE CHART */}
      {activeTab === "members" && (
        <Card className="p-4 sm:p-5 border-border bg-card shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-border/60 pb-3">
            <div>
              <h3 className="font-display font-extrabold text-sm sm:text-base tracking-tight flex items-center gap-2">
                <PieIcon className="w-4 h-4 text-[#002FA7]" /> Member Live Status Distribution
              </h3>
              <p className="text-[11px] sm:text-xs text-muted-foreground mt-0.5">Real-time GPS status breakdown of all trip members</p>
            </div>
            <Badge className="bg-[#002FA7]/10 text-[#002FA7] dark:text-blue-400 font-extrabold text-[10px] shrink-0">
              {dashboard?.group_progress_pct || 0}% Complete
            </Badge>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 items-center pt-2">
            {/* Interactive SVG Donut Chart */}
            <div className="relative flex items-center justify-center py-2">
              <DonutChart
                slices={memberSlices.map((s) => ({ label: s.label, value: s.count, color: s.color }))}
                total={dashboard?.total || 1}
                centerLabel="Progress"
                centerValue={`${dashboard?.group_progress_pct || 0}%`}
                onHoverSlice={(slice) => setHoveredSlice(slice)}
              />
            </div>

            {/* Slices Legend & Interactive Details */}
            <div className="space-y-2.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1">Status Legend</div>
              {memberSlices.map((s) => {
                const total = dashboard?.total || 1;
                const pct = Math.round((s.count / total) * 100);
                const isHovered = hoveredSlice?.label === s.label;
                const IconComponent = s.icon;

                return (
                  <div
                    key={s.id}
                    onMouseEnter={() => setHoveredSlice({ label: s.label, value: s.count })}
                    onMouseLeave={() => setHoveredSlice(null)}
                    className={`p-2.5 sm:p-3 rounded-xl border transition-all flex items-center justify-between ${isHovered ? "border-primary bg-primary/5 shadow-xs scale-[1.01]" : "border-border/60 bg-muted/20 hover:bg-muted/40"
                      }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div className={`w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full ${s.bg} shrink-0`} />
                      <div className="flex items-center gap-1.5 font-bold text-xs sm:text-sm text-foreground">
                        <IconComponent className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${s.color.replace("#", "text-[") + "]"}`} />
                        <span>{s.label}</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-extrabold text-xs sm:text-sm text-foreground">{s.count} members</div>
                      <div className="text-[10px] sm:text-[11px] font-semibold text-muted-foreground">{pct}% of group</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </Card>
      )}

      {/* TAB 2: EXPENSE SHARE PIE CHART */}
      {activeTab === "expenses" && (
        <Card className="p-4 sm:p-5 border-border bg-card shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-border/60 pb-3">
            <div>
              <h3 className="font-display font-extrabold text-sm sm:text-base tracking-tight flex items-center gap-2">
                <Wallet className="w-4 h-4 text-[#34C759]" /> Member Expense Contribution
              </h3>
              <p className="text-[11px] sm:text-xs text-muted-foreground mt-0.5">Total spent: ₹{expenseSummary?.total_expenses?.toLocaleString("en-IN") || 0}</p>
            </div>
            <Badge className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-extrabold text-[10px] shrink-0">
              {expenseSummary?.expense_count || 0} Expenses Recorded
            </Badge>
          </div>

          {expenseSlices.length === 0 ? (
            <div className="text-center py-10 text-xs text-muted-foreground">
              No expenses recorded for this trip yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 items-center pt-2">
              {/* Interactive SVG Donut Chart */}
              <div className="relative flex items-center justify-center py-2">
                <DonutChart
                  slices={expenseSlices.map((s) => ({ label: s.label, value: s.value, color: s.color }))}
                  total={expenseSummary?.total_expenses || 1}
                  centerLabel="Total Spent"
                  centerValue={`₹${expenseSummary?.total_expenses?.toLocaleString("en-IN") || 0}`}
                  onHoverSlice={(slice) => setHoveredSlice(slice)}
                />
              </div>

              {/* Expense Slices Legend */}
              <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-1">
                <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1">Paid By Member</div>
                {expenseSlices.map((s) => {
                  const isHovered = hoveredSlice?.label === s.label;
                  return (
                    <div
                      key={s.id}
                      onMouseEnter={() => setHoveredSlice({ label: s.label, value: s.value })}
                      onMouseLeave={() => setHoveredSlice(null)}
                      className={`p-2.5 sm:p-3 rounded-xl border transition-all flex items-center justify-between ${isHovered ? "border-primary bg-primary/5 shadow-xs scale-[1.01]" : "border-border/60 bg-muted/20 hover:bg-muted/40"
                        }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full shrink-0" style={{ backgroundColor: s.color }} />
                        <span className="font-bold text-xs sm:text-sm text-foreground">{s.label}</span>
                      </div>
                      <div className="text-right">
                        <div className="font-extrabold text-xs sm:text-sm text-foreground">₹{s.value.toLocaleString("en-IN")}</div>
                        <div className="text-[10px] sm:text-[11px] font-semibold text-muted-foreground">{s.pct}% share</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </Card>
      )}

      {/* TAB 3: DISTANCE SPREAD & GAPS */}
      {activeTab === "distance" && (
        <Card className="p-4 sm:p-5 border-border bg-card shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-border/60 pb-3">
            <div>
              <h3 className="font-display font-extrabold text-sm sm:text-base tracking-tight flex items-center gap-2">
                <Layers className="w-4 h-4 text-purple-600" /> Member Distance Spread
              </h3>
              <p className="text-[11px] sm:text-xs text-muted-foreground mt-0.5">Kilometer gap relative to front runners in real time</p>
            </div>
          </div>

          {distAnalysis.length === 0 ? (
            <div className="text-center py-10 text-xs text-muted-foreground">
              Not enough live GPS location data recorded yet to compute distance spread.
            </div>
          ) : (
            <div className="space-y-2.5 pt-1">
              {distAnalysis.map((p, i) => (
                <div key={i} className="p-3 rounded-xl border border-border/60 bg-muted/20 space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-foreground flex items-center gap-2 truncate">
                      <span className="font-extrabold text-primary truncate">{p.ahead}</span>
                      <span className="text-muted-foreground font-normal shrink-0">leading</span>
                      <span className="text-foreground truncate">{p.behind}</span>
                    </span>
                    <Badge variant="outline" className="font-extrabold text-primary border-primary/30 shrink-0">
                      {p.gap_km} km gap
                    </Badge>
                  </div>
                  <div className="h-2 bg-muted rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#002FA7] to-purple-600 rounded-full transition-all duration-500"
                      style={{ width: `${Math.min(100, (p.gap_km / maxGap) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}
    </div>
  );
}

// Interactive Pure SVG Donut Chart Component
function DonutChart({ slices, total, centerLabel, centerValue, onHoverSlice }) {
  const radius = 40;
  const strokeWidth = 14;
  const circumference = 2 * Math.PI * radius; // approx 251.327

  let accumulatedLength = 0;
  const validTotal = Math.max(0.001, slices.reduce((acc, s) => acc + (s.value || 0), 0));

  return (
    <div className="relative w-40 h-40 sm:w-48 sm:h-48 flex items-center justify-center">
      <svg viewBox="0 0 100 100" className="w-full h-full transform -rotate-90">
        {/* Background track */}
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-muted/30"
        />

        {/* Donut Slices */}
        {slices.map((slice, i) => {
          const pct = (slice.value || 0) / validTotal;
          const strokeDasharray = `${pct * circumference} ${circumference * (1 - pct)}`;
          const strokeDashoffset = -accumulatedLength;
          accumulatedLength += pct * circumference;

          return (
            <circle
              key={i}
              cx="50"
              cy="50"
              r={radius}
              fill="none"
              stroke={slice.color}
              strokeWidth={strokeWidth}
              strokeDasharray={strokeDasharray}
              strokeDashoffset={strokeDashoffset}
              className="transition-all duration-300 hover:opacity-85 cursor-pointer"
              onMouseEnter={() => onHoverSlice?.(slice)}
              onMouseLeave={() => onHoverSlice?.(null)}
            />
          );
        })}
      </svg>

      {/* Donut Center Content Overlay */}
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-2 pointer-events-none">
        <div className="text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">{centerLabel}</div>
        <div className="font-display font-black text-lg sm:text-xl tracking-tight text-foreground mt-0.5 truncate max-w-[110px]">{centerValue}</div>
      </div>
    </div>
  );
}

function Stat({ label, value, icon: Icon, color = "text-foreground" }) {
  return (
    <Card className="p-2.5 sm:p-3 border-border/80 bg-card shadow-2xs">
      <div className="flex items-center gap-1.5">
        <Icon className={`w-3.5 h-3.5 ${color} shrink-0`} />
        <span className="uppercase-label text-[9px] sm:text-[10px] truncate">{label}</span>
      </div>
      <div className={`font-display text-lg sm:text-xl font-extrabold tracking-tight mt-0.5 sm:mt-1 ${color}`}>{value}</div>
    </Card>
  );
}
