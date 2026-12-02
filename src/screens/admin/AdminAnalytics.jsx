import React, { useState, useEffect, useRef } from "react";
import {
  getAdminAnalyticsOverview,
  getAdminAnalyticsAcquisition,
  getAdminAnalyticsDevices,
  getAdminAnalyticsLandingPages,
  formatApiError,
} from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import {
  BarChart3,
  Globe,
  Smartphone,
  Laptop,
  Tablet,
  TrendingUp,
  Users,
  Eye,
  Sparkles,
  Compass,
  ArrowUpRight,
  ArrowDownRight,
  Calendar,
  Layers,
} from "lucide-react";

export default function AdminAnalytics() {
  const [days, setDays] = useState(28);
  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState(null);
  const [acquisition, setAcquisition] = useState(null);
  const [devicesData, setDevicesData] = useState(null);
  const [landingPages, setLandingPages] = useState([]);
  const cacheRef = useRef({});

  const fetchData = async (targetDays = days) => {
    const cached = cacheRef.current[targetDays];
    if (cached) {
      setOverview(cached.overview);
      setAcquisition(cached.acquisition);
      setDevicesData(cached.devicesData);
      setLandingPages(cached.landingPages);
      setLoading(false);
      // Return early if cached within 30s
      if (Date.now() - cached.timestamp < 30000) {
        return;
      }
    } else {
      setLoading(true);
    }

    try {
      const [ov, acq, dev, land] = await Promise.allSettled([
        getAdminAnalyticsOverview(targetDays),
        getAdminAnalyticsAcquisition(targetDays),
        getAdminAnalyticsDevices(targetDays),
        getAdminAnalyticsLandingPages(targetDays),
      ]);

      const newOverview = ov.status === "fulfilled" ? ov.value : null;
      const newAcquisition = acq.status === "fulfilled" ? acq.value : null;
      const newDevicesData = dev.status === "fulfilled" ? dev.value : null;
      const newLandingPages = land.status === "fulfilled" ? land.value?.landing_pages || [] : [];

      if (newOverview) setOverview(newOverview);
      if (newAcquisition) setAcquisition(newAcquisition);
      if (newDevicesData) setDevicesData(newDevicesData);
      if (newLandingPages) setLandingPages(newLandingPages);

      cacheRef.current[targetDays] = {
        overview: newOverview,
        acquisition: newAcquisition,
        devicesData: newDevicesData,
        landingPages: newLandingPages,
        timestamp: Date.now(),
      };
    } catch (err) {
      toast.error(formatApiError(err) || "Failed to load analytics data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData(days);
  }, [days]);

  const getDeviceIcon = (deviceType) => {
    const d = (deviceType || "").toLowerCase();
    if (d === "mobile") return <Smartphone className="w-4 h-4 text-blue-500" />;
    if (d === "tablet") return <Tablet className="w-4 h-4 text-purple-500" />;
    return <Laptop className="w-4 h-4 text-slate-500" />;
  };

  const totalSourceSessions =
    acquisition?.sources?.reduce((acc, s) => acc + (Number(s.sessions) || 0), 0) ||
    overview?.metrics?.sessions?.current ||
    1;

  return (
    <div className="space-y-6 max-w-7xl mx-auto font-sans">
      {/* Header & Date Range Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/60 pb-5">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold font-display tracking-tight text-foreground flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-primary" /> Acquisition & Device Analytics
          </h1>
          <p className="text-xs md:text-sm text-muted-foreground mt-1">
            Traffic sources, device breakdown, UTM campaigns, and visitor conversion telemetry.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {[
            { id: 7, label: "7 Days" },
            { id: 28, label: "28 Days" },
            { id: 90, label: "90 Days" },
          ].map((range) => (
            <Button
              key={range.id}
              size="sm"
              variant={days === range.id ? "default" : "outline"}
              onClick={() => setDays(range.id)}
              className="rounded-xl text-xs font-bold"
            >
              {range.label}
            </Button>
          ))}
        </div>
      </div>

      {/* Overview KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          {
            title: "Total Sessions",
            value: overview?.metrics?.sessions?.current ?? (loading ? "..." : 0),
            change: overview?.metrics?.sessions?.change_pct ?? 0,
            icon: Eye,
          },
          {
            title: "Unique Visitors",
            value: overview?.metrics?.unique_visitors?.current ?? (loading ? "..." : 0),
            change: overview?.metrics?.unique_visitors?.change_pct ?? 0,
            icon: Users,
          },
          {
            title: "Page Views",
            value: overview?.metrics?.page_views?.current ?? (loading ? "..." : 0),
            change: overview?.metrics?.page_views?.change_pct ?? 0,
            icon: Layers,
          },
          {
            title: "New Signups",
            value: overview?.metrics?.signups?.current ?? (loading ? "..." : 0),
            change: overview?.metrics?.signups?.change_pct ?? 0,
            icon: Sparkles,
          },
        ].map((kpi, idx) => (
          <Card key={idx} className="rounded-2xl border border-border bg-card p-4 shadow-sm">
            <div className="flex items-center justify-between text-muted-foreground mb-2">
              <span className="text-xs font-bold">{kpi.title}</span>
              <kpi.icon className="w-4 h-4 text-primary" />
            </div>
            <div className="text-2xl font-extrabold font-display text-foreground">{kpi.value}</div>
            <div className="flex items-center gap-1 mt-1 text-[11px]">
              {kpi.change >= 0 ? (
                <span className="text-emerald-600 font-bold flex items-center">
                  <ArrowUpRight className="w-3.5 h-3.5" /> +{kpi.change}%
                </span>
              ) : (
                <span className="text-rose-500 font-bold flex items-center">
                  <ArrowDownRight className="w-3.5 h-3.5" /> {kpi.change}%
                </span>
              )}
              <span className="text-muted-foreground">vs previous period</span>
            </div>
          </Card>
        ))}
      </div>

      {/* Main Analytics Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Acquisition Sources */}
        <Card className="rounded-2xl border border-border bg-card p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Globe className="w-4 h-4 text-primary" />
              <h2 className="text-sm font-bold font-display text-foreground">Traffic Sources & Referrers</h2>
            </div>
            <Badge variant="outline" className="text-[10px] font-extrabold uppercase">
              Top Sources
            </Badge>
          </div>

          <div className="space-y-3">
            {acquisition?.sources?.length > 0 ? (
              acquisition.sources.map((src, idx) => {
                const pct = totalSourceSessions > 0 ? Math.min(100, Math.round(((src.sessions || 0) / totalSourceSessions) * 100)) : 0;
                return (
                  <div key={idx} className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="capitalize font-bold text-foreground flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-primary" />
                        {src.source}
                      </span>
                      <div className="flex items-center gap-3 text-muted-foreground font-mono text-[11px]">
                        <span>{src.sessions} sessions ({pct}%)</span>
                        <Badge variant="secondary" className="text-[10px] font-bold">
                          {src.signups} signups
                        </Badge>
                      </div>
                    </div>
                    <div className="w-full h-2 rounded-full bg-muted/60 overflow-hidden">
                      <div className="h-full bg-primary rounded-full transition-all duration-500" style={{ width: `${Math.max(5, pct)}%` }} />
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="p-8 text-center text-xs text-muted-foreground">
                No traffic source data available for this date range.
              </div>
            )}
          </div>
        </Card>

        {/* Device & OS Breakdown */}
        <Card className="rounded-2xl border border-border bg-card p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Laptop className="w-4 h-4 text-primary" />
              <h2 className="text-sm font-bold font-display text-foreground">Devices & Operating Systems</h2>
            </div>
            <Badge variant="outline" className="text-[10px] font-extrabold uppercase">
              Platform Telemetry
            </Badge>
          </div>

          {/* Device Types */}
          <div className="space-y-3">
            <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider block">
              Device Types
            </span>
            {devicesData?.devices?.length > 0 ? (
              <div className="grid grid-cols-3 gap-3">
                {devicesData.devices.map((dev, idx) => (
                  <div key={idx} className="p-3 rounded-xl bg-muted/30 border border-border/50 text-center space-y-1">
                    <div className="flex justify-center mb-1">{getDeviceIcon(dev.device_type)}</div>
                    <div className="text-xs font-bold capitalize text-foreground">{dev.device_type}</div>
                    <div className="text-[11px] font-mono text-muted-foreground">{dev.count} sessions</div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-4 text-center text-xs text-muted-foreground">No device data recorded yet.</div>
            )}
          </div>

          {/* Browsers & OS */}
          <div className="grid grid-cols-2 gap-4 pt-2 border-t border-border/60">
            <div>
              <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider block mb-2">
                Top Browsers
              </span>
              <div className="space-y-1.5 text-xs">
                {devicesData?.browsers?.slice(0, 5).map((b, idx) => (
                  <div key={idx} className="flex items-center justify-between p-2 rounded-lg bg-muted/20 border border-border/30">
                    <span className="font-semibold text-foreground">{b.browser}</span>
                    <span className="font-mono text-[11px] text-muted-foreground">{b.count}</span>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider block mb-2">
                Operating Systems
              </span>
              <div className="space-y-1.5 text-xs">
                {devicesData?.os?.slice(0, 5).map((o, idx) => (
                  <div key={idx} className="flex items-center justify-between p-2 rounded-lg bg-muted/20 border border-border/30">
                    <span className="font-semibold text-foreground">{o.os}</span>
                    <span className="font-mono text-[11px] text-muted-foreground">{o.count}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* UTM Campaigns & Landing Pages */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* UTM Campaigns */}
        <Card className="rounded-2xl border border-border bg-card p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-primary" />
              <h2 className="text-sm font-bold font-display text-foreground">Marketing Campaigns (UTM)</h2>
            </div>
          </div>

          <div className="space-y-2">
            {acquisition?.campaigns?.filter((c) => c.campaign && c.campaign !== "none").length > 0 ? (
              acquisition.campaigns
                .filter((c) => c.campaign && c.campaign !== "none")
                .map((camp, idx) => (
                  <div key={idx} className="flex items-center justify-between p-2.5 rounded-xl bg-muted/20 border border-border/40 text-xs">
                    <span className="font-bold text-foreground">{camp.campaign}</span>
                    <Badge variant="secondary" className="text-[10px] font-mono font-bold">
                      {camp.count} sessions
                    </Badge>
                  </div>
                ))
            ) : (
              <div className="p-6 text-center text-xs text-muted-foreground">
                No active UTM campaigns recorded in this period.
              </div>
            )}
          </div>
        </Card>

        {/* Top Landing Pages */}
        <Card className="rounded-2xl border border-border bg-card p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Compass className="w-4 h-4 text-primary" />
              <h2 className="text-sm font-bold font-display text-foreground">Top Landing Pages</h2>
            </div>
          </div>

          <div className="space-y-2">
            {landingPages.length > 0 ? (
              landingPages.slice(0, 5).map((page, idx) => (
                <div key={idx} className="flex items-center justify-between p-2.5 rounded-xl bg-muted/20 border border-border/40 text-xs">
                  <span className="font-mono text-foreground truncate max-w-[280px]">{page.path}</span>
                  <Badge variant="secondary" className="text-[10px] font-mono font-bold">
                    {page.sessions} visits
                  </Badge>
                </div>
              ))
            ) : (
              <div className="p-6 text-center text-xs text-muted-foreground">
                No landing page visits recorded in this period.
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
