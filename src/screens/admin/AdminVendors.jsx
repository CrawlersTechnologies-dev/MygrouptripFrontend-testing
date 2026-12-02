"use client";
import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  Store,
  Building2,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Landmark,
  ArrowRight,
  ShieldCheck,
  CreditCard,
  Layers,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import CashfreeSettlementStatus from "@/components/admin/CashfreeSettlementStatus";
import { getCashfreeVendors, getCashfreeSettlementStatus } from "@/lib/api";

export default function AdminVendors() {
  const [loadingMetrics, setLoadingMetrics] = useState(true);
  const [metrics, setMetrics] = useState({
    total: 0,
    verifiedBanks: 0,
    syncedVendors: 0,
    environment: "SANDBOX",
  });

  const loadSummary = async () => {
    setLoadingMetrics(true);
    try {
      const [vendors, status] = await Promise.allSettled([
        getCashfreeVendors(),
        getCashfreeSettlementStatus(),
      ]);

      const vendorList = vendors.status === "fulfilled" && Array.isArray(vendors.value) ? vendors.value : [];
      const total = vendorList.length;
      const verifiedBanks = vendorList.filter((v) => v.has_verified_bank).length;
      const syncedVendors = vendorList.filter((v) => Boolean(v.cashfree_vendor_id)).length;
      const env = status.status === "fulfilled" && status.value?.environment ? status.value.environment : "SANDBOX";

      setMetrics({
        total,
        verifiedBanks,
        syncedVendors,
        environment: env,
      });
    } catch {
      // Best-effort stats
    } finally {
      setLoadingMetrics(false);
    }
  };

  useEffect(() => {
    loadSummary();
  }, []);

  return (
    <div className="space-y-6 font-sans">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/60 pb-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge className="bg-[#001e40] text-white text-[9px] font-extrabold px-1.5 py-0.5 rounded tracking-wider uppercase">
              FINANCE & PAYOUTS
            </Badge>
            <Badge
              variant="outline"
              className={`text-[10px] font-bold ${metrics.environment === "PRODUCTION"
                ? "border-emerald-500/40 text-emerald-600 bg-emerald-50/50"
                : "border-amber-500/40 text-amber-600 bg-amber-50/50"
                }`}
            >
              {metrics.environment}
            </Badge>
          </div>
          <h1 className="text-2xl font-black font-display tracking-tight text-foreground flex items-center gap-2">
            <Store className="w-6 h-6 text-primary" /> Cashfree Vendors & Easy Split
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Manage dynamic partner onboarding, bank account verification, and split settlement vendor IDs.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link to="/admin/payouts">
            <Button variant="outline" size="sm" className="rounded-xl text-xs font-bold h-9 px-3 gap-1.5">
              <Landmark className="w-3.5 h-3.5" /> Payouts & Settlements
            </Button>
          </Link>
          <Button
            variant="outline"
            size="sm"
            onClick={loadSummary}
            disabled={loadingMetrics}
            className="rounded-xl text-xs font-bold h-9 px-3 gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingMetrics ? "animate-spin" : ""}`} /> Refresh
          </Button>
        </div>
      </div>

      {/* Quick Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card className="p-4 rounded-2xl bg-card border border-border shadow-xs space-y-1">
          <div className="text-[11px] text-muted-foreground font-semibold flex items-center justify-between">
            <span>Bank-Configured Partners</span>
            <Building2 className="w-3.5 h-3.5 text-primary" />
          </div>
          <div className="text-2xl font-black font-display font-mono text-foreground">
            {metrics.total}
          </div>
          <p className="text-[10px] text-muted-foreground">Bank details available</p>
        </Card>

        <Card className="p-4 rounded-2xl bg-card border border-border shadow-xs space-y-1">
          <div className="text-[11px] text-muted-foreground font-semibold flex items-center justify-between">
            <span>Verified Banks</span>
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
          </div>
          <div className="text-2xl font-black font-display font-mono text-emerald-600">
            {metrics.verifiedBanks}
          </div>
          <p className="text-[10px] text-muted-foreground">Ready for Cashfree sync</p>
        </Card>

        <Card className="p-4 rounded-2xl bg-card border border-emerald-500/30 bg-emerald-500/5 shadow-xs space-y-1">
          <div className="text-[11px] text-emerald-700 dark:text-emerald-300 font-semibold flex items-center justify-between">
            <span>Cashfree Synced</span>
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
          </div>
          <div className="text-2xl font-black font-display font-mono text-emerald-600">
            {metrics.syncedVendors}
          </div>
          <p className="text-[10px] text-emerald-600/80">Active Easy Split vendors</p>
        </Card>

        <Card className="p-4 rounded-2xl bg-card border border-border shadow-xs space-y-1">
          <div className="text-[11px] text-muted-foreground font-semibold flex items-center justify-between">
            <span>Pending Sync</span>
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
          </div>
          <div className="text-2xl font-black font-display font-mono text-amber-600">
            {Math.max(0, metrics.verifiedBanks - metrics.syncedVendors)}
          </div>
          <p className="text-[10px] text-muted-foreground">Verified but unsynced</p>
        </Card>
      </div>

      {/* Cashfree Easy Split Onboarding & Status Component */}
      <CashfreeSettlementStatus />
    </div>
  );
}
