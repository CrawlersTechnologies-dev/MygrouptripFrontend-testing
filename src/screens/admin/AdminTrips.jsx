import { formatAdminTripDate } from "@/lib/adminTripDisplay";
import React, { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { getAdminTrips, updateAdminTripStatus, deleteAdminTrip, formatApiError } from "@/lib/api";
import { PROFESSIONAL_TYPES, CREATOR_TYPES, TRIP_TYPES } from "@/constants";
import { isCommercialTrip } from "@/lib/tripClassification";

import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import {
  Compass,
  Search,
  MapPin,
  Calendar,
  Users,
  Car,
  Copy,
  Check,
  ExternalLink,
  Trash2,
  Edit,
  Clock,
  Sparkles,
  CheckCircle2,
  XCircle,
  Eye,
  Lock,
  Globe,
  Loader2,
  ChevronLeft,
  ChevronRight,
  ListOrdered,
  Image as ImageIcon,
  DollarSign,
  Building2,
  Package,
  Receipt,
} from "lucide-react";
import { getPublicTripUrl } from "@/lib/utils";

export default function AdminTrips({ defaultType = "all" }) {
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState(defaultType === "agency" ? "active" : "all");
  const [visibilityFilter, setVisibilityFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState(defaultType); // 'all' | 'agency' | 'community'

  useEffect(() => {
    setTypeFilter(defaultType || "all");
    setStatusFilter(defaultType === "agency" ? "active" : "all");
    setPage(1);
  }, [defaultType]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [counts, setCounts] = useState({
    total: 0,
    planning: 0,
    active: 0,
    completed: 0,
    cancelled: 0,
  });

  // Action Dialogs
  const [editStatusTrip, setEditStatusTrip] = useState(null);
  const [newStatus, setNewStatus] = useState("");
  const [newVisibility, setNewVisibility] = useState("");
  const [savingStatus, setSavingStatus] = useState(false);

  const [tripToDelete, setTripToDelete] = useState(null);
  const [deletingTrip, setDeletingTrip] = useState(false);
  const [copiedCode, setCopiedCode] = useState(null);

  const fetchTrips = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getAdminTrips({
        search: search.trim() || undefined,
        status: statusFilter !== "all" ? statusFilter : undefined,
        visibility: visibilityFilter !== "all" ? visibilityFilter : undefined,
        type: typeFilter !== "all" ? typeFilter : undefined,
        page,
        limit: 12,
      });

      setTrips(data?.trips || []);
      setTotalPages(data?.total_pages || 1);
      setTotalCount(data?.total || 0);
      if (data?.counts) {
        setCounts(data.counts);
      }
    } catch (err) {
      toast.error("Failed to load platform trips");
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, visibilityFilter, typeFilter, page]);

  useEffect(() => {
    fetchTrips();
  }, [fetchTrips]);

  const handleCopyCode = async (code) => {
    if (typeof code !== "string" || !code.trim()) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      toast.success(`Invite code copied: ${code}`);
      setTimeout(() => setCopiedCode(null), 2500);
    } catch { toast.error("Could not copy the invite code. Please try again."); }
  };

  const handleUpdateStatus = async (e) => {
    e.preventDefault();
    if (!editStatusTrip) return;
    setSavingStatus(true);
    try {
      await updateAdminTripStatus(editStatusTrip.trip_id, {
        status: newStatus || undefined,
        visibility: newVisibility || undefined,
      });
      toast.success("Trip status updated successfully");
      setEditStatusTrip(null);
      fetchTrips();
    } catch (err) {
      toast.error(formatApiError(err) || "Failed to update trip status");
    } finally {
      setSavingStatus(false);
    }
  };

  const handleDeleteTrip = async () => {
    if (!tripToDelete) return;
    setDeletingTrip(true);
    try {
      await deleteAdminTrip(tripToDelete.trip_id);
      toast.success("Trip deleted successfully");
      setTripToDelete(null);
      fetchTrips();
    } catch (err) {
      toast.error(formatApiError(err) || "Failed to delete trip");
    } finally {
      setDeletingTrip(false);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case "active":
        return (
          <Badge className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 text-[10px] font-bold gap-1 uppercase">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> Active
          </Badge>
        );
      case "archived":
        return <Badge variant="secondary" className="text-[10px] font-bold gap-1 uppercase"><Package className="w-3 h-3" />Archived</Badge>;
      case "completed":
        return (
          <Badge className="bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-blue-500/30 text-[10px] font-bold gap-1 uppercase">
            <CheckCircle2 className="w-3 h-3" /> Completed
          </Badge>
        );
      case "cancelled":
        return (
          <Badge className="bg-destructive/15 text-destructive border border-destructive/30 text-[10px] font-bold gap-1 uppercase">
            <XCircle className="w-3 h-3" /> Cancelled
          </Badge>
        );
      case "planning":
      default:
        return (
          <Badge className="bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 text-[10px] font-bold gap-1 uppercase">
            <Clock className="w-3 h-3" /> Planning
          </Badge>
        );
    }
  };

  const pageMeta = {
    agency: {
      title: "Tour Packages Directory",
      Icon: Package,
      desc: "Browse, monitor, and moderate verified operator tour packages and departures across MyGroupTrip.",
      badgeLabel: "Tour Packages",
    },
    community: {
      title: "Community Trips Directory",
      Icon: Compass,
      desc: "Browse, monitor, and moderate traveler-created road trips, group itineraries, and convoys.",
      badgeLabel: "Community Trips",
    },
    all: {
      title: "Platform Trips Directory",
      Icon: Compass,
      desc: "Browse, monitor, and moderate all tour packages, road trips, and convoys across MyGroupTrip.",
      badgeLabel: "Total Listings",
    },
  }[typeFilter] || {
    title: "Platform Trips Directory",
    Icon: Compass,
    desc: "Browse, monitor, and moderate all tour packages, road trips, and convoys across MyGroupTrip.",
    badgeLabel: "Total Listings",
  };
  const PageIcon = pageMeta.Icon;

  return (
    <div className="space-y-6 max-w-7xl mx-auto font-sans">
      {/* Title & Description */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/60 pb-5">
        <div>
          {typeFilter === "agency" && (
            <div className="flex items-center gap-2 mb-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-extrabold text-primary bg-primary/10">
                <Package className="w-3.5 h-3.5" /> Packages Directory
              </span>
              <span className="text-muted-foreground text-xs">/</span>
              <Link
                to="/admin/tour-bookings"
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold text-muted-foreground hover:text-foreground bg-muted/50 hover:bg-muted transition-colors"
              >
                <Receipt className="w-3.5 h-3.5" /> Booking History
              </Link>
            </div>
          )}
          <h1 className="text-2xl md:text-3xl font-extrabold font-display tracking-tight flex items-center gap-2 text-foreground">
            <PageIcon className="w-7 h-7 text-primary" /> {pageMeta.title}
          </h1>
          <p className="text-xs md:text-sm text-muted-foreground mt-1">
            {pageMeta.desc}
          </p>
        </div>
        <Badge variant="outline" className="text-xs font-bold px-3 py-1.5 self-start sm:self-auto">
          {totalCount} {pageMeta.badgeLabel}
        </Badge>
      </div>

      {/* KPI Aggregate Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <Card
          onClick={() => { setStatusFilter("all"); setPage(1); }}
          className={`p-4 rounded-2xl border cursor-pointer transition-all ${statusFilter === "all" ? "bg-primary/5 border-primary shadow-xs" : "bg-card border-border hover:bg-muted/40"
            }`}
        >
          <div className="flex justify-between items-center text-xs text-muted-foreground font-semibold">
            <span>Total Trips</span>
            <Compass className="w-4 h-4 text-primary" />
          </div>
          <div className="text-2xl font-extrabold font-display text-foreground mt-1">{counts.total}</div>
          <div className="text-[10px] text-muted-foreground font-bold mt-0.5">Platform wide</div>
        </Card>

        <Card
          onClick={() => { setStatusFilter("planning"); setPage(1); }}
          className={`p-4 rounded-2xl border cursor-pointer transition-all ${statusFilter === "planning" ? "bg-amber-500/10 border-amber-500 shadow-xs" : "bg-card border-border hover:bg-muted/40"
            }`}
        >
          <div className="flex justify-between items-center text-xs text-amber-600 dark:text-amber-400 font-semibold">
            <span>Planning</span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-extrabold font-display text-foreground mt-1">{counts.planning}</div>
          <div className="text-[10px] text-muted-foreground font-bold mt-0.5">Drafting itinerary</div>
        </Card>

        <Card
          onClick={() => { setStatusFilter("active"); setPage(1); }}
          className={`p-4 rounded-2xl border cursor-pointer transition-all ${statusFilter === "active" ? "bg-emerald-500/10 border-emerald-500 shadow-xs" : "bg-card border-border hover:bg-muted/40"
            }`}
        >
          <div className="flex justify-between items-center text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
            <span>Active</span>
            <Sparkles className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-extrabold font-display text-foreground mt-1">{counts.active}</div>
          <div className="text-[10px] text-muted-foreground font-bold mt-0.5">On the road</div>
        </Card>

        <Card
          onClick={() => { setStatusFilter(typeFilter === "agency" ? "archived" : "completed"); setPage(1); }}
          className={`p-4 rounded-2xl border cursor-pointer transition-all ${statusFilter === "completed" ? "bg-blue-500/10 border-blue-500 shadow-xs" : "bg-card border-border hover:bg-muted/40"
            }`}
        >
          <div className="flex justify-between items-center text-xs text-blue-600 dark:text-blue-400 font-semibold">
            <span>{typeFilter === "agency" ? "Archived" : "Completed"}</span>
            <CheckCircle2 className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-extrabold font-display text-foreground mt-1">{typeFilter === "agency" ? counts.archived || 0 : counts.completed}</div>
          <div className="text-[10px] text-muted-foreground font-bold mt-0.5">{typeFilter === "agency" ? "Hidden from active listings" : "Past adventures"}</div>
        </Card>

        <Card
          onClick={() => { setStatusFilter("cancelled"); setPage(1); }}
          className={`p-4 rounded-2xl border cursor-pointer transition-all col-span-2 sm:col-span-1 ${statusFilter === "cancelled" ? "bg-destructive/10 border-destructive shadow-xs" : "bg-card border-border hover:bg-muted/40"
            }`}
        >
          <div className="flex justify-between items-center text-xs text-destructive font-semibold">
            <span>Cancelled</span>
            <XCircle className="w-4 h-4 text-destructive" />
          </div>
          <div className="text-2xl font-extrabold font-display text-foreground mt-1">{counts.cancelled}</div>
          <div className="text-[10px] text-muted-foreground font-bold mt-0.5">Terminated</div>
        </Card>
      </div>

      {/* Search & Filter Toolbar */}
      <Card className="p-4 rounded-2xl border border-border bg-card flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="relative w-full md:w-96">
          <Search className="w-4 h-4 absolute left-3 top-3 text-muted-foreground" />
          <Input
            placeholder="Search by trip name, route, leader, or code..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && fetchTrips()}
            className="pl-9 h-10 text-xs rounded-xl"
          />
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto flex-wrap">
          {/* Status Filter Buttons */}
          <div className="flex items-center gap-1.5 bg-muted/60 p-1 rounded-xl border border-border/60">
            {["all", "planning", "active", "completed", "cancelled", ...(typeFilter !== "community" ? ["archived"] : [])].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => { setStatusFilter(st); setPage(1); }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize transition-all ${statusFilter === st
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
                  }`}
              >
                {st}
              </button>
            ))}
          </div>

          {/* Visibility Dropdown */}
          <Select
            value={visibilityFilter}
            onValueChange={(val) => { setVisibilityFilter(val); setPage(1); }}
          >
            <SelectTrigger className="h-9 w-28 rounded-xl text-xs font-semibold">
              <SelectValue placeholder="Visibility" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Visibility</SelectItem>
              <SelectItem value="public">Public Only</SelectItem>
              <SelectItem value="private">Private Only</SelectItem>
            </SelectContent>
          </Select>

          {/* Trip Type Dropdown (Tour Packages vs Community) */}
          <Select
            value={typeFilter}
            onValueChange={(val) => { setTypeFilter(val); setPage(1); }}
          >
            <SelectTrigger className="h-9 w-40 rounded-xl text-xs font-semibold bg-muted/30">
              <SelectValue placeholder="Trip Type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Listings</SelectItem>
              <SelectItem value="agency">🏢 Tour Packages</SelectItem>
              <SelectItem value="community">👥 Community Trips</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </Card>

      {/* Trips Grid / Listing */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Card key={i} className="h-64 rounded-2xl border border-border bg-muted/30 animate-pulse" />
          ))}
        </div>
      ) : trips.length === 0 ? (
        <Card className="p-12 text-center text-muted-foreground rounded-2xl border-dashed">
          <Compass className="w-10 h-10 mx-auto text-muted-foreground/50 mb-3" />
          <h3 className="font-bold text-base text-foreground">
            {typeFilter === "agency"
              ? "No tour packages found"
              : typeFilter === "community"
                ? "No community trips found"
                : "No trips found"}
          </h3>
          <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
            {search || statusFilter !== "all" || visibilityFilter !== "all"
              ? "No listings matched your filter criteria."
              : typeFilter === "agency"
                ? "No tour packages have been published yet by verified operators."
                : typeFilter === "community"
                  ? "No community trips have been created yet by travelers."
                  : "No trips have been organized yet on the platform."}
          </p>
          {(search || statusFilter !== "all" || visibilityFilter !== "all" || typeFilter !== (defaultType || "all")) && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => { setSearch(""); setStatusFilter("all"); setVisibilityFilter("all"); setTypeFilter(defaultType || "all"); setPage(1); }}
              className="mt-4 rounded-xl text-xs font-bold"
            >
              Clear Filters
            </Button>
          )}
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {trips.map((trip) => {
            const isAgencyTrip = isCommercialTrip(trip);



            const agencyName = trip.host_profile?.display_name || trip.leader?.name || "Travel Agency";

            const leaderInitials = (trip.leader?.name || "L")
              .split(" ")
              .map((p) => p[0])
              .slice(0, 2)
              .join("");

            return (
              <Card
                key={trip.trip_id}
                className={`overflow-hidden rounded-2xl border bg-card shadow-sm hover:shadow-md transition-all flex flex-col justify-between ${isAgencyTrip ? "border-purple-500/30 hover:border-purple-500/60" : "border-border"
                  }`}
              >
                {/* Card Header with Badges & Trip Title */}
                <div>
                  {trip.cover_url ? (
                    <div className="h-28 w-full bg-muted relative overflow-hidden">
                      <img
                        src={trip.cover_url}
                        alt={trip.name}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                      <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-1 flex-wrap">
                        <div className="flex items-center gap-1.5">
                          {getStatusBadge(trip.status)}
                          {isAgencyTrip ? (
                            <Badge className="bg-purple-600 text-white font-extrabold text-[10px] uppercase px-2 py-0.5 border border-purple-400/40 shadow-xs flex items-center gap-1">
                              <Building2 className="w-3 h-3" /> Tour Package
                            </Badge>
                          ) : (
                            <Badge className="bg-blue-600 text-white font-extrabold text-[10px] uppercase px-2 py-0.5 border border-blue-400/40 shadow-xs flex items-center gap-1">
                              <Users className="w-3 h-3" /> Community
                            </Badge>
                          )}
                        </div>
                        <Badge
                          className={`text-[10px] font-extrabold uppercase px-2 py-0.5 border ${trip.visibility === "public"
                            ? "bg-emerald-500/80 text-white border-emerald-400"
                            : "bg-black/60 text-white border-white/20 backdrop-blur"
                            }`}
                        >
                          {trip.visibility === "public" ? <Globe className="w-3 h-3 mr-1 inline" /> : <Lock className="w-3 h-3 mr-1 inline" />}
                          {trip.visibility}
                        </Badge>
                      </div>
                      <div className="absolute bottom-2 left-3 right-3 text-white font-extrabold text-base truncate font-display">
                        {trip.name}
                      </div>
                    </div>
                  ) : (
                    <div className="p-4 border-b border-border/60 bg-muted/20">
                      <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
                        <div className="flex items-center gap-1.5">
                          {getStatusBadge(trip.status)}
                          {isAgencyTrip ? (
                            <Badge className="bg-purple-600 text-white font-extrabold text-[10px] uppercase px-2 py-0.5 border border-purple-400/40 shadow-xs flex items-center gap-1">
                              <Building2 className="w-3 h-3" /> Tour Package
                            </Badge>
                          ) : (
                            <Badge className="bg-blue-600 text-white font-extrabold text-[10px] uppercase px-2 py-0.5 border border-blue-400/40 shadow-xs flex items-center gap-1">
                              <Users className="w-3 h-3" /> Community
                            </Badge>
                          )}
                        </div>
                        <Badge
                          variant="outline"
                          className="text-[10px] font-bold uppercase px-2 py-0.5"
                        >
                          {trip.visibility === "public" ? <Globe className="w-3 h-3 mr-1 inline text-primary" /> : <Lock className="w-3 h-3 mr-1 inline text-muted-foreground" />}
                          {trip.visibility}
                        </Badge>
                      </div>
                      <h3 className="font-display font-extrabold text-base text-foreground line-clamp-1">
                        {trip.name}
                      </h3>
                    </div>
                  )}

                  {/* Trip Details Body */}
                  <div className="p-4 space-y-3 text-xs">
                    {/* Route Details */}
                    <div className="space-y-1.5 p-2.5 rounded-xl bg-muted/40 border border-border/40">
                      <div className="flex items-center gap-2 text-foreground font-semibold">
                        <MapPin className="w-3.5 h-3.5 text-primary shrink-0" />
                        <span className="truncate">{trip.start_location || "Origin"}</span>
                      </div>
                      <div className="border-l-2 border-dashed border-primary/40 ml-1.5 h-2" />
                      <div className="flex items-center gap-2 text-foreground font-bold">
                        <MapPin className="w-3.5 h-3.5 text-destructive shrink-0" />
                        <span className="truncate">{trip.destination || "Destination"}</span>
                      </div>
                    </div>

                    {/* Departure dates are independent of the package's stored lifecycle status. */}
                    <div className="grid grid-cols-2 gap-3 text-[11px]">
                      <div className="flex items-start gap-1.5">
                        <Calendar className="mt-0.5 w-3.5 h-3.5 text-primary shrink-0" />
                        <div><span className="block text-muted-foreground">Start date</span><span className="block font-semibold text-foreground mt-0.5">{formatAdminTripDate(trip.start_date || trip.travel_date)}</span></div>
                      </div>
                      <div className="flex items-start gap-1.5">
                        <Calendar className="mt-0.5 w-3.5 h-3.5 text-primary shrink-0" />
                        <div><span className="block text-muted-foreground">End date</span><span className="block font-semibold text-foreground mt-0.5">{formatAdminTripDate(trip.end_date)}</span></div>
                      </div>
                    </div>
                    {!isAgencyTrip && trip.vehicle_type && <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground"><Car className="w-3.5 h-3.5 text-primary shrink-0" /><span>{trip.vehicle_type}</span></div>}

                    {/* Invite codes apply only to trips that actually provide one. */}
                    {!isAgencyTrip && typeof trip.invite_code === "string" && trip.invite_code.trim() && <div className="flex items-center justify-between p-2 rounded-xl bg-muted/30 border border-border/50">
                      <div className="text-[11px]">
                        <span className="text-muted-foreground mr-1">Code:</span>
                        <span className="font-mono font-bold text-foreground">{trip.invite_code}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopyCode(trip.invite_code)}
                        className="text-primary hover:text-primary/80 transition-colors p-1 rounded-md hover:bg-muted"
                        title="Copy Invite Code"
                      >
                        {copiedCode === trip.invite_code ? (
                          <Check className="w-3.5 h-3.5 text-emerald-500" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>}

                    {/* Host & Organizer Info Box */}
                    {isAgencyTrip ? (
                      <div className="flex items-center gap-2.5 p-2 rounded-xl bg-purple-500/5 border border-purple-500/20">
                        <Avatar className="w-8 h-8 border border-purple-500/30 shrink-0">
                          <AvatarImage src={trip.host_profile?.logo_url || trip.leader?.picture} />
                          <AvatarFallback className="text-[10px] font-bold bg-purple-600 text-white">
                            {agencyName.slice(0, 2).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-foreground truncate">
                              {agencyName}
                            </span>
                            <Badge className="bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/30 text-[9px] py-0 px-1 font-bold shrink-0">
                              🏢 Tour Operator
                            </Badge>
                          </div>
                          <div className="text-[10px] text-muted-foreground truncate">
                            {trip.leader?.email}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2.5 p-2 rounded-xl bg-blue-500/5 border border-blue-500/20">
                        <Avatar className="w-8 h-8 border border-blue-500/30 shrink-0">
                          <AvatarImage src={trip.leader?.picture} />
                          <AvatarFallback className="text-[10px] font-bold bg-primary text-primary-foreground">
                            {leaderInitials}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-foreground truncate">
                              {trip.leader?.name || "Trip Leader"}
                            </span>
                            <Badge className="bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/30 text-[9px] py-0 px-1 font-bold shrink-0">
                              👥 Community Host
                            </Badge>
                          </div>
                          <div className="text-[10px] text-muted-foreground truncate">
                            {trip.leader?.email}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Counts overview chips */}
                    <div className="flex items-center gap-3 text-[11px] text-muted-foreground pt-1 border-t border-border/60">
                      <span className="flex items-center gap-1">
                        <Users className="w-3.5 h-3.5 text-primary" /> {trip._count?.members || 0} members
                      </span>
                      <span>·</span>
                      <span className="flex items-center gap-1">
                        <ListOrdered className="w-3.5 h-3.5 text-purple-500" /> {trip._count?.trip_stops || 0} stops
                      </span>
                      <span>·</span>
                      <span className="flex items-center gap-1">
                        <ImageIcon className="w-3.5 h-3.5 text-emerald-500" /> {trip._count?.gallery_images || 0} media
                      </span>
                    </div>
                  </div>
                </div>

                {/* Footer Action Buttons */}
                <div className="p-3 bg-muted/20 border-t border-border/60 flex items-center justify-between gap-2">
                  <Link
                    to={getPublicTripUrl(trip)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1"
                  >
                    <Button
                      size="sm"
                      variant="outline"
                      className="w-full rounded-xl text-xs font-bold h-8 gap-1 hover:bg-muted"
                    >
                      <ExternalLink className="w-3.5 h-3.5" /> View Trip
                    </Button>
                  </Link>

                  {isAgencyTrip && (
                    <Link to={`/admin/tour-bookings?tour_id=${trip.tour_id || trip.trip_id}`}>
                      <Button
                        size="sm"
                        variant="outline"
                        className="rounded-xl text-xs font-bold h-8 px-2.5 gap-1 text-primary border-primary/30 hover:bg-primary/10"
                        title="View Bookings for this package"
                      >
                        <Receipt className="w-3.5 h-3.5" /> Bookings
                      </Button>
                    </Link>
                  )}

                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setEditStatusTrip(trip);
                      setNewStatus(trip.status === "archived" ? "completed" : trip.status);
                      setNewVisibility(trip.visibility);
                    }}
                    className="rounded-xl text-xs font-bold h-8 px-2.5 gap-1 hover:bg-muted"
                    title="Change Status & Visibility"
                  >
                    <Edit className="w-3.5 h-3.5" /> Status
                  </Button>

                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setTripToDelete(trip)}
                    className="rounded-xl text-xs font-bold h-8 px-2.5 text-destructive border-destructive/30 hover:bg-destructive/10"
                    title="Delete Trip"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between border-t border-border/60 pt-4 text-xs">
          <span className="text-muted-foreground">
            Showing Page <strong>{page}</strong> of <strong>{totalPages}</strong> ({totalCount} total)
          </span>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-xl h-8 px-3 font-bold"
            >
              <ChevronLeft className="w-4 h-4 mr-1" /> Previous
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="rounded-xl h-8 px-3 font-bold"
            >
              Next <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          </div>
        </div>
      )}

      {/* Edit Status Dialog */}
      <Dialog open={!!editStatusTrip} onOpenChange={(open) => !open && setEditStatusTrip(null)}>
        <DialogContent className="sm:max-w-md rounded-2xl p-6">
          <DialogHeader>
            <DialogTitle className="font-display text-lg font-bold">
              Moderate Trip: {editStatusTrip?.name}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Update the current lifecycle state and visibility of this group trip.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleUpdateStatus} className="space-y-4 pt-2">
            <div>
              <label className="text-xs font-bold text-foreground block mb-1.5">Lifecycle Status</label>
              <Select value={newStatus} onValueChange={setNewStatus}>
                <SelectTrigger className="h-10 rounded-xl text-xs">
                  <SelectValue placeholder="Select Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="planning">{editStatusTrip?.tour_id ? "Draft package" : "Planning (Draft / Pre-trip)"}</SelectItem>
                  <SelectItem value="active">{editStatusTrip?.tour_id ? "Published package" : "Active (Currently Live & Travelling)"}</SelectItem>
                  <SelectItem value="completed">{editStatusTrip?.tour_id ? "Archived package" : "Completed (Trip Finished)"}</SelectItem>
                  {!editStatusTrip?.tour_id && <SelectItem value="cancelled">Cancelled (Trip Aborted)</SelectItem>}
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-xs font-bold text-foreground block mb-1.5">Visibility</label>
              <Select value={newVisibility} onValueChange={setNewVisibility}>
                <SelectTrigger className="h-10 rounded-xl text-xs">
                  <SelectValue placeholder="Select Visibility" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="private">Private (Invite Link / Code Only)</SelectItem>
                  <SelectItem value="public">Public (Discoverable on Explore)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <DialogFooter className="gap-2 pt-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditStatusTrip(null)}
                disabled={savingStatus}
                className="rounded-xl text-xs font-semibold"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={savingStatus}
                className="rounded-xl text-xs font-bold bg-primary text-primary-foreground"
              >
                {savingStatus ? <Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> : null}
                Save Changes
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={!!tripToDelete} onOpenChange={(open) => !open && setTripToDelete(null)}>
        <DialogContent className="sm:max-w-md rounded-2xl p-6">
          <DialogHeader>
            <DialogTitle className="font-display text-lg font-bold text-destructive flex items-center gap-2">
              <Trash2 className="w-5 h-5" /> Delete Trip: {tripToDelete?.name}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Are you sure you want to delete this trip? All member associations, chat history, expenses, and itinerary data will be permanently removed.
            </DialogDescription>
          </DialogHeader>

          <div className="p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-xs text-destructive font-semibold">
            Warning: This action cannot be undone and will immediately affect all trip members.
          </div>

          <DialogFooter className="gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setTripToDelete(null)}
              disabled={deletingTrip}
              className="rounded-xl text-xs font-semibold"
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleDeleteTrip}
              disabled={deletingTrip}
              className="rounded-xl text-xs font-bold bg-destructive hover:bg-destructive/90 text-destructive-foreground"
            >
              {deletingTrip ? <Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> : null}
              Confirm Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
