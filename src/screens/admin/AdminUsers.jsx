import React, { useState, useEffect, useRef } from "react";
import { getAdminUsers, deleteAdminUser, formatApiError } from "@/lib/api";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { toast } from "sonner";
import AdminUserProfileDialog from "@/components/admin/AdminUserProfileDialog";
import { LOGIN_METHOD_LABELS, describeLoginClient } from "@/components/admin/loginLabels";
import {
  Users,
  Search,
  RefreshCw,
  Copy,
  Check,
  Eye,
  Phone,
  Calendar,
  Laptop,
  Smartphone,
  Tablet,
  Globe,
  Trash2,
  Undo2,
  Ban,
  Loader2,
  ChevronLeft,
  ChevronRight,
  BadgeCheck,
  UserCheck,
  UserX,
  Mail,
  FilterX,
  LogIn,
} from "lucide-react";

const PAGE_SIZE = 20;

const STATUS_OPTIONS = [
  { id: "all", label: "All Users" },
  { id: "active", label: "Active" },
  { id: "pending_deletion", label: "Pending Deletion" },
  { id: "deleted", label: "Deleted" },
];

const SIGNUP_OPTIONS = [
  { id: "all", label: "Any sign-up" },
  { id: "phone", label: "Mobile number" },
  { id: "email", label: "Email" },
  { id: "google", label: "Google" },
  { id: "guest", label: "Guest booking" },
];

const MOBILE_OPTIONS = [
  { id: "all", label: "Any mobile" },
  { id: "with", label: "Has mobile" },
  { id: "verified", label: "Mobile verified" },
  { id: "unverified", label: "Mobile not verified" },
  { id: "none", label: "No mobile" },
];

const DEVICE_OPTIONS = [
  { id: "all", label: "Any device" },
  { id: "desktop", label: "Desktop" },
  { id: "mobile", label: "Mobile" },
  { id: "tablet", label: "Tablet" },
];

const LOGIN_OPTIONS = [
  { id: "all", label: "Any login" },
  { id: "google", label: "Google" },
  { id: "password", label: "Password" },
  { id: "email_otp", label: "Email code" },
  { id: "phone_otp", label: "Mobile OTP" },
  { id: "password_reset", label: "Password reset" },
];

const OS_OPTIONS = [
  { id: "all", label: "Any OS" },
  { id: "android", label: "Android" },
  { id: "ios", label: "iOS" },
  { id: "windows", label: "Windows" },
  { id: "macos", label: "macOS" },
];

const VIA_OPTIONS = [
  { id: "all", label: "App or web" },
  { id: "app", label: "Mobile app" },
  { id: "web", label: "Website" },
];

const SIGNUP_LABELS = { phone: "Mobile", email: "Email", google: "Google", guest: "Guest" };

function useIsDesktop(query = "(min-width: 1024px)") {
  const [matches, setMatches] = useState(() => (typeof window === "undefined" ? true : window.matchMedia(query).matches));
  useEffect(() => {
    const mql = window.matchMedia(query);
    const onChange = () => setMatches(mql.matches);
    onChange();
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, [query]);
  return matches;
}

function pageList(page, pages) {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
  const set = new Set([1, pages, page - 1, page, page + 1]);
  const sorted = [...set].filter((p) => p >= 1 && p <= pages).sort((a, b) => a - b);
  const out = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) out.push(`gap-${p}`);
    out.push(p);
  });
  return out;
}

function describeUser(u) {
  const latestSession = u.analytics_sessions?.[0];
  const accStatus = (u.account_status || "ACTIVE").toUpperCase();
  const isMobileAppUser =
    latestSession?.device_type === "mobile" ||
    (!latestSession && (Boolean(u.phone) || u.auth_provider === "phone"));
  return {
    accStatus,
    isDeleted: accStatus === "DELETED",
    isPendingDeletion: accStatus === "PENDING_DELETION",
    phoneDisplay: u.phone || u.mobile || null,
    phoneVerified: Boolean(u.phone && u.phone_verified_at),
    initials: u.name?.slice(0, 2).toUpperCase() || "US",
    signup: SIGNUP_LABELS[u.auth_provider] || u.auth_provider || "Email",
    source: u.user_attribution?.first_source || latestSession?.source || (isMobileAppUser ? "mobile app" : "direct"),
    device: u.device?.device_type || (u.device?.kind === "app" ? "mobile" : null) || latestSession?.device_type || (isMobileAppUser ? "mobile" : "desktop"),
    deviceModel: [u.device?.brand, u.device?.model].filter(Boolean).join(" ") || null,
    deviceDetail: u.device
      ? [u.device.os, u.device.kind === "app" ? u.device.browser || "App" : u.device.browser].filter(Boolean).join(" • ")
      : [latestSession?.os, latestSession?.browser].filter(Boolean).join(" • ") || (isMobileAppUser ? "App" : ""),
    lastLogin: u.login_events?.[0] || null,
  };
}

function StatCard({ icon: Icon, label, value, hint, active, onClick, tone, className = "" }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`${className} text-left rounded-2xl border p-3.5 sm:p-4 bg-card transition-all shadow-sm ${active ? "border-primary ring-2 ring-primary/30" : "border-border hover:border-primary/40"}`}
    >
      <div className="flex items-center gap-1.5 text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
        <Icon className={`w-3.5 h-3.5 ${tone}`} /> {label}
      </div>
      <div className="mt-1 text-xl sm:text-2xl font-black font-display text-foreground tabular-nums">{value ?? "—"}</div>
      {hint && <div className="text-[10px] text-muted-foreground mt-0.5 truncate">{hint}</div>}
    </button>
  );
}

function FilterSelect({ label, value, onChange, options }) {
  return (
    <label className="flex flex-col gap-1 min-w-0">
      <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{label}</span>
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`h-10 rounded-xl border bg-background px-3 text-xs font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 ${value !== "all" ? "border-primary/60" : "border-border"}`}
      >
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export default function AdminUsers() {
  const isDesktop = useIsDesktop();
  const [users, setUsers] = useState([]);
  const [summary, setSummary] = useState(null);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [signupFilter, setSignupFilter] = useState("all");
  const [mobileFilter, setMobileFilter] = useState("all");
  const [deviceFilter, setDeviceFilter] = useState("all");
  const [loginFilter, setLoginFilter] = useState("all");
  const [viaFilter, setViaFilter] = useState("all");
  const [osFilter, setOsFilter] = useState("all");
  const [brandFilter, setBrandFilter] = useState("all");
  const [selectedUser, setSelectedUser] = useState(null);
  const [blockedUserIds, setBlockedUserIds] = useState(new Set());
  const [copiedEmailId, setCopiedEmailId] = useState(null);
  const [userToDelete, setUserToDelete] = useState(null);
  const [deletingUser, setDeletingUser] = useState(false);
  const requestId = useRef(0);

  useEffect(() => {
    const next = search.trim();
    if (next === debouncedSearch) return undefined;
    const t = setTimeout(() => {
      setDebouncedSearch(next);
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [search, debouncedSearch]);

  const fetchUsers = async () => {
    const id = ++requestId.current;
    setLoading(true);
    try {
      const params = { page, limit: PAGE_SIZE };
      if (debouncedSearch) params.search = debouncedSearch;
      if (statusFilter !== "all") params.status = statusFilter;
      if (signupFilter !== "all") params.signup = signupFilter;
      if (mobileFilter !== "all") params.mobile = mobileFilter;
      if (deviceFilter !== "all") params.device = deviceFilter;
      if (loginFilter !== "all") params.login = loginFilter;
      if (viaFilter !== "all") params.via = viaFilter;
      if (osFilter !== "all") params.os = osFilter;
      if (brandFilter !== "all") params.brand = brandFilter;
      const res = await getAdminUsers(params);
      if (id !== requestId.current) return;
      setUsers(res.users || []);
      setTotal(res.total || 0);
      setPages(Math.max(1, res.pages || 1));
      if (res.summary) setSummary(res.summary);
    } catch (err) {
      if (id === requestId.current) toast.error(formatApiError(err) || "Failed to load users list");
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [page, debouncedSearch, statusFilter, signupFilter, mobileFilter, deviceFilter, loginFilter, viaFilter, osFilter, brandFilter]);

  const brandOptions = [
    { id: "all", label: "Any company" },
    ...(summary?.brands || []).map((b) => ({ id: b.brand, label: `${b.brand} (${b.users})` })),
  ];
  if (brandFilter !== "all" && !brandOptions.some((o) => o.id === brandFilter)) {
    brandOptions.push({ id: brandFilter, label: brandFilter });
  }

  const withReset = (setter) => (value) => {
    setter(value);
    setPage(1);
  };

  const filtersActive =
    Boolean(search.trim()) ||
    statusFilter !== "all" ||
    signupFilter !== "all" ||
    mobileFilter !== "all" ||
    deviceFilter !== "all" ||
    loginFilter !== "all" ||
    viaFilter !== "all" ||
    osFilter !== "all" ||
    brandFilter !== "all";

  const clearFilters = () => {
    setSearch("");
    setDebouncedSearch("");
    setStatusFilter("all");
    setSignupFilter("all");
    setMobileFilter("all");
    setDeviceFilter("all");
    setLoginFilter("all");
    setViaFilter("all");
    setOsFilter("all");
    setBrandFilter("all");
    setPage(1);
  };

  const handleCopyEmail = (email, userId, e) => {
    e?.stopPropagation?.();
    if (!email) return;
    navigator.clipboard.writeText(email);
    setCopiedEmailId(userId);
    toast.success("Email copied to clipboard!");
    setTimeout(() => setCopiedEmailId(null), 2000);
  };

  const toggleBlockUser = (userObj) => {
    const isBlocked = blockedUserIds.has(userObj.user_id);
    const newSet = new Set(blockedUserIds);
    if (isBlocked) {
      newSet.delete(userObj.user_id);
      toast.success(`User ${userObj.name} unblocked successfully`);
    } else {
      newSet.add(userObj.user_id);
      toast.warning(`User ${userObj.name} blocked`);
    }
    setBlockedUserIds(newSet);
  };

  const handleDeleteUser = async () => {
    if (!userToDelete) return;
    try {
      setDeletingUser(true);
      await deleteAdminUser(userToDelete.user_id);
      toast.success(`User "${userToDelete.name || userToDelete.email}" deleted successfully`);
      setUserToDelete(null);
      if (users.length === 1 && page > 1) setPage(page - 1);
      else fetchUsers();
    } catch (err) {
      toast.error(formatApiError(err) || "Failed to delete user");
    } finally {
      setDeletingUser(false);
    }
  };

  const getDeviceIcon = (deviceType) => {
    const d = (deviceType || "desktop").toLowerCase();
    if (d === "mobile") return <Smartphone className="w-3.5 h-3.5 text-blue-500" />;
    if (d === "tablet") return <Tablet className="w-3.5 h-3.5 text-purple-500" />;
    return <Laptop className="w-3.5 h-3.5 text-slate-500" />;
  };

  const renderStatusBadge = (u, isBlocked) => {
    const accStatus = (u.account_status || "ACTIVE").toUpperCase();
    if (accStatus === "DELETED") {
      return (
        <Badge className="text-[10px] font-extrabold px-2 py-0.5 bg-slate-500/15 text-slate-400 border-slate-500/30">
          ⚫ DELETED
        </Badge>
      );
    }
    if (accStatus === "PENDING_DELETION") {
      return (
        <div className="space-y-0.5">
          <Badge className="text-[10px] font-extrabold px-2 py-0.5 bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30">
            🟠 PENDING DELETION
          </Badge>
          {u.deletion_scheduled_at && (
            <div className="text-[9px] text-muted-foreground font-mono">
              Sched: {new Date(u.deletion_scheduled_at).toLocaleDateString()}
            </div>
          )}
        </div>
      );
    }
    if (isBlocked) {
      return (
        <Badge className="text-[10px] font-extrabold px-2 py-0.5 bg-destructive/15 text-destructive border-destructive/30">
          🔴 BLOCKED
        </Badge>
      );
    }
    return (
      <Badge className="text-[10px] font-extrabold px-2 py-0.5 bg-emerald-500/15 text-emerald-600 border-emerald-500/30">
        🟢 ACTIVE
      </Badge>
    );
  };

  const renderPhone = (d) =>
    d.phoneDisplay ? (
      <a
        href={`tel:${d.phoneDisplay}`}
        className="font-mono font-bold text-foreground hover:text-primary transition-colors inline-flex items-center gap-1.5"
        title={d.phoneVerified ? "Verified mobile number" : "Mobile number not verified"}
      >
        <Phone className="w-3 h-3 text-primary shrink-0" />
        {d.phoneDisplay}
        {d.phoneVerified && <BadgeCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" aria-label="verified" />}
      </a>
    ) : (
      <span className="text-muted-foreground italic">No mobile</span>
    );

  const renderLastLogin = (d) => {
    const ev = d.lastLogin;
    if (!ev) return <span className="text-[11px] text-muted-foreground italic">Not tracked yet</span>;
    const isApp = ev.client === "app";
    return (
      <div className="flex flex-col gap-0.5" data-testid="last-login">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="font-semibold text-foreground">{LOGIN_METHOD_LABELS[ev.method] || ev.method}</span>
          <Badge
            variant="outline"
            className={`h-4 px-1.5 text-[9px] font-bold rounded-md whitespace-nowrap ${isApp ? "border-violet-400/50 text-violet-600 dark:text-violet-300" : "border-sky-400/50 text-sky-600 dark:text-sky-300"}`}
          >
            {describeLoginClient(ev)}
          </Badge>
        </div>
        <span className="text-[10px] text-muted-foreground">{new Date(ev.created_at).toLocaleString()}</span>
      </div>
    );
  };

  const renderActions = (u, d, isBlocked) => {
    if (d.isDeleted) {
      return <span className="text-[11px] text-muted-foreground font-semibold italic">Account Deactivated</span>;
    }
    if (d.isPendingDeletion) {
      return (
        <>
          <Button
            size="icon"
            variant="outline"
            onClick={() => setSelectedUser({ ...u, phoneDisplay: d.phoneDisplay })}
            title="Deletion Details"
            className="rounded-xl w-8 h-8 text-amber-600 border-amber-500/40 hover:bg-amber-500/15 hover:text-amber-700 dark:hover:text-amber-300 transition-colors"
          >
            <Eye className="w-3.5 h-3.5" />
          </Button>
          <Button
            size="icon"
            variant="outline"
            onClick={() => setUserToDelete(u)}
            title="Delete user"
            className="rounded-xl w-8 h-8 text-destructive border-destructive/40 hover:bg-destructive hover:text-white transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </Button>
        </>
      );
    }
    return (
      <>
        <Button
          size="icon"
          variant="outline"
          onClick={() => setSelectedUser({ ...u, phoneDisplay: d.phoneDisplay })}
          title="View Profile"
          className="rounded-xl w-8 h-8 border-border text-foreground hover:text-primary hover:bg-primary/10 hover:border-primary/40 transition-colors"
        >
          <Eye className="w-3.5 h-3.5" />
        </Button>
        <Button
          size="icon"
          variant="outline"
          onClick={() => toggleBlockUser(u)}
          title={isBlocked ? "Unblock User" : "Block User"}
          className={`rounded-xl w-8 h-8 transition-colors ${
            isBlocked
              ? "text-emerald-600 border-emerald-500/40 hover:bg-emerald-500/15 hover:text-emerald-700 dark:hover:text-emerald-300"
              : "text-destructive border-destructive/40 hover:bg-destructive/15 hover:text-destructive"
          }`}
        >
          {isBlocked ? <Undo2 className="w-3.5 h-3.5" /> : <Ban className="w-3.5 h-3.5" />}
        </Button>
        <Button
          size="icon"
          variant="outline"
          onClick={() => setUserToDelete(u)}
          title="Permanently delete this user account"
          className="rounded-xl w-8 h-8 text-destructive border-destructive/40 hover:bg-destructive hover:text-white transition-colors"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </Button>
      </>
    );
  };

  const renderIdentity = (u, d) => (
    <div className="flex items-center gap-3 min-w-0">
      <Avatar className="w-10 h-10 rounded-full border border-border shrink-0">
        <AvatarImage src={u.picture} />
        <AvatarFallback className="text-[11px] font-extrabold bg-primary/10 text-primary">{d.initials}</AvatarFallback>
      </Avatar>
      <div className="min-w-0">
        <div className="font-bold text-foreground flex items-center gap-1.5 flex-wrap">
          <span className="truncate">{u.name}</span>
          {String(u.role || "").toLowerCase() === "admin" && (
            <Badge className="text-[9px] py-0 px-1.5 font-extrabold uppercase bg-purple-500/15 text-purple-600 border-purple-500/30">Admin</Badge>
          )}
          {d.isDeleted && (
            <Badge variant="outline" className="text-[9px] py-0 px-1 font-mono text-muted-foreground">
              Anonymized
            </Badge>
          )}
        </div>
        <div className="flex items-center gap-1 min-w-0">
          <span className="text-[11px] text-muted-foreground font-mono truncate" title={u.email || ""}>
            {u.email || "No email"}
          </span>
          {u.email && (
            <button
              type="button"
              onClick={(e) => handleCopyEmail(u.email, u.user_id, e)}
              className="p-0.5 rounded text-muted-foreground/70 hover:text-primary shrink-0"
              title="Copy email address"
            >
              {copiedEmailId === u.user_id ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
            </button>
          )}
        </div>
      </div>
    </div>
  );

  const from = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const to = Math.min(page * PAGE_SIZE, total);

  return (
    <div className="space-y-5 max-w-7xl mx-auto font-sans">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-border/60 pb-4 gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold font-display tracking-tight text-foreground flex items-center gap-2">
            <Users className="w-6 h-6 text-primary" /> Users
          </h1>
          <p className="text-xs md:text-sm text-muted-foreground mt-1">
            Registered users, sign-up and login method (Google, app or web), mobile verification and device activity.
          </p>
        </div>
        <Button
          size="sm"
          variant="outline"
          onClick={() => fetchUsers()}
          disabled={loading}
          className="rounded-xl text-xs font-bold gap-2 self-start sm:self-auto h-9 px-4"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin text-primary" : "text-muted-foreground"}`} />
          <span>{loading ? "Reloading..." : "Reload Users"}</span>
        </Button>
      </div>

      {/* Totals (whole platform, independent of filters) */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-2.5 sm:gap-3">
        <StatCard
          icon={Users}
          tone="text-primary"
          label="Total users"
          value={summary?.all}
          hint="All registered accounts"
          active={!filtersActive}
          onClick={clearFilters}
        />
        <StatCard
          icon={UserCheck}
          tone="text-emerald-500"
          label="Active"
          value={summary?.active}
          active={statusFilter === "active"}
          onClick={() => withReset(setStatusFilter)(statusFilter === "active" ? "all" : "active")}
        />
        <StatCard
          icon={Smartphone}
          tone="text-blue-500"
          label="With mobile"
          value={summary?.with_mobile}
          hint={summary ? `${summary.verified_mobile} verified` : undefined}
          active={mobileFilter === "with"}
          onClick={() => withReset(setMobileFilter)(mobileFilter === "with" ? "all" : "with")}
        />
        <StatCard
          icon={UserX}
          tone="text-amber-500"
          label="Pending deletion"
          value={summary?.pending_deletion}
          hint={summary ? `${summary.deleted} deleted` : undefined}
          active={statusFilter === "pending_deletion"}
          onClick={() => withReset(setStatusFilter)(statusFilter === "pending_deletion" ? "all" : "pending_deletion")}
        />
        <StatCard
          icon={LogIn}
          tone="text-rose-500"
          label="Google sign-in"
          value={summary?.google_linked}
          hint={summary && summary.google_app != null ? `${summary.google_app} via app · ${summary.google_web} via web` : undefined}
          active={loginFilter === "google"}
          onClick={() => withReset(setLoginFilter)(loginFilter === "google" ? "all" : "google")}
        />
        <StatCard
          icon={Smartphone}
          tone="text-emerald-500"
          label="Android users"
          value={summary?.android_users}
          hint={summary && summary.ios_users != null ? `${summary.ios_users} on iOS` : undefined}
          active={osFilter === "android"}
          onClick={() => withReset(setOsFilter)(osFilter === "android" ? "all" : "android")}
        />
      </div>

      {/* Search & Filters */}
      <Card className="p-3.5 sm:p-4 rounded-2xl border border-border bg-card space-y-3 shadow-sm">
        <div className="flex flex-col md:flex-row gap-3 md:items-center justify-between">
          <div className="relative w-full md:w-96">
            <Search className="w-4 h-4 absolute left-3 top-3 text-muted-foreground" />
            <Input
              placeholder="Search by name, email, or phone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-10 text-xs rounded-xl"
            />
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto -mx-1 px-1 pb-0.5 md:pb-0">
            {STATUS_OPTIONS.map((st) => (
              <Button
                key={st.id}
                size="sm"
                variant={statusFilter === st.id ? "default" : "outline"}
                onClick={() => withReset(setStatusFilter)(st.id)}
                className={`rounded-xl text-xs font-bold shrink-0 ${statusFilter === st.id ? "shadow-sm" : "text-foreground hover:text-primary hover:bg-primary/10"}`}
              >
                {st.label}
              </Button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-2.5 border-t border-border/50 pt-3">
          <FilterSelect label="Sign-up method" value={signupFilter} onChange={withReset(setSignupFilter)} options={SIGNUP_OPTIONS} />
          <FilterSelect label="Mobile number" value={mobileFilter} onChange={withReset(setMobileFilter)} options={MOBILE_OPTIONS} />
          <FilterSelect label="Device" value={deviceFilter} onChange={withReset(setDeviceFilter)} options={DEVICE_OPTIONS} />
          <FilterSelect label="Operating system" value={osFilter} onChange={withReset(setOsFilter)} options={OS_OPTIONS} />
          <FilterSelect label="Phone company" value={brandFilter} onChange={withReset(setBrandFilter)} options={brandOptions} />
          <FilterSelect label="Login method" value={loginFilter} onChange={withReset(setLoginFilter)} options={LOGIN_OPTIONS} />
          <FilterSelect label="Logged in from" value={viaFilter} onChange={withReset(setViaFilter)} options={VIA_OPTIONS} />
        </div>

        <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
          <span>
            {loading ? (
              "Loading…"
            ) : (
              <>
                <span className="font-bold text-foreground">{total}</span> {filtersActive ? "matching" : ""} user{total === 1 ? "" : "s"}
              </>
            )}
          </span>
          {filtersActive && (
            <button type="button" onClick={clearFilters} className="inline-flex items-center gap-1 font-bold text-primary hover:underline">
              <FilterX className="w-3.5 h-3.5" /> Clear filters
            </button>
          )}
        </div>
      </Card>

      {/* Directory */}
      {loading && users.length === 0 ? (
        <Card className="p-10 rounded-2xl text-center text-xs text-muted-foreground space-y-2">
          <Loader2 className="w-6 h-6 animate-spin mx-auto text-primary" />
          <p>Loading users directory...</p>
        </Card>
      ) : users.length === 0 ? (
        <Card className="p-10 rounded-2xl text-center text-xs text-muted-foreground border-dashed">
          No users found matching search or filter criteria.
        </Card>
      ) : isDesktop ? (
        <Card className={`rounded-2xl border border-border bg-card overflow-hidden shadow-sm transition-opacity ${loading ? "opacity-60" : ""}`}>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-muted/40 border-b border-border text-muted-foreground font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="p-3.5 pl-4">User</th>
                  <th className="p-3.5">Mobile</th>
                  <th className="p-3.5">Sign-up</th>
                  <th className="p-3.5">Last login</th>
                  <th className="p-3.5">Device</th>
                  <th className="p-3.5">Joined</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 pr-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {users.map((u) => {
                  const d = describeUser(u);
                  const isBlocked = blockedUserIds.has(u.user_id);
                  return (
                    <tr key={u.user_id} className={`transition-colors ${d.isDeleted ? "bg-muted/10 opacity-75" : "hover:bg-muted/30"}`}>
                      <td className="p-3.5 pl-4 max-w-[280px]">{renderIdentity(u, d)}</td>
                      <td className="p-3.5 whitespace-nowrap">{renderPhone(d)}</td>
                      <td className="p-3.5">
                        <div className="font-semibold text-foreground">{d.signup}</div>
                        <div className="text-[10px] text-muted-foreground capitalize">via {d.source}</div>
                      </td>
                      <td className="p-3.5">{renderLastLogin(d)}</td>
                      <td className="p-3.5">
                        <div className="flex items-center gap-1.5">
                          {getDeviceIcon(d.device)}
                          <span className={`font-semibold text-foreground ${d.deviceModel ? "" : "capitalize"}`} data-testid="device-name">
                            {d.deviceModel || d.device}
                          </span>
                        </div>
                        {d.deviceDetail && <div className="text-[10px] text-muted-foreground font-mono">{d.deviceDetail}</div>}
                      </td>
                      <td className="p-3.5 text-muted-foreground whitespace-nowrap">{new Date(u.created_at || Date.now()).toLocaleDateString()}</td>
                      <td className="p-3.5">{renderStatusBadge(u, isBlocked)}</td>
                      <td className="p-3.5 pr-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">{renderActions(u, d, isBlocked)}</div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      ) : (
        <div className={`space-y-2.5 transition-opacity ${loading ? "opacity-60" : ""}`}>
          {users.map((u) => {
            const d = describeUser(u);
            const isBlocked = blockedUserIds.has(u.user_id);
            return (
              <Card
                key={u.user_id}
                data-testid="user-card"
                className={`p-3.5 rounded-2xl border border-border bg-card shadow-sm space-y-3 ${d.isDeleted ? "opacity-75" : ""}`}
              >
                <div className="flex items-start justify-between gap-2">
                  {renderIdentity(u, d)}
                  <div className="shrink-0">{renderStatusBadge(u, isBlocked)}</div>
                </div>
                <div className="grid grid-cols-2 gap-x-3 gap-y-2 text-[11px]">
                  <div className="col-span-2">{renderPhone(d)}</div>
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <Mail className="w-3 h-3" /> <span className="font-semibold text-foreground">{d.signup}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    {getDeviceIcon(d.device)}{" "}
                    <span className={`font-semibold text-foreground truncate ${d.deviceModel ? "" : "capitalize"}`} data-testid="device-name">
                      {d.deviceModel || d.device}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <Calendar className="w-3 h-3" /> {new Date(u.created_at || Date.now()).toLocaleDateString()}
                  </div>
                  <div className="flex items-center gap-1.5 text-muted-foreground capitalize truncate">
                    <Globe className="w-3 h-3" /> {d.source}
                  </div>
                  {d.deviceDetail && (
                    <div className="col-span-2 text-[10px] font-mono text-muted-foreground truncate" data-testid="device-detail">
                      {d.deviceDetail}
                    </div>
                  )}
                  <div className="col-span-2">{renderLastLogin(d)}</div>
                </div>
                <div className="flex items-center justify-end gap-1.5 border-t border-border/50 pt-2.5">{renderActions(u, d, isBlocked)}</div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {total > 0 && (
        <nav aria-label="Users pagination" className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <span className="text-muted-foreground">
            Showing <span className="font-bold text-foreground">{from}–{to}</span> of <span className="font-bold text-foreground">{total}</span> users
          </span>
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="h-8 rounded-xl text-xs font-bold gap-1 px-2.5"
              aria-label="Previous page"
            >
              <ChevronLeft className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Prev</span>
            </Button>
            {pageList(page, pages).map((p) =>
              typeof p === "string" ? (
                <span key={p} className="px-1 text-muted-foreground">…</span>
              ) : (
                <Button
                  key={p}
                  size="sm"
                  variant={p === page ? "default" : "outline"}
                  onClick={() => setPage(p)}
                  disabled={loading && p !== page}
                  aria-current={p === page ? "page" : undefined}
                  className="h-8 min-w-8 rounded-xl text-xs font-bold px-2"
                >
                  {p}
                </Button>
              ),
            )}
            <Button
              variant="outline"
              size="sm"
              disabled={page >= pages || loading}
              onClick={() => setPage((p) => Math.min(pages, p + 1))}
              className="h-8 rounded-xl text-xs font-bold gap-1 px-2.5"
              aria-label="Next page"
            >
              <span className="hidden sm:inline">Next</span> <ChevronRight className="w-3.5 h-3.5" />
            </Button>
          </div>
        </nav>
      )}

      {selectedUser && (
        <AdminUserProfileDialog
          user={selectedUser}
          isBlocked={blockedUserIds.has(selectedUser.user_id)}
          onClose={() => setSelectedUser(null)}
        />
      )}

      {/* Delete User Confirmation Modal */}
      {userToDelete && (
        <Dialog open={Boolean(userToDelete)} onOpenChange={(open) => !open && setUserToDelete(null)}>
          <DialogContent className="rounded-2xl p-6 max-w-md space-y-4 bg-card border-border">
            <DialogHeader className="space-y-2 text-left">
              <div className="w-12 h-12 rounded-2xl bg-destructive/10 text-destructive flex items-center justify-center border border-destructive/20 mb-1">
                <Trash2 className="w-6 h-6" />
              </div>
              <DialogTitle className="text-lg font-bold font-display text-foreground">
                Permanently Delete User Account?
              </DialogTitle>
              <div className="space-y-1 text-xs text-muted-foreground">
                <div>
                  <strong className="text-foreground font-bold">{userToDelete.name || "Unnamed User"}</strong>
                  <span className="font-mono ml-1.5">{userToDelete.email || ""}</span>
                </div>
                {(userToDelete.phone || userToDelete.mobile) && (
                  <div className="font-mono text-foreground/80 flex items-center gap-1.5">
                    <Phone className="w-3 h-3 text-primary" /> {userToDelete.phone || userToDelete.mobile}
                  </div>
                )}
              </div>
            </DialogHeader>

            <div className="p-3.5 rounded-xl bg-destructive/10 border border-destructive/20 text-xs space-y-1.5 text-destructive">
              <span className="font-bold block">Warning: This action is irreversible.</span>
              <ul className="text-[11px] space-y-1 list-disc pl-4 leading-relaxed opacity-90">
                <li>Sessions, tokens, location, analytics, and member associations are removed.</li>
                <li>Host/agency profiles tied to this account are deleted.</li>
                <li>The user record itself is permanently erased.</li>
              </ul>
            </div>

            <DialogFooter className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-border/60">
              <Button
                type="button"
                variant="outline"
                onClick={() => setUserToDelete(null)}
                className="rounded-xl text-xs flex-1 h-10 font-bold"
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={handleDeleteUser}
                disabled={deletingUser}
                className="rounded-xl text-xs font-bold flex-1 h-10 bg-destructive hover:bg-destructive/90 text-destructive-foreground gap-1.5 shadow-md"
              >
                {deletingUser && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Permanently Delete User</span>
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
