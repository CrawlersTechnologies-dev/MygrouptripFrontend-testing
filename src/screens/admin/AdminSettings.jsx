import React, { useState, useEffect } from "react";
import { getAdminSettings, updateAdminSettings, formatApiError } from "@/lib/api";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import {
  Settings,
  Percent,
  Layers,
  Check,
  Plus,
  X,
  Tag,
  Edit3,
  Lock,
  CreditCard,
  Building2,
  Receipt,
  ArrowRight,
  Loader2,
} from "lucide-react";

export default function AdminSettings() {
  // Section Edit State: null | 'all' | 'agency' | 'gst' | 'events' | 'tickets' | 'categories'
  const [editingSection, setEditingSection] = useState(null);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  // Agency Trips & Settlement Rules
  const [agencyCommissionRate, setAgencyCommissionRate] = useState("");
  const [agencySettlementRule, setAgencySettlementRule] = useState("TRIP_COMPLETED");
  const [agencyHoldDays, setAgencyHoldDays] = useState("");
  const [agencyMinPayout, setAgencyMinPayout] = useState("");

  // GST & Statutory Taxation Settings
  const [gstRate, setGstRate] = useState("");
  const [tcsRate, setTcsRate] = useState("");
  const [tdsRate, setTdsRate] = useState("");
  const [platformGstin, setPlatformGstin] = useState("");
  const [gstInvoiceMode, setGstInvoiceMode] = useState("INCLUSIVE");
  const [showGstToUser, setShowGstToUser] = useState(false);

  // Community Events & Tickets Settings
  const [freeEventPublishFee, setFreeEventPublishFee] = useState("");
  const [paidEventPublishFee, setPaidEventPublishFee] = useState("");
  const [commissionRate, setCommissionRate] = useState("");
  const [categoriesString, setCategoriesString] = useState("");
  const [newCatInput, setNewCatInput] = useState("");

  // Snapshot for revert/cancel
  const [originalState, setOriginalState] = useState({});

  const fetchSettings = async () => {
    try {
      setLoading(true);
      const settings = await getAdminSettings();
      const list = Array.isArray(settings) ? settings : [];

      const agencyComm = list.find((s) => s.key === "agency_trip_commission_percentage");
      const agencyRule = list.find((s) => s.key === "agency_settlement_rule");
      const agencyHold = list.find((s) => s.key === "agency_settlement_hold_days");
      const agencyMin = list.find((s) => s.key === "agency_min_payout_amount");

      const gst = list.find((s) => s.key === "platform_gst_percentage");
      const tcs = list.find((s) => s.key === "tcs_tax_percentage");
      const tds = list.find((s) => s.key === "tds_tax_percentage");
      const gstin = list.find((s) => s.key === "platform_gstin");
      const gstMode = list.find((s) => s.key === "gst_invoice_mode");
      const showGstSetting = list.find((s) => s.key === "show_gst_to_user");

      const freePub = list.find((s) => s.key === "free_event_publish_fee");
      const paidPub = list.find((s) => s.key === "paid_event_publish_fee");
      const comm = list.find((s) => s.key === "paid_event_commission_percentage" || s.key === "commission_rate");
      const cats = list.find((s) => s.key === "event_categories");

      const stateObj = {
        agencyCommissionRate: agencyComm?.value ?? "",
        agencySettlementRule: agencyRule?.value ?? "TRIP_COMPLETED",
        agencyHoldDays: agencyHold?.value ?? "",
        agencyMinPayout: agencyMin?.value ?? "",
        gstRate: gst?.value ?? "",
        tcsRate: tcs?.value ?? "",
        tdsRate: tds?.value ?? "",
        platformGstin: gstin?.value ?? "",
        gstInvoiceMode: gstMode?.value ?? "INCLUSIVE",
        showGstToUser: showGstSetting?.value === "true",
        freeEventPublishFee: freePub?.value ?? "",
        paidEventPublishFee: paidPub?.value ?? "",
        commissionRate: comm?.value ?? "",
        categoriesString: cats?.value ?? "",
      };

      setAgencyCommissionRate(stateObj.agencyCommissionRate);
      setAgencySettlementRule(stateObj.agencySettlementRule);
      setAgencyHoldDays(stateObj.agencyHoldDays);
      setAgencyMinPayout(stateObj.agencyMinPayout);
      setGstRate(stateObj.gstRate);
      setTcsRate(stateObj.tcsRate);
      setTdsRate(stateObj.tdsRate);
      setPlatformGstin(stateObj.platformGstin);
      setGstInvoiceMode(stateObj.gstInvoiceMode);
      setShowGstToUser(stateObj.showGstToUser);
      setFreeEventPublishFee(stateObj.freeEventPublishFee);
      setPaidEventPublishFee(stateObj.paidEventPublishFee);
      setCommissionRate(stateObj.commissionRate);
      setCategoriesString(stateObj.categoriesString);

      setOriginalState(stateObj);
    } catch (err) {
      setLoadError(formatApiError(err) || "Failed to load platform settings.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const isSectionActive = (sec) => editingSection === "all" || editingSection === sec;

  const categoryList = categoriesString
    .split(",")
    .map((c) => c.trim())
    .filter(Boolean);

  const handleAddCategory = () => {
    if (!isSectionActive("categories")) return;
    if (!newCatInput.trim()) return;
    const catClean = newCatInput.trim();
    if (categoryList.includes(catClean)) {
      toast.error(`Category "${catClean}" already exists`);
      return;
    }
    const updated = [...categoryList, catClean].join(", ");
    setCategoriesString(updated);
    setNewCatInput("");
    toast.success(`Category "${catClean}" added`);
  };

  const handleRemoveCategory = (catToRemove) => {
    if (!isSectionActive("categories")) return;
    const updated = categoryList.filter((c) => c !== catToRemove).join(", ");
    setCategoriesString(updated);
    toast.info(`Category "${catToRemove}" removed`);
  };

  const handleCancelSection = (sec) => {
    if (sec === "agency" || sec === "all") {
      setAgencyCommissionRate(originalState.agencyCommissionRate);
      setAgencySettlementRule(originalState.agencySettlementRule);
      setAgencyHoldDays(originalState.agencyHoldDays);
      setAgencyMinPayout(originalState.agencyMinPayout);
    }
    if (sec === "gst" || sec === "all") {
      setGstRate(originalState.gstRate);
      setTcsRate(originalState.tcsRate);
      setTdsRate(originalState.tdsRate);
      setPlatformGstin(originalState.platformGstin);
      setGstInvoiceMode(originalState.gstInvoiceMode);
      setShowGstToUser(originalState.showGstToUser);
    }
    if (sec === "events" || sec === "all") {
      setFreeEventPublishFee(originalState.freeEventPublishFee);
      setPaidEventPublishFee(originalState.paidEventPublishFee);
    }
    if (sec === "tickets" || sec === "all") {
      setCommissionRate(originalState.commissionRate);
    }
    if (sec === "categories" || sec === "all") {
      setCategoriesString(originalState.categoriesString);
      setNewCatInput("");
    }
    setEditingSection(null);
    toast.info("Section editing cancelled");
  };

  const handleSaveSection = async (sec) => {
    try {
      setSaving(true);
      let payload = [];

      if (sec === "agency" || sec === "all") {
        payload.push(
          { key: "agency_trip_commission_percentage", value: agencyCommissionRate, description: "Default platform commission on commercial agency trips" },
          { key: "agency_settlement_rule", value: agencySettlementRule, description: "Settlement rule trigger for agency payouts" },
          { key: "agency_settlement_hold_days", value: agencyHoldDays, description: "Hold period in days after departure completion" },
          { key: "agency_min_payout_amount", value: agencyMinPayout, description: "Minimum payout threshold for agency disbursements in INR" }
        );
      }

      if (sec === "gst" || sec === "all") {
        payload.push(
          { key: "platform_gst_percentage", value: gstRate, description: "Standard GST percentage applicable on platform service fees" },
          { key: "tcs_tax_percentage", value: tcsRate, description: "TCS percentage under Sec 52 of GST Act for e-commerce operator" },
          { key: "tds_tax_percentage", value: tdsRate, description: "TDS percentage under Sec 194-O of Income Tax Act for payouts" },
          { key: "platform_gstin", value: platformGstin, description: "MyGroupTrip Platform Registered GSTIN Identification Number" },
          { key: "gst_invoice_mode", value: gstInvoiceMode, description: "GST invoice calculation mode (INCLUSIVE or EXCLUSIVE)" },
          { key: "show_gst_to_user", value: showGstToUser ? "true" : "false", description: "Toggle whether to display GST / tax breakdown to travelers during checkout" }
        );
      }

      if (sec === "events" || sec === "all") {
        payload.push(
          { key: "free_event_publish_fee", value: freeEventPublishFee, description: "Publishing fee for free events in INR" },
          { key: "paid_event_publish_fee", value: paidEventPublishFee, description: "Publishing fee for paid events in INR" }
        );
      }

      if (sec === "tickets" || sec === "all") {
        payload.push(
          { key: "paid_event_commission_percentage", value: commissionRate, description: "Platform commission percentage on ticket sales" },
          { key: "commission_rate", value: commissionRate, description: "Platform commission percentage for paid events" }
        );
      }

      if (sec === "categories" || sec === "all") {
        payload.push(
          { key: "event_categories", value: categoriesString, description: "Comma separated list of active event categories" }
        );
      }

      await updateAdminSettings(payload);

      setOriginalState({
        agencyCommissionRate,
        agencySettlementRule,
        agencyHoldDays,
        agencyMinPayout,
        gstRate,
        tcsRate,
        tdsRate,
        platformGstin,
        gstInvoiceMode,
        showGstToUser,
        freeEventPublishFee,
        paidEventPublishFee,
        commissionRate,
        categoriesString,
      });

      setEditingSection(null);
      toast.success("Platform settings saved successfully!");
    } catch (err) {
      toast.error(formatApiError(err) || "Failed to save platform settings");
    } finally {
      setSaving(false);
    }
  };

  // Calculations for live previews
  const sampleBooking = 10000;
  const agencyCommPct = agencyCommissionRate !== "" && !isNaN(Number(agencyCommissionRate)) ? Number(agencyCommissionRate) : 0;
  const gstPct = gstRate !== "" && !isNaN(Number(gstRate)) ? Number(gstRate) : 0;
  const tcsPct = tcsRate !== "" && !isNaN(Number(tcsRate)) ? Number(tcsRate) : 0;
  const tdsPct = tdsRate !== "" && !isNaN(Number(tdsRate)) ? Number(tdsRate) : 0;

  const grossCommission = (sampleBooking * agencyCommPct) / 100;
  const gstOnCommission = (grossCommission * gstPct) / 100;
  const tcsDeduction = (sampleBooking * tcsPct) / 100;
  const tdsDeduction = (sampleBooking * tdsPct) / 100;
  const totalCommissionCharged = gstInvoiceMode === "EXCLUSIVE" ? grossCommission + gstOnCommission : grossCommission;
  const netAgencyAfterTaxes = Math.max(0, sampleBooking - totalCommissionCharged - tcsDeduction - tdsDeduction);

  const eventCommNum = commissionRate !== "" && !isNaN(Number(commissionRate)) ? Math.max(0, Number(commissionRate)) : 0;

  if (loading) {
    return (
      <div className="w-full min-h-[50vh] flex flex-col items-center justify-center space-y-3 font-sans">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
        <p className="text-xs text-muted-foreground font-medium">Loading platform settings...</p>
      </div>
    );
  }

  return (
    <div className="w-full min-w-0 space-y-6 max-w-4xl mx-auto font-sans pb-12">
      {loadError && (
        <div className="flex items-start justify-between gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-4 animate-in fade-in-50">
          <div className="flex items-start gap-3">
            <Lock className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-foreground">Could not load platform settings</p>
              <p className="text-xs text-muted-foreground mt-0.5">{loadError}</p>
            </div>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={fetchSettings} className="text-xs font-semibold rounded-xl">
            Retry
          </Button>
        </div>
      )}

      {/* Header */}
      <div className="border-b border-border/60 pb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0 shadow-2xs">
            <Settings className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold font-display tracking-tight text-foreground">
              Settings &amp; Monetization Rules
            </h1>
            <p className="text-xs text-muted-foreground mt-0.5">
              Section-by-section administrative controls for Agency Platform Fees, GST &amp; Statutory Taxes, Event Fees, and Categories.
            </p>
          </div>
        </div>
      </div>

      {editingSection && (
        <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-xs font-medium text-amber-700 dark:text-amber-300 flex items-center justify-between gap-3 animate-in fade-in-50">
          <div className="flex items-center gap-2">
            <Edit3 className="w-4 h-4 shrink-0 text-amber-600" />
            <span>
              Currently editing: <strong className="font-bold uppercase tracking-wide">{editingSection}</strong> section. Be sure to save your changes below.
            </span>
          </div>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => handleCancelSection(editingSection)}
            className="h-7 text-xs font-bold text-amber-800 dark:text-amber-200 hover:bg-amber-500/20 rounded-lg px-2.5"
          >
            Cancel
          </Button>
        </div>
      )}

      <div className="space-y-6">
        {/* ========================================================================= */}
        {/* SECTION 1: Agency Trips Commission & Settlement Rules                      */}
        {/* ========================================================================= */}
        <Card
          className={`p-6 sm:p-7 rounded-2xl border bg-card space-y-6 transition-all ${isSectionActive("agency")
            ? "border-primary/60 shadow-md ring-1 ring-primary/20"
            : "border-border/80 shadow-2xs hover:border-border"
            }`}
        >
          {/* Card Header */}
          <div className="flex items-start sm:items-center justify-between gap-4 border-b border-border/50 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <Building2 className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-bold font-display text-foreground tracking-tight">
                  1. Agency Trips Platform Fee &amp; Settlement Rules
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Default platform fee, settlement release triggers, and holding buffers for commercial departures.
                </p>
              </div>
            </div>

            <div className="shrink-0">
              {!isSectionActive("agency") ? (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setEditingSection("agency")}
                  className="rounded-xl text-xs font-semibold gap-1.5 h-8 px-3 hover:bg-muted"
                >
                  <Edit3 className="w-3.5 h-3.5 text-muted-foreground" />
                  <span>Edit Section</span>
                </Button>
              ) : (
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleCancelSection("agency")}
                    className="rounded-xl text-xs font-semibold h-8 px-3"
                  >
                    Cancel
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => handleSaveSection("agency")}
                    disabled={saving}
                    className="rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white h-8 px-3.5 gap-1.5 shadow-2xs"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Save</span>
                  </Button>
                </div>
              )}
            </div>
          </div>

          {/* Form Fields */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Field: Default Platform Fee */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground block">
                Default Platform Fee (%)
              </label>
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                Standard platform fee on commercial departures (can be overridden per agency).
              </p>
              <div className="relative">
                <Input
                  type="number"
                  step="0.1"
                  min="0"
                  max="50"
                  disabled={!isSectionActive("agency")}
                  readOnly={!isSectionActive("agency")}
                  value={agencyCommissionRate}
                  onChange={(e) => setAgencyCommissionRate(e.target.value)}
                  className={`h-10 text-sm font-semibold rounded-xl pr-8 bg-background border-border/80 transition-colors ${!isSectionActive("agency") ? "bg-muted/30 text-foreground cursor-default" : ""
                    }`}
                />
                <span className="absolute right-3.5 top-2.5 text-xs text-muted-foreground font-semibold">
                  %
                </span>
              </div>
            </div>

            {/* Field: Settlement Eligibility Rule */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground block">
                Settlement Eligibility Rule
              </label>
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                Trigger condition when funds transition to &ldquo;Eligible&rdquo; for bank disbursement.
              </p>
              <select
                disabled={!isSectionActive("agency")}
                value={agencySettlementRule}
                onChange={(e) => setAgencySettlementRule(e.target.value)}
                className={`flex h-10 w-full items-center justify-between rounded-xl border border-border/80 bg-background px-3 py-2 text-xs font-semibold shadow-2xs focus:outline-none transition-colors ${!isSectionActive("agency") ? "bg-muted/30 text-foreground cursor-default" : ""
                  }`}
              >
                <option value="TRIP_COMPLETED">On Trip Completed 🏁</option>
                <option value="DAYS_AFTER_DEPARTURE">Days After Departure Date</option>
                <option value="IMMEDIATE">Immediate on Booking</option>
              </select>
            </div>

            {/* Field: Settlement Hold Buffer */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground block">
                Settlement Hold Buffer (Days)
              </label>
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                Audit &amp; dispute buffer holding period after departure ends (T+X days).
              </p>
              <Input
                type="number"
                min="0"
                max="30"
                disabled={!isSectionActive("agency")}
                readOnly={!isSectionActive("agency")}
                value={agencyHoldDays}
                onChange={(e) => setAgencyHoldDays(e.target.value)}
                className={`h-10 text-sm font-semibold rounded-xl bg-background border-border/80 transition-colors ${!isSectionActive("agency") ? "bg-muted/30 text-foreground cursor-default" : ""
                  }`}
              />
            </div>

            {/* Field: Minimum Payout Threshold */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground block">
                Minimum Payout Threshold (₹)
              </label>
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                Minimum accumulated balance required to initiate automatic bank transfer.
              </p>
              <div className="relative">
                <span className="absolute left-3.5 top-2.5 text-xs text-muted-foreground font-semibold">
                  ₹
                </span>
                <Input
                  type="number"
                  min="0"
                  disabled={!isSectionActive("agency")}
                  readOnly={!isSectionActive("agency")}
                  value={agencyMinPayout}
                  onChange={(e) => setAgencyMinPayout(e.target.value)}
                  className={`h-10 text-sm font-semibold rounded-xl pl-8 bg-background border-border/80 transition-colors ${!isSectionActive("agency") ? "bg-muted/30 text-foreground cursor-default" : ""
                    }`}
                />
              </div>
            </div>
          </div>

          {/* Agency Monetization Simulation Ribbon */}
          <div className="p-4 rounded-xl bg-muted/30 border border-border/60 space-y-2.5">
            <div className="text-xs font-semibold text-foreground/90">
              Commercial Departure Example (₹10,000 Booking @ {agencyCommPct}% Platform Fee):
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
              <div className="p-2.5 rounded-lg bg-card border border-border/60">
                <span className="text-[11px] text-muted-foreground block">Traveler Pays</span>
                <span className="text-sm font-bold text-foreground">₹10,000</span>
              </div>
              <div className="p-2.5 rounded-lg bg-card border border-border/60">
                <span className="text-[11px] text-muted-foreground block">Platform Revenue ({agencyCommPct}%)</span>
                <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                  ₹{(sampleBooking * agencyCommPct / 100).toFixed(2)}
                </span>
              </div>
              <div className="p-2.5 rounded-lg bg-card border border-border/60">
                <span className="text-[11px] text-muted-foreground block">Agency Receives</span>
                <span className="text-sm font-bold text-foreground">
                  ₹{(sampleBooking * (100 - agencyCommPct) / 100).toFixed(2)}
                </span>
              </div>
            </div>
          </div>
        </Card>

        {/* ========================================================================= */}
        {/* SECTION 2: GST & Statutory Taxation Rules (India)                          */}
        {/* ========================================================================= */}
        <Card
          className={`p-6 sm:p-7 rounded-2xl border bg-card space-y-6 transition-all ${isSectionActive("gst")
            ? "border-primary/60 shadow-md ring-1 ring-primary/20"
            : "border-border/80 shadow-2xs hover:border-border"
            }`}
        >
          {/* Card Header */}
          <div className="flex items-start sm:items-center justify-between gap-4 border-b border-border/50 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <Receipt className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-bold font-display text-foreground tracking-tight">
                  2. Goods &amp; Services Tax (GST) Settings
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Configure platform GST percentage, GSTIN compliance, invoice mode, and traveler checkout visibility.
                </p>
              </div>
            </div>

            <div className="shrink-0">
              {!isSectionActive("gst") ? (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setEditingSection("gst")}
                  className="rounded-xl text-xs font-semibold gap-1.5 h-8 px-3 hover:bg-muted"
                >
                  <Edit3 className="w-3.5 h-3.5 text-muted-foreground" />
                  <span>Edit Section</span>
                </Button>
              ) : (
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleCancelSection("gst")}
                    className="rounded-xl text-xs font-semibold h-8 px-3"
                  >
                    Cancel
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => handleSaveSection("gst")}
                    disabled={saving}
                    className="rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white h-8 px-3.5 gap-1.5 shadow-2xs"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Save</span>
                  </Button>
                </div>
              )}
            </div>
          </div>

          {/* GST Configuration Fields */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* Field: Platform GST Rate */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground block">
                Platform GST Rate (%)
              </label>
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                GST percentage levied on platform service fee.
              </p>
              <div className="relative">
                <Input
                  type="number"
                  step="0.1"
                  min="0"
                  max="28"
                  disabled={!isSectionActive("gst")}
                  readOnly={!isSectionActive("gst")}
                  value={gstRate}
                  onChange={(e) => setGstRate(e.target.value)}
                  className={`h-10 text-sm font-semibold rounded-xl pr-8 bg-background border-border/80 transition-colors ${!isSectionActive("gst") ? "bg-muted/30 text-foreground cursor-default" : ""
                    }`}
                />
                <span className="absolute right-3.5 top-2.5 text-xs text-muted-foreground font-semibold">
                  %
                </span>
              </div>
            </div>

            {/* Field: Platform GSTIN */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground block">
                Platform Registered GSTIN
              </label>
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                MyGroupTrip registered GSTIN on invoices.
              </p>
              <Input
                type="text"
                disabled={!isSectionActive("gst")}
                readOnly={!isSectionActive("gst")}
                value={platformGstin}
                onChange={(e) => setPlatformGstin(e.target.value.toUpperCase())}
                placeholder="29AAAAA0000A1Z5"
                className={`h-10 text-sm font-mono font-semibold uppercase rounded-xl bg-background border-border/80 transition-colors ${!isSectionActive("gst") ? "bg-muted/30 text-foreground cursor-default" : ""
                  }`}
              />
            </div>

            {/* Field: GST Invoice Mode */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground block">
                GST Invoice Mode
              </label>
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                GST inclusive in fee or added additionally.
              </p>
              <select
                disabled={!isSectionActive("gst")}
                value={gstInvoiceMode}
                onChange={(e) => setGstInvoiceMode(e.target.value)}
                className={`flex h-10 w-full items-center justify-between rounded-xl border border-border/80 bg-background px-3 py-2 text-xs font-semibold shadow-2xs focus:outline-none transition-colors ${!isSectionActive("gst") ? "bg-muted/30 text-foreground cursor-default" : ""
                  }`}
              >
                <option value="INCLUSIVE">
                  INCLUSIVE (GST included in fee)
                </option>
                <option value="EXCLUSIVE">
                  EXCLUSIVE (GST added on top of fee)
                </option>
              </select>
            </div>
          </div>

          {/* Traveler Visibility & GST Breakdown Toggle Row */}
          <div className="p-4 rounded-xl border border-border/80 bg-background/50 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <label className="text-xs font-bold text-foreground flex items-center gap-2">
                  <span>Display GST Breakdown to Travelers</span>
                  <Badge variant={showGstToUser ? "default" : "secondary"} className={`text-[10px] font-bold ${showGstToUser ? "bg-emerald-600 text-white" : ""}`}>
                    {showGstToUser ? "ON (Visible to Travelers)" : "OFF (All-Inclusive)"}
                  </Badge>
                </label>
                <p className="text-[11px] text-muted-foreground mt-0.5 leading-relaxed">
                  Toggle whether travelers see itemized GST rate ({gstPct}%) and tax amount during checkout.
                </p>
              </div>
              <div className="shrink-0 flex items-center gap-3">
                <span className={`text-xs font-semibold select-none ${showGstToUser ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground"}`}>
                  {showGstToUser ? "Showing to Travelers" : "Hidden (All-Inclusive)"}
                </span>
                <Switch
                  id="toggle-show-gst-to-user"
                  checked={showGstToUser}
                  onCheckedChange={(checked) => {
                    if (!isSectionActive("gst")) {
                      setEditingSection("gst");
                    }
                    setShowGstToUser(checked);
                  }}
                  className={showGstToUser ? "data-[state=checked]:bg-emerald-600" : ""}
                />
              </div>
            </div>
          </div>

          {/* GST Calculation Simulation */}
          <div className="p-4 rounded-xl bg-muted/30 border border-border/60 space-y-2.5">
            <div className="flex items-center justify-between flex-wrap gap-2 text-xs font-semibold text-foreground/90">
              <span>GST Simulation (₹{sampleBooking.toLocaleString()} Commercial Booking @ {agencyCommPct}% Platform Fee):</span>
              <Badge variant="outline" className="text-[10px] font-mono font-semibold px-2 py-0.5">
                GSTIN: {platformGstin || "Not configured"}
              </Badge>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
              <div className="p-2.5 rounded-lg bg-card border border-border/60">
                <span className="text-[11px] text-muted-foreground block">Platform Fee ({agencyCommPct}%)</span>
                <span className="text-sm font-bold text-foreground">₹{grossCommission.toFixed(2)}</span>
              </div>
              <div className="p-2.5 rounded-lg bg-card border border-border/60">
                <span className="text-[11px] text-muted-foreground block">GST on Platform Fee ({gstPct}%)</span>
                <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                  ₹{gstOnCommission.toFixed(2)}
                </span>
              </div>
              <div className="p-2.5 rounded-lg bg-card border border-border/60">
                <span className="text-[11px] text-muted-foreground block">Net Agency Payout</span>
                <span className="text-sm font-bold text-primary">
                  ₹{(sampleBooking - grossCommission).toFixed(2)}
                </span>
              </div>
            </div>
          </div>
        </Card>

        {/* ========================================================================= */}
        {/* SECTION 3: Host Event Publishing Fees                                     */}
        {/* ========================================================================= */}
        <Card
          className={`p-6 sm:p-7 rounded-2xl border bg-card space-y-6 transition-all ${isSectionActive("events")
            ? "border-primary/60 shadow-md ring-1 ring-primary/20"
            : "border-border/80 shadow-2xs hover:border-border"
            }`}
        >
          {/* Card Header */}
          <div className="flex items-start sm:items-center justify-between gap-4 border-b border-border/50 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <CreditCard className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-bold font-display text-foreground tracking-tight">
                  3. Host Event Publishing Fees
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Fees charged to the host when publishing an event (Razorpay Gateway).
                </p>
              </div>
            </div>

            <div className="shrink-0">
              {!isSectionActive("events") ? (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setEditingSection("events")}
                  className="rounded-xl text-xs font-semibold gap-1.5 h-8 px-3 hover:bg-muted"
                >
                  <Edit3 className="w-3.5 h-3.5 text-muted-foreground" />
                  <span>Edit Section</span>
                </Button>
              ) : (
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleCancelSection("events")}
                    className="rounded-xl text-xs font-semibold h-8 px-3"
                  >
                    Cancel
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => handleSaveSection("events")}
                    disabled={saving}
                    className="rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white h-8 px-3.5 gap-1.5 shadow-2xs"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Save</span>
                  </Button>
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Field: Free Event Publish Fee */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground block">
                Free Event Publish Fee (₹)
              </label>
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                Publishing fee for Free events. Set to ₹0 for 100% free publishing.
              </p>
              <div className="relative">
                <span className="absolute left-3.5 top-2.5 text-xs text-muted-foreground font-semibold">
                  ₹
                </span>
                <Input
                  type="number"
                  min="0"
                  disabled={!isSectionActive("events")}
                  readOnly={!isSectionActive("events")}
                  value={freeEventPublishFee}
                  onChange={(e) => setFreeEventPublishFee(e.target.value)}
                  className={`h-10 text-sm font-semibold rounded-xl pl-8 bg-background border-border/80 transition-colors ${!isSectionActive("events") ? "bg-muted/30 text-foreground cursor-default" : ""
                    }`}
                />
              </div>
            </div>

            {/* Field: Paid Event Publish Fee */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground block">
                Paid Event Publish Fee (₹)
              </label>
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                Publishing fee for Paid events. Set to ₹0 to skip publishing payment.
              </p>
              <div className="relative">
                <span className="absolute left-3.5 top-2.5 text-xs text-muted-foreground font-semibold">
                  ₹
                </span>
                <Input
                  type="number"
                  min="0"
                  disabled={!isSectionActive("events")}
                  readOnly={!isSectionActive("events")}
                  value={paidEventPublishFee}
                  onChange={(e) => setPaidEventPublishFee(e.target.value)}
                  className={`h-10 text-sm font-semibold rounded-xl pl-8 bg-background border-border/80 transition-colors ${!isSectionActive("events") ? "bg-muted/30 text-foreground cursor-default" : ""
                    }`}
                />
              </div>
            </div>
          </div>
        </Card>

        {/* ========================================================================= */}
        {/* SECTION 4: Community Event Tickets Commission                              */}
        {/* ========================================================================= */}
        <Card
          className={`p-6 sm:p-7 rounded-2xl border bg-card space-y-6 transition-all ${isSectionActive("tickets")
            ? "border-primary/60 shadow-md ring-1 ring-primary/20"
            : "border-border/80 shadow-2xs hover:border-border"
            }`}
        >
          {/* Card Header */}
          <div className="flex items-start sm:items-center justify-between gap-4 border-b border-border/50 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <Percent className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-bold font-display text-foreground tracking-tight">
                  4. Community Event Tickets Platform Fee
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Platform percentage deducted from community attendee ticket sales.
                </p>
              </div>
            </div>

            <div className="shrink-0">
              {!isSectionActive("tickets") ? (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setEditingSection("tickets")}
                  className="rounded-xl text-xs font-semibold gap-1.5 h-8 px-3 hover:bg-muted"
                >
                  <Edit3 className="w-3.5 h-3.5 text-muted-foreground" />
                  <span>Edit Section</span>
                </Button>
              ) : (
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleCancelSection("tickets")}
                    className="rounded-xl text-xs font-semibold h-8 px-3"
                  >
                    Cancel
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => handleSaveSection("tickets")}
                    disabled={saving}
                    className="rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white h-8 px-3.5 gap-1.5 shadow-2xs"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Save</span>
                  </Button>
                </div>
              )}
            </div>
          </div>

          {/* Field: Ticket Platform Fee */}
          <div className="space-y-1.5 max-w-md">
            <label className="text-xs font-semibold text-foreground block">
              Paid Ticket Platform Fee (%)
            </label>
            <p className="text-[11px] text-muted-foreground leading-relaxed">
              Platform service fee percentage applied on ticket sales (default 1.0%).
            </p>
            <div className="relative max-w-xs">
              <Input
                type="number"
                step="0.1"
                min="0"
                max="50"
                disabled={!isSectionActive("tickets")}
                readOnly={!isSectionActive("tickets")}
                value={commissionRate}
                onChange={(e) => setCommissionRate(e.target.value)}
                className={`h-10 text-sm font-semibold rounded-xl pr-8 bg-background border-border/80 transition-colors ${!isSectionActive("tickets") ? "bg-muted/30 text-foreground cursor-default" : ""
                  }`}
              />
              <span className="absolute right-3.5 top-2.5 text-xs text-muted-foreground font-semibold">
                %
              </span>
            </div>
          </div>

          {/* Ticket Platform Fee Simulation Ribbon */}
          <div className="p-4 rounded-xl bg-muted/30 border border-border/60 space-y-2.5">
            <div className="text-xs font-semibold text-foreground/90">
              Monetization Example (₹1,000 Paid Ticket @ {eventCommNum}% Platform Fee):
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
              <div className="p-2.5 rounded-lg bg-card border border-border/60">
                <span className="text-[11px] text-muted-foreground block">Ticket Price</span>
                <span className="text-sm font-bold text-foreground">₹1,000</span>
              </div>
              <div className="p-2.5 rounded-lg bg-card border border-border/60">
                <span className="text-[11px] text-muted-foreground block">Platform Fee ({eventCommNum}%)</span>
                <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                  ₹{(1000 * eventCommNum / 100).toFixed(2)}
                </span>
              </div>
              <div className="p-2.5 rounded-lg bg-card border border-border/60">
                <span className="text-[11px] text-muted-foreground block">Host Receives</span>
                <span className="text-sm font-bold text-foreground">
                  ₹{(1000 * (100 - eventCommNum) / 100).toFixed(2)}
                </span>
              </div>
            </div>
          </div>
        </Card>

        {/* ========================================================================= */}
        {/* SECTION 5: Active Event Categories                                        */}
        {/* ========================================================================= */}
        <Card
          className={`p-6 sm:p-7 rounded-2xl border bg-card space-y-6 transition-all ${isSectionActive("categories")
            ? "border-primary/60 shadow-md ring-1 ring-primary/20"
            : "border-border/80 shadow-2xs hover:border-border"
            }`}
        >
          {/* Card Header */}
          <div className="flex items-start sm:items-center justify-between gap-4 border-b border-border/50 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <Layers className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-bold font-display text-foreground tracking-tight">
                  5. Active Event Categories
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Categories available for hosts when creating community events.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Badge variant="outline" className="text-xs font-semibold px-2.5 py-0.5 rounded-lg">
                {categoryList.length} Categories
              </Badge>
              {!isSectionActive("categories") ? (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setEditingSection("categories")}
                  className="rounded-xl text-xs font-semibold gap-1.5 h-8 px-3 hover:bg-muted"
                >
                  <Edit3 className="w-3.5 h-3.5 text-muted-foreground" />
                  <span>Edit Section</span>
                </Button>
              ) : (
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleCancelSection("categories")}
                    className="rounded-xl text-xs font-semibold h-8 px-3"
                  >
                    Cancel
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => handleSaveSection("categories")}
                    disabled={saving}
                    className="rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white h-8 px-3.5 gap-1.5 shadow-2xs"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Save</span>
                  </Button>
                </div>
              )}
            </div>
          </div>

          <div className="space-y-4">
            {/* Visual Tag Pills */}
            <div className="flex flex-wrap gap-2.5 p-4 rounded-xl bg-muted/20 border border-border/50 min-h-[56px] items-center">
              {categoryList.length === 0 ? (
                <p className="text-xs text-muted-foreground italic py-1">No event categories configured yet.</p>
              ) : (
                categoryList.map((cat) => (
                  <span
                    key={cat}
                    className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-medium bg-card text-foreground border border-border/70 shadow-2xs hover:border-primary/40 transition-colors"
                  >
                    <Tag className="w-3 h-3 text-primary/70 shrink-0" />
                    <span>{cat}</span>
                    {isSectionActive("categories") && (
                      <button
                        type="button"
                        onClick={() => handleRemoveCategory(cat)}
                        className="hover:text-destructive hover:bg-destructive/10 rounded-full p-0.5 transition-colors ml-0.5 text-muted-foreground"
                        title={`Remove ${cat}`}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </span>
                ))
              )}
            </div>

            {/* Add Category Input (When editing) */}
            {isSectionActive("categories") && (
              <div className="flex items-center gap-2.5 pt-1 animate-in fade-in-50">
                <Input
                  placeholder="Type new category name (e.g. Cooking Class, Surfing)..."
                  value={newCatInput}
                  onChange={(e) => setNewCatInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddCategory();
                    }
                  }}
                  className="h-10 text-xs sm:text-sm rounded-xl flex-1 bg-background border-border/80"
                />
                <Button
                  type="button"
                  onClick={handleAddCategory}
                  className="h-10 text-xs font-bold rounded-xl px-4 gap-1.5 bg-primary text-primary-foreground shadow-2xs shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Category</span>
                </Button>
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}