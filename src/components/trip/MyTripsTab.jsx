import React, { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api, formatApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Sheet, SheetTrigger, SheetContent, SheetTitle, SheetDescription, SheetClose } from "@/components/ui/sheet";
import {
  Plus,
  MapPin,
  Users,
  Search,
  X,
  SlidersHorizontal,
  Trash2,
  Loader2,
  Navigation,
  Globe,
  Building2,
  ArrowUpDown,
  Calendar,
} from "lucide-react";
import { toast } from "sonner";
import TripCard from "@/components/trip/TripCard";
import TripCardSkeleton from "@/components/trip/TripCardSkeleton";
import TripSettingsDialog from "@/components/trip/TripSettingsDialog";

const MY_TRIPS_STATUS_CHIPS = [
  { key: "all", label: "All" },
  { key: "active", label: "Active" },
  { key: "upcoming", label: "Upcoming" },
  { key: "planning", label: "Planning" },
  { key: "hosted", label: "Organized by Me" },
  { key: "requested", label: "Join Requests" },
  { key: "completed", label: "Completed" },
];

function parseTripDate(iso) {
  if (!iso) return null;
  const [y, m, d] = iso.split("-").map((n) => parseInt(n, 10));
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}

export default function MyTripsTab({
  trips = [],
  loading = false,
  smartLoc,
  user,
  onRefresh,
  locationFilter,
  setLocationFilter,
  sortBy,
  setSortBy,
}) {
  const router = useRouter();
  const currentUserId = user?.user_id || user?.id || user?._id;

  const [query, setQuery] = useState("");
  const [selectedFilter, setSelectedFilter] = useState("all");
  const [datePreset, setDatePreset] = useState("any"); // any | last30 | custom
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const [filtersOpen, setFiltersOpen] = useState(false);
  const [mobileFilters, setMobileFilters] = useState(false);
  useEffect(() => {
    const media = window.matchMedia("(max-width: 639px)");
    const update = () => { setMobileFilters(media.matches); setFiltersOpen(false); };
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  const [code, setCode] = useState("");
  const [openJoin, setOpenJoin] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [settingsTarget, setSettingsTarget] = useState(null);

  const openTripSettings = (t) => {
    setSettingsTarget(t);
    api.get(`/trips/${t.trip_id}`)
      .then(({ data }) => {
        if (data?.trip_id) setSettingsTarget(data);
      })
      .catch(() => { });
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const idToDelete = deleteTarget.db_trip_id || deleteTarget.trip_id;
      await api.delete(`/trips/${idToDelete}`);
      toast.success(`Deleted "${deleteTarget.name}"`);
      setDeleteTarget(null);
      if (onRefresh) onRefresh();
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail) || err.message);
    } finally {
      setDeleting(false);
    }
  };

  const join = async () => {
    try {
      const { data } = await api.post("/trips/join", { invite_code: code.trim(), vehicle_type: "Car" });
      toast.success(`Joined "${data.name}"`);
      setOpenJoin(false);
      setCode("");
      if (onRefresh) onRefresh();
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail) || err.message);
    }
  };

  function handleEdit(t) {
    router.push(`/user/trips/edit/${t.trip_id}`);
  }

  const filteredTrips = useMemo(() => {
    let rows = trips.filter(
      (t) =>
        t.is_personal ||
        t.is_member ||
        t.is_joined ||
        t.user_request_status === "approved" ||
        t.user_request_status === "pending" ||
        t.user_request_status === "waitlisted" ||
        (t.request_status && t.request_status !== "rejected") ||
        t.leader_id === currentUserId ||
        t.creator_id === currentUserId ||
        t.created_by === currentUserId ||
        t.user_id === currentUserId ||
        t.is_creator ||
        t.is_leader
    );

    // Search query filter
    const q = query.trim().toLowerCase();
    if (q) {
      rows = rows.filter(
        (t) =>
          (t.name && t.name.toLowerCase().includes(q)) ||
          (t.destination && t.destination.toLowerCase().includes(q)) ||
          (t.start_location && t.start_location.toLowerCase().includes(q))
      );
    }

    // Status chips filter
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    switch (selectedFilter) {
      case "active":
        rows = rows.filter((t) => (t.status || "").toLowerCase() === "active");
        break;
      case "upcoming":
        rows = rows.filter((t) => {
          const d = parseTripDate(t.travel_date);
          return (
            t.status !== "completed" &&
            t.status !== "cancelled" &&
            (!d || d.getTime() >= today.getTime())
          );
        });
        break;
      case "planning":
        rows = rows.filter((t) => (t.status || "").toLowerCase() === "planning");
        break;
      case "completed":
        rows = rows.filter((t) => {
          const d = parseTripDate(t.travel_date);
          return (
            (t.status || "").toLowerCase() === "completed" ||
            (d && d.getTime() < today.getTime())
          );
        });
        break;
      case "hosted":
        rows = rows.filter(
          (t) =>
            t.leader_id === currentUserId ||
            t.creator_id === currentUserId ||
            t.created_by === currentUserId ||
            t.user_id === currentUserId ||
            t.is_creator ||
            t.is_leader
        );
        break;
      case "requested":
        rows = rows.filter((t) => {
          const reqStat = (t.user_request_status || t.request_status || "").toLowerCase();
          return reqStat === "pending" || reqStat === "requested" || reqStat === "waitlisted";
        });
        break;
      default:
        break;
    }

    // Date range filter
    let from = null;
    let to = null;
    if (datePreset === "last30") {
      to = new Date();
      to.setHours(23, 59, 59, 999);
      from = new Date();
      from.setDate(from.getDate() - 30);
      from.setHours(0, 0, 0, 0);
    } else if (datePreset === "custom") {
      from = parseTripDate(dateFrom);
      to = parseTripDate(dateTo);
      if (to) {
        to = new Date(to);
        to.setHours(23, 59, 59, 999);
      }
    }
    if (from || to) {
      rows = rows.filter((t) => {
        const d = parseTripDate(t.travel_date);
        if (!d) return false;
        if (from && d.getTime() < from.getTime()) return false;
        if (to && d.getTime() > to.getTime()) return false;
        return true;
      });
    }

    return rows;
  }, [trips, query, selectedFilter, currentUserId, datePreset, dateFrom, dateTo]);

  const activeFilterCount =
    (selectedFilter !== "all" ? 1 : 0) +
    (datePreset !== "any" ? 1 : 0) +
    (locationFilter !== "near_you" ? 1 : 0) +
    (sortBy !== "nearest" ? 1 : 0);

  const clearFilters = () => {
    setSelectedFilter("all");
    setLocationFilter("near_you");
    setSortBy("nearest");
    setDatePreset("any");
    setDateFrom("");
    setDateTo("");
    setQuery("");
  };
  useEffect(() => {
    clearFilters()
  }, []);
  const FilterRoot = mobileFilters ? Sheet : Popover;
  const FilterTrigger = mobileFilters ? SheetTrigger : PopoverTrigger;
  const filterControls = (
    <div className="space-y-4">
            {/* Location Scope */}
            <div className="space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <Navigation className="w-3.5 h-3.5 text-[#059669]" /> Location Filter
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { k: "near_you", label: "Near You", icon: Navigation },
                  ...(smartLoc?.city ? [{ k: "city", label: smartLoc.city, icon: Building2 }] : []),
                  ...(smartLoc?.state ? [{ k: "state", label: smartLoc.state, icon: MapPin }] : []),
                  { k: "anywhere", label: "Anywhere", icon: Globe },
                ].map((loc) => {
                  const IconComp = loc.icon;
                  return (
                    <button
                      key={loc.k}
                      type="button"
                      onClick={() => setLocationFilter(loc.k)}
                      className={`text-xs font-semibold px-3 py-1.5 rounded-full border flex items-center gap-1.5 transition-all ${locationFilter === loc.k
                        ? "bg-[#059669] text-primary-foreground border-white"
                        : "bg-muted/40 border-border text-foreground hover:bg-muted"
                        }`}
                    >
                      <IconComp className="w-3 h-3" />
                      {loc.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Sort Order */}
            <div className="space-y-2 pt-2 border-t border-border/50">
              <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <ArrowUpDown className="w-3.5 h-3.5 text-[#059669]" /> Sort Order
              </div>
              <select
                aria-label="Sort order"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="w-full h-9 rounded-lg text-xs font-semibold bg-background border border-border px-3 text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
              >
                <option value="nearest">Nearest First</option>
                <option value="upcoming">Upcoming Departure Date</option>
                <option value="most_members">Most Members Joined</option>
                <option value="available_seats">Available Seats</option>
              </select>
            </div>

            {/* Date Range */}
            <div className="space-y-2 pt-2 border-t border-border/50">
              <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#059669]" /> Travel Date
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { k: "any", label: "Any date" },
                  { k: "last30", label: "Last 30 days" },
                  { k: "custom", label: "Custom range" },
                ].map((o) => (
                  <button
                    key={o.k}
                    type="button"
                    onClick={() => setDatePreset(o.k)}
                    className={`text-xs font-semibold px-3 py-1.5 rounded-full border transition-all ${datePreset === o.k
                      ? "bg-[#059669] text-primary-foreground border-white"
                      : "bg-muted/40 border-border text-foreground hover:bg-muted"
                      }`}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
              {datePreset === "custom" && (
                <div className="mt-2 flex items-center gap-2">
                  <Input
                    type="date"
                    aria-label="From date"
                    value={dateFrom}
                    onChange={(e) => setDateFrom(e.target.value)}
                    className="h-8 text-xs"
                  />
                  <span className="text-muted-foreground text-xs"></span>
                  <Input
                    type="date"
                    aria-label="To date"
                    value={dateTo}
                    onChange={(e) => setDateTo(e.target.value)}
                    className="h-8 text-xs"
                  />
                </div>
              )}
            </div>

            {/* Clear Button */}
            <div className="pt-2 border-t border-border/60">
              <Button
                variant="ghost"
                size="sm"
                onClick={clearFilters}
                className="w-full text-xs font-bold text-muted-foreground hover:text-foreground"
              >
                Reset all filters
              </Button>
            </div>
    </div>
  );
  return (
    <div className="space-y-6">
      {/* ─── Search Bar, Popover Filters & Action Buttons ───────────── */}
      <div className="grid w-full grid-cols-3 items-center gap-2 sm:flex sm:gap-2.5" data-testid="my-trips-toolbar">
        <div className="relative col-span-3 row-start-2 min-w-0 sm:flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
          <Input
            aria-label="Search my trips"
            placeholder="Search trips or destination…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            variant="mgt"
            className="w-full min-w-0 pl-10 pr-9"
            data-testid="my-trips-search-input"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear trip search"
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-foreground cursor-pointer"
              data-testid="my-trips-search-clear"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Filter & Sort Popover */}
        <FilterRoot open={filtersOpen} onOpenChange={setFiltersOpen}>
          <FilterTrigger asChild>
            <Button variant="outline" aria-label="Filters and sort" className="relative row-start-1 w-full min-w-0 sm:w-auto sm:shrink-0" data-testid="my-trips-filter-btn">
              <SlidersHorizontal aria-hidden="true" />
              <span className="hidden sm:inline">Filters & Sort</span>
              {activeFilterCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground sm:static">
                  {activeFilterCount}
                </span>
              )}
            </Button>
          </FilterTrigger>
          {mobileFilters ? (
            <SheetContent side="bottom" className="flex max-h-[85dvh] flex-col gap-0 rounded-t-mgt-dialog p-0 [&>button]:hidden motion-reduce:animate-none motion-reduce:transition-none">
              <div aria-hidden="true" className="mx-auto mt-3 h-1.5 w-12 shrink-0 rounded-full bg-muted" />
              <div className="flex shrink-0 items-center justify-between gap-4 border-b border-border p-mgt-05">
                <SheetTitle className="heading-h4">Filters &amp; Sort</SheetTitle>
                <SheetClose asChild>
                  <Button variant="ghost" size="icon" aria-label="Close filters"><X aria-hidden="true" /></Button>
                </SheetClose>
              </div>
              <SheetDescription className="sr-only">Filter your trips by location and travel date, and choose their sort order.</SheetDescription>
              <div className="min-h-0 overflow-y-auto overscroll-contain p-mgt-05">{filterControls}</div>
              <div className="shrink-0 border-t border-border p-mgt-05 pb-[max(20px,env(safe-area-inset-bottom))]">
                <SheetClose asChild><Button variant="primary" fullWidth>Show trips</Button></SheetClose>
              </div>
            </SheetContent>
          ) : (
            <PopoverContent align="end" className="w-[min(360px,calc(100vw-32px))] rounded-2xl border-border p-5 shadow-xl">
              {filterControls}
            </PopoverContent>
          )}
        </FilterRoot>

        {/* Join with Code Dialog */}
        <div className="col-span-2 row-start-1 grid min-w-0 grid-cols-2 gap-2 sm:flex sm:shrink-0 sm:items-center">
          <Dialog open={openJoin} onOpenChange={setOpenJoin}>
            <DialogTrigger asChild>
              <Button variant="outline" aria-label="Join a trip" className="w-full min-w-0 sm:w-auto" data-testid="join-trip-btn">
                <Users className="hidden sm:block" aria-hidden="true" />
                <span className="text-xs sm:text-sm">Join</span>
              </Button>
            </DialogTrigger>
            <DialogContent className="rounded-3xl">
              <DialogHeader>
                <DialogTitle className="font-display tracking-tight text-xl">Join a trip</DialogTitle>
                <DialogDescription className="text-xs">
                  Enter the unique 6-character invite code provided by the trip organizer.
                </DialogDescription>
              </DialogHeader>
              <Input
                placeholder="Invite code (e.g. AX9F2K)"
                aria-label="Invite code"
                variant="mgt"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                className="text-center"
                data-testid="join-code-input"
              />
              <Button
                onClick={join}
                className="bg-[#059669] hover:bg-[#059669]/90 text-primary-foreground font-bold h-11 rounded-xl"
                data-testid="join-submit-btn"
              >
                Join trip
              </Button>
            </DialogContent>
          </Dialog>

          {/* New Trip Button */}
          <Button asChild variant="primary" className="w-full min-w-0 sm:w-auto" data-testid="new-trip-btn">
            <Link href="/user/trips/new" aria-label="Create a new trip">
              <Plus className="hidden sm:block" aria-hidden="true" />
              <span className="text-xs sm:text-sm">New trip</span>
            </Link>
          </Button>
        </div>
      </div>

      {/* ─── Status Filter Chips ────────────────────────────────────── */}
      <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]" data-testid="my-trips-status-chips">
        {MY_TRIPS_STATUS_CHIPS.map((c) => (
          <button
            key={c.key}
            type="button"
            onClick={() => setSelectedFilter(c.key)}
            data-testid={`my-trips-status-chip-${c.key}`}
            className={`flex-shrink-0 text-xs font-bold px-4 py-2 rounded-full border transition-all ${selectedFilter === c.key
              ? "bg-[#059669] text-primary-foreground border-white shadow-sm"
              : "bg-card border-border text-foreground hover:bg-muted"
              }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {/* ─── Trips Grid ─────────────────────────────────────────────── */}
      <div className="grid sm:grid-cols-1 lg:grid-cols-3 gap-6 pt-1">
        {loading && filteredTrips.length === 0 && (
          Array.from({ length: 6 }).map((_, i) => (
            <TripCardSkeleton key={i} />
          ))
        )}

        {!loading && filteredTrips.length === 0 && (
          <Card className="col-span-full p-12 sm:p-16 border-dashed border-2 border-border text-center bg-card rounded-2xl">
            <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mx-auto text-muted-foreground">
              {trips.length === 0 ? <MapPin className="w-8 h-8 text-primary" /> : <Search className="w-8 h-8 text-muted-foreground" />}
            </div>
            <div className="font-display text-2xl font-black tracking-tight mt-4">
              {trips.length === 0 ? "No trips yet" : "No matching trips found"}
            </div>
            <p className="text-muted-foreground mt-2 max-w-md mx-auto text-sm">
              {trips.length === 0
                ? "Create your first synced group expedition, or join a friend's trip with an invite code."
                : "Try adjusting your search query, location filter, or status chips."}
            </p>
            <div className="flex items-center justify-center gap-3 mt-6">
              <Link href="/user/trips/new">
                <Button className="bg-[#059669] hover:bg-[#059669]/90 text-primary-foreground font-bold rounded-xl" data-testid="empty-create-trip-btn">
                  <Plus className="w-4 h-4 mr-1.5" /> Create trip
                </Button>
              </Link>
              {(selectedFilter !== "all" || query || activeFilterCount > 0) && (
                <Button variant="outline" onClick={clearFilters} className="rounded-xl font-semibold" data-testid="empty-clear-filters-btn">
                  Clear filters
                </Button>
              )}
            </div>
          </Card>
        )}

        {filteredTrips.map((t) => (
          <TripCard
            key={t.trip_id}
            trip={t}
            currentUser={user}
            isExploreView={false}
            onEdit={handleEdit}
            onSettings={openTripSettings}
            onDelete={setDeleteTarget}
          />
        ))}
      </div>

      {/* Delete Trip Confirmation Dialog */}
      <Dialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-display tracking-tight text-destructive flex items-center gap-2">
              <Trash2 className="w-5 h-5" /> Delete trip?
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to delete <span className="font-semibold text-foreground">"{deleteTarget?.name}"</span>? This action cannot be undone. All messages, expenses, locations, and trip details will be permanently removed.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0 mt-4">
            <Button
              variant="outline"
              onClick={() => setDeleteTarget(null)}
              disabled={deleting}
              data-testid="cancel-delete-trip-modal"
            >
              Cancel
            </Button>
            <Button
              onClick={handleDelete}
              disabled={deleting}
              className="bg-destructive hover:bg-destructive/90 text-destructive-foreground font-semibold"
              data-testid="confirm-delete-trip-modal"
            >
              {deleting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Deleting…
                </>
              ) : (
                "Permanently delete trip"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Trip Settings Popup Modal (opens on the page — no workspace redirect) */}
      <TripSettingsDialog
        open={!!settingsTarget}
        onOpenChange={(open) => !open && setSettingsTarget(null)}
        trip={settingsTarget}
        isLeader
        onUpdated={() => onRefresh?.()}
      />
    </div>
  );
}
