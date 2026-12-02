import React, { useState, useEffect } from "react";
import {
  getAdminAgencies,
  getAdminSettings,
  reviewAdminAgencyKyc,
  reviewAdminAgencyBank,
  deleteAdminAgency,
  formatApiError,
  BACKEND_BASE,
} from "@/lib/api";
import AgencyCommissionControl from "@/components/admin/AgencyCommissionControl";
import { cn } from "@/lib/utils";
import { AGENCY_STATUS, PROFESSIONAL_TYPES } from "@/constants";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import {
  Building2,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Clock,
  FileText,
  AlertTriangle,
  AlertCircle,
  Eye,
  MapPin,
  Phone,
  Globe,
  Mail,
  Lock,
  Search,
  RefreshCw,
  Image as ImageIcon,
  X,
  ExternalLink,
  Percent,
  Ban,
  Trash2,
  Loader2,
  Instagram,
  Youtube,
  Sparkles,
  Landmark,
  ChevronDown,
} from "lucide-react";

// K8: must match KYC_CORRECTION_FIELDS in backend/src/modules/agency/kyc-rules.ts
const CORRECTION_FIELD_OPTIONS = [
  ["display_name", "Brand name"],
  ["legal_business_name", "Legal business name"],
  ["business_type", "Business type"],
  ["office_address", "Office address"],
  ["contact", "Contact details"],
  ["pan_number", "PAN number"],
  ["pan_card", "PAN card"],
  ["gst_number", "GSTIN"],
  ["gst_certificate", "GST certificate"],
  ["business_document", "Business document"],
  ["verification_photos", "Office photos"],
  ["influencer_links", "Creator links"],
];

const resolveDocUrl = (url) => {
  if (!url || typeof url !== "string") return "";
  const trimmed = url.trim();
  if (
    trimmed.startsWith("data:") ||
    trimmed.startsWith("blob:") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://")
  ) {
    return trimmed;
  }
  if (BACKEND_BASE && trimmed.startsWith("/")) {
    return `${BACKEND_BASE}${trimmed}`;
  }
  if (BACKEND_BASE) {
    return `${BACKEND_BASE}/${trimmed}`;
  }
  return trimmed;
};

const isPdfDoc = (url) => {
  if (!url || typeof url !== "string") return false;
  const lower = url.trim().toLowerCase();
  return lower.startsWith("data:application/pdf") || lower.includes(".pdf");
};

export default function AdminAgencies() {
  const [agencies, setAgencies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  // Review / Block Modal State
  const [selectedAgency, setSelectedAgency] = useState(null);
  const [reviewAction, setReviewAction] = useState(null); // 'approve' | 'reject' | 'block' | 'request_changes'
  const [rejectionReason, setRejectionReason] = useState("");
  const [correctionFields, setCorrectionFields] = useState([]);
  const [reviewing, setReviewing] = useState(false);

  // Delete Agency Modal State
  const [agencyToDelete, setAgencyToDelete] = useState(null);
  const [deletingAgency, setDeletingAgency] = useState(false);

  // Bank Account Review State
  const [reviewingBankId, setReviewingBankId] = useState(null);
  const [bankRejectModal, setBankRejectModal] = useState({
    isOpen: false,
    agencyId: null,
    accountId: null,
    bankName: "",
  });
  const [bankRejectReason, setBankRejectReason] = useState("");

  // Expand / Slide Down State for Agency Cards
  const [expandedIds, setExpandedIds] = useState(new Set());

  const toggleExpand = (agencyId) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(agencyId)) next.delete(agencyId);
      else next.add(agencyId);
      return next;
    });
  };

  const handleToggleExpandAll = (allIds) => {
    setExpandedIds((prev) => {
      if (prev.size === allIds.length && allIds.length > 0) {
        return new Set();
      }
      return new Set(allIds);
    });
  };

  // Full Screen Lightbox Modal
  const [activeMediaModal, setActiveMediaModal] = useState(null);
  const [modalMediaError, setModalMediaError] = useState(false);

  const openDocModal = (title, rawUrl) => {
    const resolved = resolveDocUrl(rawUrl);
    setModalMediaError(false);
    setActiveMediaModal({
      title,
      url: resolved,
      rawUrl,
      isPdf: isPdfDoc(rawUrl) || isPdfDoc(resolved),
    });
  };

  // Count of agencies per status category for instant tab badges
  const [statusCounts, setStatusCounts] = useState({
    all: 0,
    submitted: 0,
    draft: 0,
    approved: 0,
    blocked: 0,
    rejected: 0,
  });

  const updateCountsFromList = (list) => {
    if (!Array.isArray(list)) return;
    const counts = { all: list.length, submitted: 0, draft: 0, approved: 0, blocked: 0, rejected: 0 };
    list.forEach((a) => {
      const s = (a.status || "").toLowerCase();
      if (s === "submitted" || s === "under_review" || s === "pending") counts.submitted++;
      else if (s === "draft" || s === "needs_changes" || s === "correction_required" || !s) counts.draft++;
      else if (s === "approved" || s === "verified" || s === "active") counts.approved++;
      else if (s === "blocked" || s === "suspended") counts.blocked++;
      else if (s === "rejected" || s === "failed") counts.rejected++;
    });
    setStatusCounts(counts);
  };

  const fetchAgencies = async () => {
    try {
      setLoading(true);
      const data = await getAdminAgencies(statusFilter === "all" ? undefined : statusFilter);
      setAgencies(data || []);
      if (statusFilter === "all" && Array.isArray(data)) {
        updateCountsFromList(data);
      }
    } catch (err) {
      toast.error(formatApiError(err) || "Failed to load travel agencies");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAgencies();
  }, [statusFilter]);

  // Initial fetch of all agencies to populate global status counters
  useEffect(() => {
    getAdminAgencies().then(updateCountsFromList).catch(() => { });
  }, []);

  const [platformCommissionRate, setPlatformCommissionRate] = useState(null);
  useEffect(() => {
    getAdminSettings()
      .then((settings) => {
        const row = Array.isArray(settings) ? settings.find((s) => s.key === "agency_trip_commission_percentage") : null;
        const rate = row ? Number(row.value) : NaN;
        setPlatformCommissionRate(Number.isFinite(rate) ? rate : null);
      })
      .catch(() => setPlatformCommissionRate(null));
  }, []);

  const handleCommissionSaved = (hostId, override) => {
    setAgencies((prev) => prev.map((a) => (a.host_id === hostId ? { ...a, commission_rate_override: override } : a)));
  };

  const handleReviewAction = async () => {
    if (!selectedAgency || !reviewAction) return;

    if (reviewAction === "reject" && !rejectionReason.trim()) {
      toast.error("Please provide a reason before rejecting the agency application.");
      return;
    }
    if (reviewAction === "request_changes" && (!rejectionReason.trim() || correctionFields.length === 0)) {
      toast.error("Tick what needs correcting and add a note for the partner.");
      return;
    }

    const agencyId = selectedAgency.host_id || selectedAgency.user_id;

    try {
      setReviewing(true);
      await reviewAdminAgencyKyc(
        agencyId,
        reviewAction,
        rejectionReason,
        reviewAction === "request_changes" ? correctionFields : undefined
      );
      toast.success(
        reviewAction === "approve"
          ? "Travel Agency verified & approved! 🎉"
          : reviewAction === "block"
            ? "Travel Agency account blocked."
            : reviewAction === "reject"
              ? "Travel Agency application rejected."
              : reviewAction === "request_changes"
                ? "Corrections requested from the partner."
                : reviewAction === "unblock"
                  ? "Travel Agency account unblocked."
                  : "Agency status updated."
      );
      setSelectedAgency(null);
      setReviewAction(null);
      setRejectionReason("");
      setCorrectionFields([]);
      fetchAgencies();
    } catch (err) {
      toast.error(formatApiError(err) || "Failed to update agency status");
    } finally {
      setReviewing(false);
    }
  };

  const handleReviewBank = async (agencyId, action, accountId, reason = "") => {
    try {
      setReviewingBankId(accountId);
      await reviewAdminAgencyBank(agencyId, action, reason, accountId);
      toast.success(action === "verify" ? "Bank account verified & approved!" : "Bank account rejected.");
      setAgencies((prev) =>
        prev.map((a) => {
          const matches = a.host_id === agencyId || a.user_id === agencyId;
          if (!matches) return a;
          const updatedBanks = (a.bank_accounts || []).map((b) => {
            if (accountId && b.account_id !== accountId) return b;
            return {
              ...b,
              verification_status: action === "verify" ? "verified" : "rejected",
              verified_at: action === "verify" ? new Date().toISOString() : null,
              rejection_reason: action === "reject" ? reason || "Bank details rejected by admin" : null,
            };
          });
          return { ...a, bank_accounts: updatedBanks };
        })
      );
      if (bankRejectModal.isOpen) {
        setBankRejectModal({ isOpen: false, agencyId: null, accountId: null, bankName: "" });
        setBankRejectReason("");
      }
    } catch (err) {
      toast.error(formatApiError(err) || "Failed to update bank account review");
    } finally {
      setReviewingBankId(null);
    }
  };

  const handleDeleteAgency = async () => {
    if (!agencyToDelete) return;
    const agencyId = agencyToDelete.host_id || agencyToDelete.user_id;
    try {
      setDeletingAgency(true);
      await deleteAdminAgency(agencyId);
      toast.success(`Agency "${agencyToDelete.display_name || "Workspace"}" deleted successfully. User role reset to USER.`);
      setAgencyToDelete(null);
      fetchAgencies();
    } catch (err) {
      toast.error(formatApiError(err) || "Failed to delete agency workspace");
    } finally {
      setDeletingAgency(false);
    }
  };

  // Filtered by search query
  const filteredAgencies = agencies.filter((a) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const name = (a.display_name || a.draft_data?.display_name || a.user?.name || "").toLowerCase();
    const legal = (a.legal_business_name || a.draft_data?.legal_business_name || "").toLowerCase();
    const email = (a.user?.email || a.contact_email || a.draft_data?.contact_email || "").toLowerCase();
    const phone = (a.contact_phone || a.user?.phone || a.draft_data?.contact_phone || "").toLowerCase();
    const city = (a.city || a.draft_data?.city || "").toLowerCase();
    const pan = (a.kyc?.pan_number || a.pan_number || a.draft_data?.pan_number || "").toLowerCase();
    return (
      name.includes(q) ||
      legal.includes(q) ||
      email.includes(q) ||
      phone.includes(q) ||
      city.includes(q) ||
      pan.includes(q)
    );
  });

  return (
    <div className="w-full min-w-0 space-y-6 max-w-7xl font-sans">
      {/* Header */}
      <div className="border-b border-border/60 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold font-display tracking-tight flex items-center gap-2 text-foreground">
            <Building2 className="w-6 h-6 text-primary" /> Travel Agency Review &amp; KYC Hub
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            Review, verify, approve, reject, or block travel agency applications and manage commercial credentials.
          </p>
        </div>

        <Button
          size="sm"
          variant="outline"
          onClick={fetchAgencies}
          disabled={loading}
          className="rounded-xl text-xs font-bold gap-1.5 h-9"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      {/* Filter Tabs & Search Bar */}
      <Card className="p-3 rounded-2xl border border-border bg-card flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
          {[
            { id: "all", label: "All Agencies", countKey: "all" },
            { id: "submitted", label: "Pending Review", countKey: "submitted", badgeColor: "bg-blue-500/15 text-blue-700 dark:text-blue-300" },
            { id: "draft", label: "KYC Pending", countKey: "draft", badgeColor: "bg-amber-500/20 text-amber-800 dark:text-amber-200" },
            { id: "approved", label: "Approved", countKey: "approved", badgeColor: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" },
            { id: "blocked", label: "Blocked", countKey: "blocked" },
            { id: "rejected", label: "Rejected", countKey: "rejected" },
          ].map((tab) => (
            <Button
              key={tab.id}
              size="sm"
              variant={statusFilter === tab.id ? "default" : "outline"}
              onClick={() => setStatusFilter(tab.id)}
              className="rounded-xl text-xs font-semibold gap-1.5 h-8.5 shrink-0"
            >
              <span>{tab.label}</span>
              {statusCounts[tab.countKey] !== undefined && statusCounts[tab.countKey] > 0 && (
                <span
                  className={cn(
                    "px-1.5 py-0.2 rounded-full text-[10px] font-bold min-w-5 text-center leading-tight",
                    statusFilter === tab.id
                      ? "bg-primary-foreground/20 text-primary-foreground"
                      : tab.badgeColor || "bg-muted text-muted-foreground"
                  )}
                >
                  {statusCounts[tab.countKey]}
                </span>
              )}
            </Button>
          ))}
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          {filteredAgencies.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleToggleExpandAll(filteredAgencies.map((a) => a.host_id || a.user_id))}
              className="rounded-xl text-xs font-semibold h-9 shrink-0 gap-1.5"
            >
              <span>{expandedIds.size === filteredAgencies.length ? "Collapse All" : "Expand All"}</span>
            </Button>
          )}

          {/* Search Bar */}
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              placeholder="Search name, PAN, city, email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 rounded-xl text-xs bg-card h-9"
            />
          </div>
        </div>
      </Card>

      {/* Agency Applications List */}
      <div className="space-y-4">
        {loading ? (
          <div className="p-16 text-center text-xs text-muted-foreground">
            <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-primary" />
            Loading travel agency applications...
          </div>
        ) : filteredAgencies.length === 0 ? (
          <Card className="p-16 text-center text-xs text-muted-foreground rounded-2xl border-dashed">
            <Building2 className="w-8 h-8 mx-auto mb-2 text-muted-foreground/50" />
            No travel agency applications found matching the selected filter.
          </Card>
        ) : (
          filteredAgencies.map((agency) => {
            const agencyId = agency.host_id || agency.user_id;
            const isExpanded = expandedIds.has(agencyId);
            const kyc = agency.kyc || {};
            const photos = Array.isArray(kyc.verification_photos) && kyc.verification_photos.length > 0
              ? kyc.verification_photos
              : kyc.verification_photo_url
                ? [kyc.verification_photo_url]
                : [];

            const isApproved = agency.status === "approved" || agency.status === "verified" || agency.status === "active";
            const isBlocked = agency.status === "blocked" || agency.status === "suspended";
            const isRejected = agency.status === "rejected" || agency.status === "failed";
            const isInReview = ["submitted", "under_review", "pending"].includes(String(agency.status || "").toLowerCase());
            const isUnderReview =
              agency.status === "submitted" ||
              agency.status === "under_review" ||
              agency.status === "pending";
            const isNeedsChanges = agency.status === "needs_changes" || agency.status === "correction_required";
            const isKycPending = agency.status === "draft" || !agency.status || isNeedsChanges;

            const activeBanks = (agency.bank_accounts || []).filter((b) => !b.is_deleted);
            const primaryBank = activeBanks.find((b) => b.is_primary) || activeBanks[0];
            const panVal = kyc.pan_number || agency.pan_number || agency.draft_data?.pan_number;
            const panUrl = kyc.pan_card_url || agency.pan_card_url || agency.draft_data?.pan_card_url;
            const gstUrl = agency.gst_doc_url || agency.draft_data?.gst_doc_url || kyc.gst_doc_url;
            const bizUrl = agency.business_doc_url || agency.draft_data?.business_doc_url || kyc.business_doc_url;

            const hasStartedKyc = Boolean(
              panVal ||
              panUrl ||
              gstUrl ||
              bizUrl ||
              activeBanks.length > 0 ||
              photos.length > 0 ||
              agency.submitted_at ||
              (agency.step_completed && agency.step_completed > 1) ||
              agency.draft_data?.pan_number ||
              agency.draft_data?.business_type ||
              (agency.legal_business_name && agency.legal_business_name !== agency.display_name)
            );

            const contactPhone = agency.contact_phone || agency.user?.phone || agency.draft_data?.contact_phone;
            const contactEmail = agency.contact_email || agency.user?.email || agency.draft_data?.contact_email;
            const displayName = agency.display_name || agency.draft_data?.display_name || agency.user?.name || "Unnamed Agency Lead";
            const legalName = agency.legal_business_name || agency.draft_data?.legal_business_name;

            return (
              <Card
                key={agencyId}
                className={cn(
                  "rounded-2xl border transition-all duration-200 overflow-hidden bg-card",
                  isExpanded
                    ? "border-primary/40 shadow-md ring-1 ring-primary/10"
                    : "border-border/70 hover:border-primary/30 hover:shadow-sm"
                )}
              >
                {/* Agency Top Header Bar (Clickable to slide down / expand) */}
                <div
                  onClick={() => toggleExpand(agencyId)}
                  className={cn(
                    "p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 cursor-pointer select-none transition-colors",
                    isExpanded ? "bg-muted/30" : "hover:bg-muted/20"
                  )}
                >
                  <div className="flex items-start sm:items-center gap-3.5 min-w-0 flex-1">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-primary/15 to-primary/5 text-primary flex items-center justify-center font-bold text-lg shrink-0 overflow-hidden border border-primary/20 shadow-xs">
                      {agency.logo_url ? (
                        <img
                          src={agency.logo_url}
                          alt=""
                          className="w-full h-full object-cover hover:scale-105 transition-transform"
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveMediaModal({
                              title: `${displayName} - Official Logo`,
                              url: agency.logo_url,
                            });
                          }}
                        />
                      ) : (
                        <Building2 className="w-6 h-6 text-primary" />
                      )}
                    </div>

                    <div className="space-y-1.5 min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-bold text-base text-foreground font-display tracking-tight">
                          {displayName}
                        </h3>
                        <Badge className="bg-primary/10 text-primary border border-primary/20 text-[10px] font-bold py-0.5 px-2 rounded-md">
                          🏢 Travel Agency
                        </Badge>
                        {hasStartedKyc && agency.business_type && (
                          <Badge variant="outline" className="text-[10px] font-medium capitalize bg-background">
                            {agency.business_type}
                          </Badge>
                        )}
                        {(agency.is_influencer || agency.draft_data?.is_influencer) && (
                          <Badge className="bg-purple-500/10 text-purple-700 dark:text-purple-300 border border-purple-500/20 text-[10px] font-bold py-0.5 px-2 rounded-md flex items-center gap-1">
                            <Sparkles className="w-3 h-3 text-purple-600 dark:text-purple-400" />
                            Creator / Influencer
                          </Badge>
                        )}
                      </div>

                      {/* Compact Quick Summary Chips */}
                      <div className="flex items-center gap-2.5 flex-wrap text-[11px] text-muted-foreground">
                        {contactPhone && (
                          <span className="inline-flex items-center gap-1">
                            <Phone className="w-3 h-3 text-muted-foreground/70" />
                            <span className="font-medium text-foreground/80">{contactPhone}</span>
                          </span>
                        )}
                        {(agency.city || agency.state) && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-muted-foreground/70" />
                            <span>{agency.city ? `${agency.city}, ${agency.state || "India"}` : "India"}</span>
                          </span>
                        )}
                        {contactEmail && (
                          <span className="inline-flex items-center gap-1 truncate max-w-[200px]">
                            <Mail className="w-3 h-3 text-muted-foreground/70" />
                            <span className="truncate">{contactEmail}</span>
                          </span>
                        )}

                        {/* Quick Bank Status Pill */}
                        {primaryBank ? (
                          <span
                            className={cn(
                              "inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-semibold text-[10px]",
                              primaryBank.verification_status === "verified"
                                ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20"
                                : "bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20"
                            )}
                          >
                            <Landmark className="w-2.5 h-2.5" />
                            {primaryBank.verification_status === "verified" ? "Bank Verified" : "Bank Pending"}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20 text-[10px] font-semibold">
                            <Landmark className="w-2.5 h-2.5" /> No Bank
                          </span>
                        )}

                        {/* Quick PAN KYC Pill */}
                        {panVal ? (
                          <span
                            className={cn(
                              "inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-semibold text-[10px]",
                              kyc.pan_status === "verified"
                                ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20"
                                : "bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20"
                            )}
                          >
                            <ShieldCheck className="w-2.5 h-2.5" />
                            {kyc.pan_status === "verified" ? "PAN Verified" : "PAN Submitted"}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-rose-500/10 text-rose-700 dark:text-rose-300 border border-rose-500/20 text-[10px] font-semibold">
                            PAN Missing
                          </span>
                        )}

                        {/* Statutory Doc Pill */}
                        {bizUrl || gstUrl ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-500/10 text-blue-700 dark:text-blue-300 border border-blue-500/20 text-[10px] font-semibold">
                            <FileText className="w-2.5 h-2.5" /> Docs Attached
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-muted/60 text-muted-foreground text-[10px]">
                            Docs Missing
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Right: Status Badge + Expand / Slide Down Button */}
                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pt-2 lg:pt-0 border-t lg:border-0 border-border/40">
                    <div className="flex flex-col items-start sm:items-end gap-0.5">
                      <Badge
                        className={cn(
                          "text-xs font-bold px-3 py-1 rounded-xl capitalize shadow-2xs flex items-center gap-1.5",
                          isApproved
                            ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30"
                            : isBlocked
                              ? "bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30"
                              : isUnderReview
                                ? "bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-500/30"
                                : isNeedsChanges
                                  ? "bg-amber-500/20 text-amber-800 dark:text-amber-200 border border-amber-500/40"
                                  : isRejected
                                    ? "bg-destructive/15 text-destructive border border-destructive/30"
                                    : "bg-amber-500/15 text-amber-800 dark:text-amber-200 border border-amber-500/30"
                        )}
                      >
                        {isApproved ? (
                          "🟢 Verified Agency"
                        ) : isBlocked ? (
                          "🚫 Blocked"
                        ) : isUnderReview ? (
                          "🟡 Under Review"
                        ) : isNeedsChanges ? (
                          "⚠️ Corrections Needed"
                        ) : isRejected ? (
                          "🔴 Rejected"
                        ) : !hasStartedKyc ? (
                          <>
                            <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                            <span>⏳ KYC Not Started</span>
                          </>
                        ) : (
                          <>
                            <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                            <span>⏳ KYC In Progress</span>
                          </>
                        )}
                      </Badge>
                      <span className="text-[10px] text-muted-foreground">
                        {agency.submitted_at
                          ? `Submitted: ${new Date(agency.submitted_at).toLocaleDateString()}`
                          : `Lead: ${new Date(agency.created_at || agency.user?.created_at || Date.now()).toLocaleDateString()}`}
                      </span>
                    </div>

                    {/* Slide Down Toggle Action Button */}
                    <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border/80 bg-background hover:bg-muted/60 text-xs font-bold text-foreground transition-all shadow-xs group">
                      <span>{isExpanded ? "Hide Details" : "Review Details"}</span>
                      <ChevronDown
                        className={cn(
                          "w-4 h-4 text-muted-foreground transition-transform duration-300 group-hover:text-foreground",
                          isExpanded && "rotate-180 text-primary"
                        )}
                      />
                    </div>
                  </div>
                </div>

                {/* Slide Down Expanded Contents */}
                {isExpanded && (
                  <div className="p-5 pt-4 space-y-5 border-t border-border/60 animate-in fade-in slide-in-from-top-4 duration-300 ease-out">
                    {/* KYC Pending Outreach & Tracking Callout */}
                    {isKycPending && (
                      <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/25 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-800 dark:text-amber-200 border border-amber-500/30">
                              {hasStartedKyc ? "⏳ KYC In Progress" : "📝 KYC Not Started"}
                            </span>
                            <span className="text-xs font-bold text-foreground">
                              {hasStartedKyc ? "Tour Operator KYC Incomplete" : "Tour Operator Lead (KYC Not Started)"}
                            </span>
                          </div>
                          <p className="text-[11px] text-muted-foreground">
                            {hasStartedKyc
                              ? "This travel agency has started filling KYC details but has not finalized and submitted for verification yet."
                              : "This travel agency logged into the partner portal but has not started their KYC verification yet. Reach out to guide them through onboarding."}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {contactPhone && (
                            <Button
                              size="sm"
                              variant="outline"
                              asChild
                              className="h-8 rounded-xl text-xs font-bold gap-1.5 border-amber-500/30 hover:bg-amber-500/10 text-foreground"
                            >
                              <a href={`tel:${contactPhone}`}>
                                <Phone className="w-3.5 h-3.5 text-primary" /> Call Partner
                              </a>
                            </Button>
                          )}
                          {contactEmail && (
                            <Button
                              size="sm"
                              variant="outline"
                              asChild
                              className="h-8 rounded-xl text-xs font-bold gap-1.5 border-amber-500/30 hover:bg-amber-500/10 text-foreground"
                            >
                              <a
                                href={`mailto:${contactEmail}?subject=Complete%20Your%20MyGroupTrip%20Partner%20KYC%20Verification&body=Hi%20${encodeURIComponent(displayName)},%0A%0AWe%20noticed%20you%20started%20setting%20up%20your%20Travel%20Agency%20profile%20on%20MyGroupTrip.%20Please%20let%20us%20know%20if%20you%20need%20any%20assistance%20completing%20your%20KYC%20verification.%0A%0ABest%20regards,%0AMyGroupTrip%20Team`}
                              >
                                <Mail className="w-3.5 h-3.5 text-primary" /> Email Partner
                              </a>
                            </Button>
                          )}
                        </div>
                      </div>
                    )}

                    {/* 2-Column Info Grid: Details & KYC Proofs */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
                      {/* Left Column: Agency Overview */}
                      <div className="p-5 rounded-2xl bg-muted/20 border border-border/60 space-y-4 flex flex-col justify-between">
                        <div className="space-y-3">
                          <div className="flex items-center justify-between pb-2 border-b border-border/40">
                            <span className="font-bold text-sm text-foreground flex items-center gap-2">
                              <Building2 className="w-4 h-4 text-primary" /> Agency Profile Details
                            </span>
                            {agency.legal_business_name && (
                              <Badge variant="outline" className="text-[11px] font-semibold">
                                Legal: {agency.legal_business_name}
                              </Badge>
                            )}
                          </div>

                          {/* Contact & Location Details Grid */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            {/* Phone Number */}
                            <div className="p-2.5 rounded-xl bg-background border border-border/50 shadow-xs">
                              <span className="text-[10px] uppercase font-bold text-muted-foreground flex items-center gap-1 mb-0.5">
                                <Phone className="w-3 h-3 text-primary" /> Phone Number
                              </span>
                              {agency.contact_phone ? (
                                <a
                                  href={`tel:${agency.contact_phone}`}
                                  className="font-bold text-foreground hover:text-primary transition-colors text-xs inline-block"
                                >
                                  {agency.contact_phone}
                                </a>
                              ) : (
                                <span className="text-muted-foreground text-xs italic">Not Provided</span>
                              )}
                            </div>

                            {/* Location */}
                            <div className="p-2.5 rounded-xl bg-background border border-border/50 shadow-xs">
                              <span className="text-[10px] uppercase font-bold text-muted-foreground flex items-center gap-1 mb-0.5">
                                <MapPin className="w-3 h-3 text-primary" /> Operating Location
                              </span>
                              <span className="font-bold text-foreground text-xs truncate block">
                                {agency.city ? `${agency.city}, ${agency.state || "India"}` : "India"}
                              </span>
                            </div>

                            {/* Contact Email */}
                            {agency.contact_email && (
                              <div className="p-2.5 rounded-xl bg-background border border-border/50 shadow-xs">
                                <span className="text-[10px] uppercase font-bold text-muted-foreground flex items-center gap-1 mb-0.5">
                                  <Mail className="w-3 h-3 text-primary" /> Contact Email
                                </span>
                                <a
                                  href={`mailto:${agency.contact_email}`}
                                  className="font-bold text-foreground hover:text-primary transition-colors text-xs truncate block"
                                >
                                  {agency.contact_email}
                                </a>
                              </div>
                            )}

                            {/* Website */}
                            {agency.website_url && (
                              <div className="p-2.5 rounded-xl bg-background border border-border/50 shadow-xs">
                                <span className="text-[10px] uppercase font-bold text-muted-foreground flex items-center gap-1 mb-0.5">
                                  <Globe className="w-3 h-3 text-primary" /> Website
                                </span>
                                <a
                                  href={agency.website_url.startsWith("http") ? agency.website_url : `https://${agency.website_url}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="font-bold text-primary hover:underline text-xs flex items-center gap-1 truncate"
                                >
                                  <span>{agency.website_url.replace(/^https?:\/\//, "")}</span>
                                  <ExternalLink className="w-3 h-3 shrink-0" />
                                </a>
                              </div>
                            )}

                            {/* Google Business Profile */}
                            {(() => {
                              const googleBizUrl = agency.google_business_url || agency.draft_data?.google_business_url;
                              if (!googleBizUrl) return null;
                              return (
                                <div className="p-2.5 rounded-xl bg-background border border-border/50 shadow-xs">
                                  <span className="text-[10px] uppercase font-bold text-muted-foreground flex items-center gap-1 mb-0.5">
                                    <Globe className="w-3 h-3 text-primary" /> Google Business
                                  </span>
                                  <a
                                    href={googleBizUrl.startsWith("http") ? googleBizUrl : `https://${googleBizUrl}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="font-bold text-primary hover:underline text-xs flex items-center gap-1 truncate"
                                  >
                                    <span>View Business Profile</span>
                                    <ExternalLink className="w-3 h-3 shrink-0" />
                                  </a>
                                </div>
                              );
                            })()}

                            {/* Full Office Address */}
                            {(() => {
                              const officeAddress = (
                                agency.office_address ||
                                agency.address ||
                                agency.draft_data?.office_address ||
                                agency.draft_data?.address ||
                                ""
                              ).trim();
                              if (!officeAddress) return null;
                              return (
                                <div className="p-2.5 rounded-xl bg-background border border-border/50 shadow-xs sm:col-span-2">
                                  <span className="text-[10px] uppercase font-bold text-muted-foreground flex items-center gap-1 mb-0.5">
                                    <MapPin className="w-3 h-3 text-primary" /> Full Office Address
                                  </span>
                                  <span className="font-medium text-foreground text-xs block leading-relaxed whitespace-pre-wrap">
                                    {officeAddress}
                                  </span>
                                </div>
                              );
                            })()}

                            {/* Content Creator / Influencer Channels */}
                            {(() => {
                              const isInfluencer = Boolean(agency.is_influencer || agency.draft_data?.is_influencer);
                              if (!isInfluencer) return null;
                              const platforms = agency.influencer_platforms || agency.draft_data?.influencer_platforms || [];
                              const infData = agency.influencer_data || agency.draft_data?.influencer_data || {};
                              return (
                                <div className="p-3 rounded-xl bg-purple-50/50 dark:bg-purple-950/20 border border-purple-200/60 dark:border-purple-800/40 shadow-xs sm:col-span-2 space-y-2">
                                  <div className="flex items-center justify-between">
                                    <span className="text-[10px] uppercase font-bold text-purple-700 dark:text-purple-300 flex items-center gap-1.5">
                                      <Sparkles className="w-3.5 h-3.5 text-purple-600" /> Content Creator / Influencer Channels
                                    </span>
                                    <div className="flex items-center gap-1">
                                      {platforms.map((p) => (
                                        <Badge key={p} variant="secondary" className="text-[9px] uppercase font-bold px-1.5 py-0">
                                          {p}
                                        </Badge>
                                      ))}
                                    </div>
                                  </div>
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-xs">
                                    {platforms.includes("instagram") && infData.instagram?.username_or_url && (
                                      <div className="flex items-center gap-1.5 p-1.5 rounded-lg bg-background border border-border/50">
                                        <Instagram className="w-3.5 h-3.5 text-pink-600 shrink-0" />
                                        <span className="text-[11px] font-medium text-foreground truncate">
                                          {infData.instagram.username_or_url}
                                        </span>
                                      </div>
                                    )}
                                    {platforms.includes("youtube") && (infData.youtube?.channel_name || infData.youtube?.channel_url) && (
                                      <div className="flex items-center gap-1.5 p-1.5 rounded-lg bg-background border border-border/50">
                                        <Youtube className="w-3.5 h-3.5 text-red-600 shrink-0" />
                                        <span className="text-[11px] font-medium text-foreground truncate">
                                          {infData.youtube.channel_name || "YouTube"}
                                          {infData.youtube.channel_url && (
                                            <a
                                              href={infData.youtube.channel_url.startsWith("http") ? infData.youtube.channel_url : `https://${infData.youtube.channel_url}`}
                                              target="_blank"
                                              rel="noopener noreferrer"
                                              className="text-primary hover:underline ml-1 font-bold"
                                            >
                                              ↗
                                            </a>
                                          )}
                                        </span>
                                      </div>
                                    )}
                                    {platforms.includes("blog") && (infData.blog?.website_name || infData.blog?.website_url) && (
                                      <div className="flex items-center gap-1.5 p-1.5 rounded-lg bg-background border border-border/50">
                                        <Globe className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                                        <span className="text-[11px] font-medium text-foreground truncate">
                                          {infData.blog.website_name || "Blog"}
                                          {infData.blog.website_url && (
                                            <a
                                              href={infData.blog.website_url.startsWith("http") ? infData.blog.website_url : `https://${infData.blog.website_url}`}
                                              target="_blank"
                                              rel="noopener noreferrer"
                                              className="text-primary hover:underline ml-1 font-bold"
                                            >
                                              ↗
                                            </a>
                                          )}
                                        </span>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              );
                            })()}
                          </div>

                          {/* Bio / Description */}
                          <div className="space-y-1 pt-1">
                            <span className="text-[11px] font-bold text-muted-foreground">About Agency / Bio:</span>
                            {agency.bio ? (
                              <div className="p-3 rounded-xl bg-background border border-border/50 text-xs text-foreground/90 leading-relaxed font-sans shadow-xs">
                                {agency.bio}
                              </div>
                            ) : (
                              <p className="text-xs text-muted-foreground italic p-2.5 bg-background rounded-lg border border-border/40">
                                No bio provided.
                              </p>
                            )}
                          </div>

                          {agency.operating_destinations && agency.operating_destinations.length > 0 && (
                            <div className="pt-1">
                              <span className="text-[11px] font-bold text-muted-foreground block mb-1.5">Operating Regions:</span>
                              <div className="flex flex-wrap gap-1.5">
                                {agency.operating_destinations.map((dest, i) => (
                                  <Badge key={i} variant="secondary" className="text-[11px] font-semibold py-0.5 px-2.5 rounded-lg">
                                    {dest}
                                  </Badge>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Commercial Registration / Verification Info */}
                        <div className="pt-3 border-t border-border/40 grid grid-cols-2 gap-3 text-xs">
                          <div className="p-2.5 rounded-xl bg-background border border-border/40">
                            <span className="text-[10px] uppercase font-bold text-muted-foreground block">Registration Type</span>
                            <strong className="text-foreground capitalize text-xs">{agency.business_type || "Proprietorship"}</strong>
                          </div>
                          <div className="p-2.5 rounded-xl bg-background border border-border/40">
                            <span className="text-[10px] uppercase font-bold text-muted-foreground block">Account Holder</span>
                            <strong className="text-foreground text-xs">{agency.user?.name || "Organizer"}</strong>
                          </div>
                        </div>
                      </div>

                      {/* Right Column: Statutory KYC Proofs & Verification */}
                      <div className="p-5 rounded-2xl bg-muted/20 border border-border/60 space-y-4">
                        <div className="flex items-center justify-between pb-2 border-b border-border/40">
                          <span className="font-bold text-sm text-foreground flex items-center gap-2">
                            <ShieldCheck className="w-4 h-4 text-emerald-600" /> KYC & Statutory Verification
                          </span>
                          {kyc.pan_status && (
                            <Badge
                              variant="outline"
                              className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-md ${kyc.pan_status === "verified"
                                ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/30"
                                : "bg-amber-500/10 text-amber-600 border-amber-500/30"
                                }`}
                            >
                              PAN: {kyc.pan_status}
                            </Badge>
                          )}
                        </div>

                        {/* K4: result of the automatic Income Tax PAN check */}
                        <div
                          className={`text-[11px] rounded-xl px-3 py-2 border ${kyc.pan_checked_at == null
                            ? "bg-muted/40 border-border text-muted-foreground"
                            : kyc.pan_check_valid && ["DIRECT_MATCH", "GOOD_PARTIAL_MATCH"].includes(kyc.pan_name_match)
                              ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-400"
                              : "bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-400"
                            }`}
                        >
                          {kyc.pan_checked_at == null
                            ? "PAN not auto-checked (service unavailable). Verify the PAN card manually."
                            : `Income Tax check: ${kyc.pan_check_valid ? "PAN exists" : "PAN not found"}` +
                            (kyc.pan_registered_name ? ` · Registered name: ${kyc.pan_registered_name}` : "") +
                            (kyc.pan_name_match ? ` · Name match: ${kyc.pan_name_match.replace(/_/g, " ").toLowerCase()}${kyc.pan_name_score != null ? ` (${kyc.pan_name_score})` : ""}` : "")}
                        </div>
                        {agency.corrections_submitted_at && isInReview && (
                          <div className="text-[11px] rounded-xl px-3 py-2 border bg-sky-500/10 border-sky-500/30 text-sky-700 dark:text-sky-300">
                            Corrections received {new Date(agency.corrections_submitted_at).toLocaleString("en-IN")}. Documents still marked verified were not changed.
                          </div>
                        )}

                        {/* Numbers Grid */}
                        <div className="grid grid-cols-2 gap-3">
                          <div className="p-3 rounded-xl bg-background border border-border/50 shadow-xs">
                            <span className="text-[10px] uppercase font-bold text-muted-foreground block mb-0.5">PAN Number</span>
                            <span className="font-mono font-bold text-foreground text-xs uppercase tracking-wider">
                              {kyc.pan_number || agency.pan_number || agency.draft_data?.pan_number || "Not Provided"}
                            </span>
                          </div>

                          <div className="p-3 rounded-xl bg-background border border-border/50 shadow-xs">
                            <span className="text-[10px] uppercase font-bold text-muted-foreground block mb-0.5">GSTIN Number</span>
                            <span className="font-mono font-bold text-foreground text-xs uppercase tracking-wider">
                              {agency.gst_number || agency.draft_data?.gst_number || kyc.gst_number || "NOT REGISTERED"}
                            </span>
                          </div>
                        </div>

                        {/* Uploaded Documents List */}
                        <div className="space-y-2 pt-1">
                          <span className="text-[11px] font-bold text-muted-foreground block">Uploaded Statutory Documents:</span>
                          <div className="flex flex-wrap gap-2">
                            {(() => {
                              const panUrl = kyc.pan_card_url || agency.pan_card_url || agency.draft_data?.pan_card_url;
                              const gstUrl = agency.gst_doc_url || agency.draft_data?.gst_doc_url || kyc.gst_doc_url;
                              const bizUrl = agency.business_doc_url || agency.draft_data?.business_doc_url || kyc.business_doc_url;

                              if (!panUrl && !gstUrl && !bizUrl) {
                                return <span className="text-xs text-muted-foreground italic">No statutory document files attached.</span>;
                              }

                              return (
                                <>
                                  {panUrl && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        openDocModal(
                                          `${agency.display_name || "Agency"} - PAN Card Document`,
                                          panUrl
                                        )
                                      }
                                      className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-background border border-border hover:border-primary hover:bg-primary/5 text-xs font-bold text-foreground transition-all shadow-xs group cursor-pointer"
                                    >
                                      <FileText className="w-4 h-4 text-primary group-hover:scale-110 transition-transform" />
                                      <span>PAN Document ({isPdfDoc(panUrl) ? "PDF" : "Image"})</span>
                                      <Eye className="w-3.5 h-3.5 text-muted-foreground group-hover:text-primary transition-colors ml-0.5" />
                                    </button>
                                  )}

                                  {gstUrl && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        openDocModal(
                                          `${agency.display_name || "Agency"} - GST Certificate`,
                                          gstUrl
                                        )
                                      }
                                      className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-background border border-border hover:border-emerald-500 hover:bg-emerald-500/5 text-xs font-bold text-foreground transition-all shadow-xs group cursor-pointer"
                                    >
                                      <FileText className="w-4 h-4 text-emerald-600 group-hover:scale-110 transition-transform" />
                                      <span>GST Certificate ({isPdfDoc(gstUrl) ? "PDF" : "Image"})</span>
                                      <Eye className="w-3.5 h-3.5 text-muted-foreground group-hover:text-emerald-600 transition-colors ml-0.5" />
                                    </button>
                                  )}

                                  {bizUrl && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        openDocModal(
                                          `${agency.display_name || "Agency"} - Business Registration Proof`,
                                          bizUrl
                                        )
                                      }
                                      className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-background border border-border hover:border-blue-500 hover:bg-blue-500/5 text-xs font-bold text-foreground transition-all shadow-xs group cursor-pointer"
                                    >
                                      <FileText className="w-4 h-4 text-blue-600 group-hover:scale-110 transition-transform" />
                                      <span>Business Proof ({isPdfDoc(bizUrl) ? "PDF" : "Image"})</span>
                                      <Eye className="w-3.5 h-3.5 text-muted-foreground group-hover:text-blue-600 transition-colors ml-0.5" />
                                    </button>
                                  )}
                                </>
                              );
                            })()}
                          </div>
                        </div>

                        {/* Proof Documents & Verification Photos */}
                        <div className="space-y-2 pt-1 border-t border-border/40">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-bold text-muted-foreground">Agency & Workspace Photos:</span>
                            {photos.length > 0 && (
                              <Badge variant="secondary" className="text-[10px] font-bold">
                                {photos.length} photo{photos.length > 1 ? "s" : ""}
                              </Badge>
                            )}
                          </div>
                          {photos.length > 0 ? (
                            <div className="flex flex-wrap gap-2.5">
                              {photos.map((imgUrl, idx) => (
                                <div
                                  key={idx}
                                  onClick={() =>
                                    setActiveMediaModal({
                                      title: `${agency.display_name} - Agency Photo #${idx + 1}`,
                                      url: imgUrl,
                                    })
                                  }
                                  className="relative w-20 h-20 rounded-xl overflow-hidden border border-border bg-background cursor-pointer group hover:ring-2 hover:ring-primary transition-all shadow-xs"
                                >
                                  <img src={imgUrl} alt="" className="w-full h-full object-cover transition-transform group-hover:scale-105" />
                                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                                    <Eye className="w-5 h-5 text-white" />
                                  </div>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <div className="p-3 text-center rounded-xl bg-background border border-dashed border-border/60 text-muted-foreground text-xs">
                              No agency workspace photos uploaded.
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Settlement & Payout Bank Accounts */}
                    {(() => {
                      const activeBanks = (agency.bank_accounts || []).filter((b) => !b.is_deleted);
                      return (
                        <div className="p-5 rounded-2xl bg-muted/20 border border-border/60 space-y-4">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-border/40">
                            <div className="flex items-center gap-2">
                              <Landmark className="w-4 h-4 text-primary" />
                              <span className="font-bold text-sm text-foreground">
                                Settlement & Payout Bank Accounts
                              </span>
                              <Badge variant="secondary" className="text-[10px] font-bold">
                                {activeBanks.length} {activeBanks.length === 1 ? "Account" : "Accounts"}
                              </Badge>
                            </div>
                            <span className="text-[11px] text-muted-foreground">
                              Trip earnings will be disbursed to the verified primary account
                            </span>
                          </div>

                          {activeBanks.length > 0 ? (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                              {activeBanks.map((bank) => {
                                const isVerified = bank.verification_status === "verified";
                                const isRejected = bank.verification_status === "failed" || bank.verification_status === "rejected";
                                const isPending = !isVerified && !isRejected;

                                return (
                                  <div
                                    key={bank.account_id}
                                    className={`p-4 rounded-xl bg-background border transition-all ${bank.is_primary
                                      ? "border-emerald-500/50 shadow-xs ring-1 ring-emerald-500/20"
                                      : "border-border/60"
                                      } space-y-3`}
                                  >
                                    {/* Header: Bank Name & Status Badges */}
                                    <div className="flex items-start justify-between gap-2">
                                      <div className="space-y-0.5">
                                        <div className="flex items-center gap-1.5">
                                          <Landmark className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                                          <span className="font-bold text-xs text-foreground">
                                            {bank.bank_name || "Bank Account"}
                                          </span>
                                        </div>
                                        {bank.account_holder_name && (
                                          <p className="text-[11px] font-medium text-muted-foreground">
                                            Beneficiary: <strong className="text-foreground">{bank.account_holder_name}</strong>
                                          </p>
                                        )}
                                      </div>

                                      <div className="flex flex-col items-end gap-1 shrink-0">
                                        {bank.is_primary && (
                                          <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 text-[10px] font-bold py-0.5 px-2 rounded-md">
                                            Primary Account
                                          </Badge>
                                        )}
                                        <Badge
                                          variant="outline"
                                          className={`text-[9px] uppercase font-bold px-1.5 py-0 rounded-md ${isVerified
                                            ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/30"
                                            : isRejected
                                              ? "bg-destructive/10 text-destructive border-destructive/30"
                                              : "bg-amber-500/10 text-amber-600 border-amber-500/30"
                                            }`}
                                        >
                                          {isVerified ? "Verified (Secure ID)" : isRejected ? "Rejected" : "Pending"}
                                        </Badge>
                                      </div>
                                    </div>

                                    {/* Account Number & IFSC Grid */}
                                    <div className="grid grid-cols-2 gap-2 text-xs pt-1">
                                      <div className="p-2.5 rounded-lg bg-muted/30 border border-border/40">
                                        <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                                          Account Number
                                        </span>
                                        <span className="font-mono font-bold text-foreground tracking-wider">
                                          {bank.bank_account_number}
                                        </span>
                                      </div>
                                      <div className="p-2.5 rounded-lg bg-muted/30 border border-border/40">
                                        <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                                          IFSC Code
                                        </span>
                                        <span className="font-mono font-bold text-foreground">
                                          {bank.ifsc_code}
                                        </span>
                                      </div>
                                    </div>

                                    {bank.upi_id && (
                                      <div className="p-2 rounded-lg bg-muted/20 border border-border/30 text-[11px] flex justify-between">
                                        <span className="text-muted-foreground">UPI ID:</span>
                                        <span className="font-mono font-bold text-foreground">{bank.upi_id}</span>
                                      </div>
                                    )}

                                    {/* Rejection / Verified info note */}
                                    {bank.rejection_reason && (
                                      <div className="p-2 rounded-lg bg-destructive/10 border border-destructive/20 text-[11px] text-destructive">
                                        <strong>Rejection reason:</strong> {bank.rejection_reason}
                                      </div>
                                    )}
                                    {isVerified && bank.verified_at && (
                                      <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                        <span>Verified on {new Date(bank.verified_at).toLocaleDateString()}</span>
                                      </div>
                                    )}

                                    {/* Admin Quick Actions for this bank account */}
                                    <div className="pt-2 border-t border-border/40 flex items-center justify-end gap-2">
                                      {!isVerified && (
                                        <span className="text-[11px] text-muted-foreground">Partner must verify and save through Cashfree.</span>
                                      )}
                                      {!isRejected && (
                                        <Button
                                          size="sm"
                                          variant="outline"
                                          onClick={() =>
                                            setBankRejectModal({
                                              isOpen: true,
                                              agencyId: agency.host_id,
                                              accountId: bank.account_id,
                                              bankName: `${bank.bank_name} (${bank.bank_account_number})`,
                                            })
                                          }
                                          disabled={reviewingBankId === bank.account_id}
                                          className="h-7 px-2.5 rounded-lg text-[11px] font-bold text-destructive border-destructive/30 hover:bg-destructive/10 cursor-pointer"
                                        >
                                          <XCircle className="w-3 h-3 mr-1" />
                                          Reject Bank
                                        </Button>
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          ) : agency.draft_data?.bankAccountNumber ? (
                            <div className="p-4 rounded-xl bg-background border border-amber-500/30 shadow-xs space-y-2">
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-bold text-foreground">Draft Onboarding Bank Details</span>
                                <Badge variant="outline" className="text-[10px] text-amber-600 border-amber-500/30 bg-amber-500/10">
                                  Pending Onboarding Sync
                                </Badge>
                              </div>
                              <div className="grid grid-cols-2 gap-2 text-xs">
                                <div className="p-2 rounded bg-muted/40">
                                  <span className="text-[10px] text-muted-foreground block">Account Number</span>
                                  <span className="font-mono font-bold text-foreground">{agency.draft_data.bankAccountNumber}</span>
                                </div>
                                <div className="p-2 rounded bg-muted/40">
                                  <span className="text-[10px] text-muted-foreground block">IFSC Code</span>
                                  <span className="font-mono font-bold text-foreground">{agency.draft_data.ifscCode || "N/A"}</span>
                                </div>
                              </div>
                            </div>
                          ) : (
                            <div className="p-4 rounded-xl bg-background border border-dashed border-border/60 text-center space-y-1">
                              <p className="text-xs text-muted-foreground font-medium">
                                No settlement bank account linked yet.
                              </p>
                              <p className="text-[11px] text-amber-600 dark:text-amber-400 font-semibold">
                                The agency must link and verify a bank account in their Partner Portal to receive payouts.
                              </p>
                            </div>
                          )}
                        </div>
                      );
                    })()}

                    {/* Rejection/Block reason banner if present */}
                    {(agency.rejection_reason || isBlocked) && (
                      <div className="p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-xs text-destructive flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                        <div>
                          <span className="font-bold">{isBlocked ? "Account Block Reason:" : "Rejection Reason:"}</span>
                          <p className="mt-0.5 text-[11px] opacity-90">{agency.rejection_reason || "Agency account blocked by Admin."}</p>
                        </div>
                      </div>
                    )}

                    {isApproved && agency.host_id && (
                      <AgencyCommissionControl
                        key={`${agency.host_id}:${agency.commission_rate_override ?? "default"}`}
                        agencyId={agency.host_id}
                        override={agency.commission_rate_override}
                        platformRate={platformCommissionRate}
                        onSaved={(override) => handleCommissionSaved(agency.host_id, override)}
                      />
                    )}

                    {/* Action Buttons Bar */}
                    <div className="pt-3 border-t border-border/60 flex flex-wrap items-center justify-end gap-2">
                      {/* K3: actions offered only where the backend allows the transition */}
                      {isInReview && (
                        <>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setSelectedAgency(agency);
                              setReviewAction("request_changes");
                            }}
                            className="rounded-xl text-xs font-bold text-sky-700 dark:text-sky-300 border-sky-500/30 hover:bg-sky-600 hover:text-white transition-colors"
                          >
                            <AlertCircle className="w-3.5 h-3.5 mr-1" /> Request changes
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setSelectedAgency(agency);
                              setReviewAction("reject");
                            }}
                            className="rounded-xl text-xs font-bold text-destructive border-destructive/30 hover:bg-destructive hover:text-white hover:border-destructive transition-colors"
                          >
                            <XCircle className="w-3.5 h-3.5 mr-1" /> Reject
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setSelectedAgency(agency);
                              setReviewAction("block");
                            }}
                            className="rounded-xl text-xs font-bold text-amber-700 dark:text-amber-300 border-amber-500/30 hover:bg-amber-600 hover:text-white transition-colors"
                          >
                            <Ban className="w-3.5 h-3.5 mr-1" /> Block
                          </Button>
                          <Button
                            size="sm"
                            onClick={() => {
                              setSelectedAgency(agency);
                              setReviewAction("approve");
                            }}
                            className="rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Approve Agency
                          </Button>
                        </>
                      )}

                      {!isInReview && !isBlocked && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setSelectedAgency(agency);
                            setReviewAction("block");
                          }}
                          className="rounded-xl text-xs font-bold text-amber-700 dark:text-amber-300 border-amber-500/30 hover:bg-amber-600 hover:text-white transition-colors"
                        >
                          <Ban className="w-3.5 h-3.5 mr-1" /> Block Agency
                        </Button>
                      )}

                      {isBlocked && (
                        <Button
                          size="sm"
                          onClick={() => {
                            setSelectedAgency(agency);
                            setReviewAction("unblock");
                          }}
                          className="rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Unblock
                        </Button>
                      )}

                      {!isInReview && !isApproved && !isBlocked && (
                        <span className="text-[11px] text-muted-foreground mr-auto">
                          {isRejected ? "Rejected — the partner can correct and resubmit." : "Waiting for the partner to submit."}
                        </span>
                      )}

                      {/* Always available Delete Agency Option */}
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setAgencyToDelete(agency)}
                        className="rounded-xl text-xs font-bold text-destructive border-destructive/30 hover:bg-destructive hover:text-white hover:border-destructive transition-colors ml-auto"
                      >
                        <Trash2 className="w-3.5 h-3.5 mr-1" /> Delete Agency
                      </Button>
                    </div>
                  </div>
                )}
              </Card>
            );
          })
        )}
      </div>

      {/* Review / Block Confirmation Modal */}
      {selectedAgency && reviewAction && (
        <Dialog
          open={Boolean(selectedAgency && reviewAction)}
          onOpenChange={(open) => {
            if (!open) {
              setSelectedAgency(null);
              setReviewAction(null);
              setRejectionReason("");
            }
          }}
        >
          <DialogContent className="rounded-2xl max-w-md p-6">
            <DialogHeader>
              <DialogTitle className="text-base font-bold flex items-center gap-2">
                {reviewAction === "approve" ? (
                  <>
                    <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                    Approve Travel Agency Application
                  </>
                ) : reviewAction === "block" ? (
                  <>
                    <Ban className="w-5 h-5 text-amber-600" />
                    Block Travel Agency Account
                  </>
                ) : reviewAction === "unblock" ? (
                  <>
                    <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                    Unblock Travel Agency Account
                  </>
                ) : reviewAction === "request_changes" ? (
                  <>
                    <AlertCircle className="w-5 h-5 text-sky-600" />
                    Request Corrections
                  </>
                ) : (
                  <>
                    <XCircle className="w-5 h-5 text-destructive" />
                    Reject Travel Agency Application
                  </>
                )}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                {reviewAction === "approve"
                  ? `Are you sure you want to approve "${selectedAgency.display_name}"? This grants full verified travel agency privileges.`
                  : reviewAction === "block"
                    ? `Are you sure you want to block "${selectedAgency.display_name}"? All agency privileges and departures will be suspended immediately.`
                    : reviewAction === "unblock"
                      ? selectedAgency.approved_at
                        ? `"${selectedAgency.display_name}" was approved before the block and will be active again.`
                        : `"${selectedAgency.display_name}" was never approved, so it goes back to draft and must be submitted again.`
                      : reviewAction === "request_changes"
                        ? `Tick what "${selectedAgency.display_name}" must fix. Only these will be highlighted for the partner; other accepted documents stay accepted.`
                        : `Please enter a clear reason for rejecting "${selectedAgency.display_name}". This reason will be shown to the applicant.`}
              </DialogDescription>
            </DialogHeader>

            {reviewAction === "request_changes" && (
              <div className="grid grid-cols-2 gap-1.5 py-1">
                {CORRECTION_FIELD_OPTIONS.map(([value, label]) => (
                  <label key={value} className="flex items-center gap-2 text-xs text-foreground cursor-pointer">
                    <input
                      type="checkbox"
                      checked={correctionFields.includes(value)}
                      onChange={(e) =>
                        setCorrectionFields((prev) =>
                          e.target.checked ? [...prev, value] : prev.filter((f) => f !== value)
                        )
                      }
                    />
                    {label}
                  </label>
                ))}
              </div>
            )}

            {(reviewAction === "reject" || reviewAction === "block" || reviewAction === "request_changes") && (
              <div className="space-y-2 py-2">
                <label className="text-xs font-bold text-foreground">
                  {reviewAction === "block" ? "Block Reason (Optional)" : reviewAction === "request_changes" ? "Note to the partner *" : "Rejection Reason *"}
                </label>
                <Textarea
                  placeholder={
                    reviewAction === "block"
                      ? "e.g. Terms violation, customer dispute complaints, or unverified business documents..."
                      : "e.g. Uploaded PAN card image is unclear, or company documents are incomplete..."
                  }
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  className="rounded-xl text-xs"
                  rows={3}
                />
              </div>
            )}

            <DialogFooter className="gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSelectedAgency(null);
                  setReviewAction(null);
                  setRejectionReason("");
                  setCorrectionFields([]);
                }}
                className="rounded-xl text-xs"
              >
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={handleReviewAction}
                disabled={reviewing}
                className={`rounded-xl text-xs font-bold ${reviewAction === "approve" || reviewAction === "unblock"
                  ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                  : reviewAction === "block"
                    ? "bg-amber-600 hover:bg-amber-700 text-white"
                    : "bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  }`}
              >
                {reviewing
                  ? "Processing..."
                  : reviewAction === "approve"
                    ? "Confirm Approval"
                    : reviewAction === "block"
                      ? "Confirm Block"
                      : reviewAction === "unblock"
                        ? "Confirm Unblock"
                        : reviewAction === "request_changes"
                          ? "Send to Partner"
                          : "Confirm Rejection"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* Admin Delete Agency Confirmation Modal */}
      {agencyToDelete && (
        <Dialog
          open={Boolean(agencyToDelete)}
          onOpenChange={(open) => {
            if (!open) setAgencyToDelete(null);
          }}
        >
          <DialogContent className="rounded-3xl max-w-md p-6 bg-card border-border shadow-2xl space-y-4">
            <DialogHeader className="space-y-2 text-left">
              <div className="w-12 h-12 rounded-2xl bg-destructive/10 text-destructive flex items-center justify-center border border-destructive/20 mb-1">
                <Trash2 className="w-6 h-6" />
              </div>
              <DialogTitle className="text-lg font-bold font-display text-foreground">
                Delete Tour Operator Workspace?
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground leading-relaxed">
                Are you sure you want to permanently delete the Tour Operator workspace for{" "}
                <strong className="text-foreground font-bold">{agencyToDelete.display_name || "this Agency"}</strong>?
              </DialogDescription>
            </DialogHeader>

            <div className="p-3.5 rounded-xl bg-destructive/10 border border-destructive/20 text-xs space-y-1.5 text-destructive">
              <span className="font-bold block">
                Warning: This action is irreversible.
              </span>
              <ul className="text-[11px] space-y-1 list-disc pl-4 leading-relaxed opacity-90">
                <li>All agency KYC records, documents & business profiles will be permanently erased.</li>
                <li>The user's account role will be cleanly reset back to <strong>USER</strong>.</li>
                <li>The user's personal traveler account and personal trips will remain active.</li>
              </ul>
            </div>

            <DialogFooter className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-border/60">
              <Button
                type="button"
                variant="outline"
                onClick={() => setAgencyToDelete(null)}
                className="rounded-xl text-xs flex-1 h-10 font-bold"
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={handleDeleteAgency}
                disabled={deletingAgency}
                className="rounded-xl text-xs font-bold flex-1 h-10 bg-destructive hover:bg-destructive/90 text-destructive-foreground gap-1.5 shadow-md"
              >
                {deletingAgency && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Permanently Delete Agency</span>
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* Admin Reject Bank Account Modal */}
      {bankRejectModal.isOpen && (
        <Dialog
          open={bankRejectModal.isOpen}
          onOpenChange={(open) => {
            if (!open) {
              setBankRejectModal({ isOpen: false, agencyId: null, accountId: null, bankName: "" });
              setBankRejectReason("");
            }
          }}
        >
          <DialogContent className="rounded-3xl max-w-md p-6 bg-card border-border shadow-2xl space-y-4">
            <DialogHeader className="space-y-2 text-left">
              <div className="w-12 h-12 rounded-2xl bg-destructive/10 text-destructive flex items-center justify-center border border-destructive/20 mb-1">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <DialogTitle className="text-lg font-bold font-display text-foreground">
                Reject Bank Account?
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground leading-relaxed">
                You are rejecting <strong>{bankRejectModal.bankName}</strong>. Payouts will not be disbursed to this bank account until updated and verified.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-2">
              <label className="text-xs font-bold text-foreground block">
                Rejection Reason (required):
              </label>
              <Textarea
                placeholder="e.g. Account holder name does not match legal business PAN name..."
                value={bankRejectReason}
                onChange={(e) => setBankRejectReason(e.target.value)}
                rows={3}
                className="text-xs rounded-xl border-border bg-background resize-none"
              />
            </div>

            <DialogFooter className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-border/60">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setBankRejectModal({ isOpen: false, agencyId: null, accountId: null, bankName: "" });
                  setBankRejectReason("");
                }}
                className="rounded-xl text-xs flex-1 h-10 font-bold"
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={() => {
                  if (!bankRejectReason.trim()) {
                    toast.error("Please provide a reason for rejecting this bank account.");
                    return;
                  }
                  handleReviewBank(
                    bankRejectModal.agencyId,
                    "reject",
                    bankRejectModal.accountId,
                    bankRejectReason
                  );
                }}
                disabled={reviewingBankId === bankRejectModal.accountId}
                className="rounded-xl text-xs font-bold flex-1 h-10 bg-destructive hover:bg-destructive/90 text-destructive-foreground gap-1.5 shadow-md"
              >
                {reviewingBankId === bankRejectModal.accountId && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Confirm Rejection</span>
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* Media & Document Fullscreen Lightbox Modal */}
      {activeMediaModal && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-6"
          onClick={() => setActiveMediaModal(null)}
        >
          <div
            className="relative w-[96vw] max-w-6xl h-[94vh] max-h-[94vh] bg-card rounded-3xl overflow-hidden shadow-2xl border border-border flex flex-col animate-in fade-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="px-6 py-4 border-b border-border flex items-center justify-between bg-muted/40 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <FileText className="w-5 h-5 text-primary shrink-0" />
                <span className="text-sm sm:text-base font-bold text-foreground truncate">{activeMediaModal.title}</span>
                <Badge variant="outline" className="text-[10px] px-2 py-0.5 ml-1 shrink-0">
                  {activeMediaModal.isPdf ? "PDF Document" : "Image File"}
                </Badge>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {activeMediaModal.url && (
                  <a
                    href={activeMediaModal.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-background border border-border hover:bg-muted text-xs font-semibold text-foreground transition-colors cursor-pointer"
                    title="Open document in a new tab"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Open in New Tab</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setActiveMediaModal(null)}
                  className="p-2 rounded-xl hover:bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Document Content Viewer */}
            <div className="flex-1 p-3 sm:p-4 flex items-center justify-center bg-black/90 overflow-hidden min-h-[480px] relative">
              {modalMediaError ? (
                <div className="text-center p-6 max-w-md space-y-3">
                  <AlertCircle className="w-10 h-10 text-rose-500 mx-auto" />
                  <p className="text-sm font-bold text-white">Unable to display document preview</p>
                  <p className="text-xs text-muted-foreground">
                    The document format may require opening externally or the link may need direct viewing.
                  </p>
                  {activeMediaModal.url && (
                    <a
                      href={activeMediaModal.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-bold shadow hover:bg-primary/90 transition-all"
                    >
                      <ExternalLink className="w-4 h-4" />
                      Open / Download Document Directly
                    </a>
                  )}
                </div>
              ) : activeMediaModal.url ? (
                activeMediaModal.isPdf ? (
                  <iframe
                    src={`${activeMediaModal.url}#toolbar=1`}
                    title={activeMediaModal.title}
                    onError={() => setModalMediaError(true)}
                    className="w-full h-full rounded-2xl bg-white border-0 shadow-inner"
                  />
                ) : (
                  <img
                    src={activeMediaModal.url}
                    alt={activeMediaModal.title}
                    onError={() => setModalMediaError(true)}
                    className="max-w-full max-h-full object-contain rounded-2xl shadow-xl"
                  />
                )
              ) : (
                <div className="text-center p-6 text-muted-foreground text-xs">
                  No document attached.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
