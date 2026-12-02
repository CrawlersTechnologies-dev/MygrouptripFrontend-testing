import { useEffect, useState, useRef, useCallback, useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { api, formatApiError } from "@/lib/api";
import LiveMap from "@/components/LiveMap";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Switch } from "@/components/ui/switch";
import {
  ArrowRight, Users, Clock, AlertCircle, CheckCircle2, Share2, Play, Activity, TrendingUp,
  Crosshair, Edit3, X, Loader2, MoreVertical, Flag, Ban, UserCheck, CircleSlash,
  Shield, Settings as SettingsIcon,
} from "lucide-react";

import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import PlaceAutocomplete from "@/components/PlaceAutocomplete";
import { routePreview } from "@/lib/geocode";
import useLiveTrackingSocket from "@/hooks/useLiveTrackingSocket";
import { getTripSocketId } from "@/lib/tripInventory";
import { upsertTrip, setTripMembers } from "@/store/slices/tripsSlice";
import { upsertLocation, removeLocation } from "@/store/slices/liveTrackingSlice";
import TripShareDialog from "../components/TripShareDialog";
import TripFeaturePanel from "@/components/trip/TripFeaturePanel";
import TripSettingsDialog from "@/components/trip/TripSettingsDialog";
import useTripView from "@/hooks/useTripView";
import { isCommercialTrip } from "@/lib/tripClassification";

import { calculateTripFeatures } from "@/config/tripFeatures";
import { VEHICLE_ICONS } from "@/lib/vehicleIcons";
import { normalizeStatus, RAW_TRIP_STATUS, getTripLifecycle } from "@/lib/tripLifecycle";

/**
 * TripDetail is intentionally "dumb": it only fetches trip/members/dashboard,
 * drives live-location sharing, and renders the map + header. Every feature
 * (chat, expenses, checklist, polls, ...) lives in components/trip/features.
 * On desktop, feature/map navigation happens in AppLayout's sidebar; on
 * mobile it's AppLayout's scrollable trip-tools tabs. Both read/write the same
 * URL-backed state via useTripView, so this page just renders whatever
 * that hook says is active.
 *
 * Layout: this page fills exactly the height AppLayout's <main> gives it
 * (h-full, not min-h-screen) and never grows taller than that — the header/
 * banner/stats rows are fixed height (shrink-0), and the map/feature row
 * takes the remaining space (flex-1 min-h-0) instead of pushing the page
 * taller. Only that row's own contents scroll internally.
 */
export default function TripDetail() {
  const { tripId } = useParams();
  const { user } = useAuth();
  const dispatch = useDispatch();
  const router = useRouter();

  const [trip, setTrip] = useState(null);
  const { sendLocation } = useLiveTrackingSocket(tripId, Boolean(user && trip), getTripSocketId(trip));
  const [members, setMembers] = useState([]);
  const [dashboard, setDashboard] = useState(null);
  const [meetingPoints, setMeetingPoints] = useState([]); // pins shown on the map itself

  const [openInvite, setOpenInvite] = useState(false);
  const [openChangeDest, setOpenChangeDest] = useState(false);
  const [openLeaveModal, setOpenLeaveModal] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [tripActionTarget, setTripActionTarget] = useState(null); // 'complete' | 'cancel' | null
  const [tripActing, setTripActing] = useState(false);

  const [attendanceBusy, setAttendanceBusy] = useState(false);


  const [selectedMember, setSelectedMember] = useState(null);
  const [showAllRoutes, setShowAllRoutes] = useState(false);
  const [meRouteInfo, setMeRouteInfo] = useState(null);
  const watchRef = useRef(null);
  const [sharing, setSharing] = useState(false);

  // Which panel is showing, and which feature (if any) is open — shared
  // with AppLayout's sidebar via the URL query string.
  const { view, activeFeatureId, selectMap, selectFeature } = useTripView();

  const [openSettingsModal, setOpenSettingsModal] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const [t, m, d, mp] = await Promise.all([
        api.get(`/trips/${tripId}`),
        api.get(`/trips/${tripId}/members`),
        api.get(`/trips/${tripId}/dashboard`),
        api.get(`/trips/${tripId}/meeting-points`), // needed by the map itself, not a "feature" fetch
      ]);
      const isAgency = isCommercialTrip(t.data);





      const isMember =
        Array.isArray(m.data) &&
        (m.data.some((mem) => mem.user_id === user?.user_id || mem.id === user?.user_id) ||
          t.data?.leader_id === user?.user_id ||
          t.data?.created_by === user?.user_id);

      const canonicalId = t.data?.public_trip_id || t.data?.slug;
      if (canonicalId && tripId && tripId !== canonicalId) {
        router.replace(`/user/trips/${canonicalId}`);
        return;
      }

      // Non-members (including pending join requests) are redirected to the trip Overview page
      if (!isMember) {
        router.replace(`/user/trips/${canonicalId || tripId}/overview`);
        return;
      }

      setTrip(t.data);
      setMembers(m.data);
      setDashboard(d.data);
      setMeetingPoints(mp.data);
      dispatch(upsertTrip(t.data));
      dispatch(setTripMembers({ trip_id: tripId, members: m.data }));
      setSelectedMember((sel) => (sel ? m.data.find((x) => x.user_id === sel.user_id) || null : null));

      // For agency trips where Live Map is hidden, automatically select the first enabled feature (e.g. chat)
      const available = calculateTripFeatures({ trip: t.data, user });
      const firstActiveId = available[0]?.id || "chat";
      if (isAgency && (view === "map" || !activeFeatureId || !available.some((f) => f.id === activeFeatureId))) {
        selectFeature(firstActiveId);
      }
    } catch (err) {
      const status = err?.response?.status;
      if (status === 404) {
        toast.error("Trip not found");
        router.replace("/user/trips");
        return;
      }
      if (status === 403) {
        router.replace(`/user/trips/${tripId}/overview`);
        return;
      }
      toast.error(formatApiError(err.response?.data?.detail) || err.message);
    }
  }, [tripId, dispatch, router, user?.user_id]);

  // Initial fetch — always needed, regardless of which panel is showing,
  // since trip/members are passed as props to every feature.
  useEffect(() => {
    refresh();
  }, [refresh]);

  // Handle direct navigation to ?view=features&feature=settings:
  // 1. Immediately open the TripSettingsDialog popup modal
  // 2. Redirect/normalize the view to Map or Chat so the sidemenu is clean and no broken panel is shown
  useEffect(() => {
    if (activeFeatureId === "settings") {
      setOpenSettingsModal(true);
      const isAgency = trip ? isCommercialTrip(trip) : false;
      const disabled = Array.isArray(trip?.disabled_features) ? trip.disabled_features : [];
      const isMapOff = disabled.includes("map") || isAgency;
      if (!isMapOff) {
        selectMap();
      } else {
        selectFeature("chat");
      }
    }
  }, [activeFeatureId, trip, selectMap, selectFeature]);

  // Keep polling trip/members/dashboard/meeting-points only while the map
  // is actually on screen — that data exists for the map, not for features,
  // so there's no reason to keep hitting those 4 endpoints every 15s while
  // a feature panel (which manages its own refresh) is open instead.
  useEffect(() => {
    if (view !== "map") return;
    const id = setInterval(refresh, 15000);
    return () => clearInterval(id);
  }, [refresh, view]);

  const EMPTY_OBJECT = useMemo(() => ({}), []);
  const liveLocations = useSelector((state) => state.liveTracking?.byTrip?.[tripId]?.locations) || EMPTY_OBJECT;

  const mergedMembers = useMemo(() => {
    return members.map((m) => {
      const userId = m.user_id || m.userId || m.id;
      const liveLoc = liveLocations[userId];
      if (liveLoc && liveLoc.lat != null && liveLoc.lng != null) {
        const nLat = Number(liveLoc.lat);
        const nLng = Number(liveLoc.lng);
        if (!isNaN(nLat) && !isNaN(nLng)) {
          return {
            ...m,
            location: {
              lat: nLat,
              lng: nLng,
              speed: liveLoc.speed || 0,
              heading: liveLoc.heading || 0,
              ts: liveLoc.ts || new Date().toISOString(),
            },
          };
        }
      }
      return m;
    });
  }, [members, liveLocations]);

  // Compute road distance/ETA from current user to selected member
  useEffect(() => {
    setMeRouteInfo(null);
    if (!selectedMember?.location) return;
    const me = mergedMembers.find((x) => x.user_id === user?.user_id);
    if (!me?.location || me.user_id === selectedMember.user_id) return;
    (async () => {
      const info = await routePreview([me.location.lat, me.location.lng], [selectedMember.location.lat, selectedMember.location.lng]);
      setMeRouteInfo(info);
    })();
  }, [selectedMember, mergedMembers, user]);

  const startTrip = async () => {
    await api.post(`/trips/${tripId}/start`);
    toast.success("Trip started!");
    refresh();
  };

  const startSharing = () => {
    if (!navigator.geolocation) {
      toast.error("Geolocation not supported");
      return;
    }
    setSharing(true);
    watchRef.current = navigator.geolocation.watchPosition(
      async (pos) => {
        const coords = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          speed: pos.coords.speed || 0,
          heading: pos.coords.heading || 0,
          ts: new Date().toISOString(),
          user_id: user?.user_id,
          name: user?.name,
          picture: user?.picture,
        };
        // 1. Immediately dispatch to Redux so local map renders "YOU" marker right away
        if (user?.user_id && tripId) {
          dispatch(upsertLocation({ tripId, location: coords }));
        }
        // 2. Broadcast via WebSocket or fallback REST API
        const sentViaWs = sendLocation(coords);
        try {
          if (!sentViaWs) await api.post(`/trips/${tripId}/location`, coords);
        } catch { }
      },
      (err) => {
        console.warn("GPS watch error:", err);
        toast.error("Location permission denied or unavailable");
        setSharing(false);
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 }
    );
    toast.success("Live location sharing started");
  };
  const stopSharing = () => {
    if (watchRef.current) navigator.geolocation.clearWatch(watchRef.current);
    watchRef.current = null;
    setSharing(false);
    if (user?.user_id && tripId) {
      dispatch(removeLocation({ tripId, userId: user.user_id }));
    }
    toast.message("Sharing paused");
  };
  useEffect(() => () => { if (watchRef.current) navigator.geolocation.clearWatch(watchRef.current); }, []);

  const confirmTripAction = async () => {
    if (!tripActionTarget) return;
    setTripActing(true);
    try {
      await api.post(`/trips/${tripId}/${tripActionTarget}`);
      toast.success(tripActionTarget === "complete" ? "Trip marked as completed 🏁" : "Trip cancelled");
      setTripActionTarget(null);
      refresh();
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail) || err.message);
    } finally {
      setTripActing(false);
    }
  };

  const me = members.find((m) => m.user_id === user?.user_id);
  const notGoing = me?.status === "not_going";

  const toggleAttendance = async () => {
    setAttendanceBusy(true);
    try {
      await api.post(`/trips/${tripId}/attendance`, { going: notGoing });
      toast.success(notGoing ? "You're back in 🎉" : "Marked as not going");
      refresh();
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail) || err.message);
    } finally {
      setAttendanceBusy(false);
    }
  };

  // --- navigation handlers passed to AppLayout's mobile nav / TripFeaturePanel ---
  const handleSelectFeature = selectFeature;
  const handleCloseFeatures = selectMap;

  if (!trip) {
    return (
      <div className="bg-[#F3F4F6] h-full overflow-y-auto p-6 md:p-12">
        <div className="animate-pulse space-y-4 max-w-7xl mx-auto">
          <div className="h-8 w-64 bg-neutral-200 rounded" />
          <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
            {Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-24 bg-neutral-200 rounded" />)}
          </div>
          <div className="grid lg:grid-cols-12 gap-4">
            <div className="lg:col-span-8 h-[520px] bg-neutral-200 rounded" />
            <div className="lg:col-span-4 space-y-2">
              {Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-20 bg-neutral-200 rounded" />)}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const isLeaderOrAdmin = trip.leader_id === user?.user_id || String(user?.role || "").toUpperCase() === "ADMIN";
  const isLeader = isLeaderOrAdmin;

  // Props every feature panel receives (see requirement: same shape for all features)
  const featureProps = { trip, tripId: getTripSocketId(trip) || tripId, members, currentUserId: user?.user_id, refresh, onClose: handleCloseFeatures };

  return (
    <div className="bg-[#F3F4F6] h-full flex flex-col overflow-hidden">
      <div className="bg-card border-b border-border shrink-0" style={{ display: view === "features" ? "none" : "block" }}>

        <div className="px-4 py-2.5 md:px-6 md:py-4 flex flex-wrap items-center gap-2 md:gap-4">
          {/* <Link to="/user/trips" className="text-sm text-muted-foreground flex items-center gap-1 hover:text-[#002FA7]" data-testid="back-to-trips-link">
            <ArrowLeft className="w-4 h-4" /> Trips
          </Link> */}


          <div className="flex-1 min-w-0 basis-[55%] md:basis-auto">
            <h1 className="sr-only md:not-sr-only md:block font-display text-2xl font-black tracking-tight truncate">{trip.name}</h1>
            <div className="text-[13px] md:text-xs text-muted-foreground truncate flex items-center gap-1.5">
              <span>{trip.start_location.split(",")[0]}</span>
              <ArrowRight className="w-3.5 h-3.5 text-primary/70 shrink-0" />
              <span>{trip.destination.split(",")[0]}</span>
              {isLeader && (
                <Button size="icon" variant="ghost" className="h-5 w-5" onClick={() => setOpenChangeDest(true)} data-testid="edit-dest-btn">
                  <Edit3 className="w-3 h-3" />
                </Button>
              )}

            </div>
          </div>

          <Badge
            className={
              trip.status === "active"
                ? "bg-success text-success-foreground hover:bg-success/90"
                : trip.status === "completed"
                  ? "bg-primary text-primary-foreground hover:bg-primary/90"
                  : trip.status === "cancelled"
                    ? "bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    : "bg-muted text-muted-foreground hover:bg-muted"
            }
            data-testid="trip-status-badge"
          >
            {trip.status}
          </Badge>
          <Button variant="outline" size="sm" onClick={() => setOpenInvite(true)} data-testid="invite-btn">
            <Share2 className="w-4 h-4 mr-2" /> Invite
          </Button>
          <TripShareDialog open={openInvite} onOpenChange={setOpenInvite} trip={trip} />

          <Dialog open={openLeaveModal} onOpenChange={setOpenLeaveModal}>
            <DialogContent className="sm:max-w-md rounded-2xl p-6" data-testid="leave-trip-confirm-modal">
              <DialogHeader>
                <DialogTitle className="text-lg font-bold text-foreground">Leave this trip?</DialogTitle>
                <DialogDescription className="text-sm text-muted-foreground mt-1">
                  You will lose access to live tracking, group chat, and shared features for this trip.
                </DialogDescription>
              </DialogHeader>
              <DialogFooter className="flex flex-row items-center justify-end gap-2 mt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setOpenLeaveModal(false)}
                  className="rounded-full text-xs font-semibold px-4 py-2"
                  data-testid="cancel-leave-trip-btn"
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  disabled={leaving}
                  onClick={async () => {
                    setLeaving(true);
                    try {
                      await api.post(`/trips/${tripId}/leave`);
                      toast.success("You left the trip");
                      router.push("/user/trips");
                    } catch (err) {
                      toast.error(formatApiError(err.response?.data?.detail) || err.message);
                    } finally {
                      setLeaving(false);
                      setOpenLeaveModal(false);
                    }
                  }}
                  className="rounded-full text-xs font-semibold px-4 py-2 bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  data-testid="confirm-leave-trip-btn"
                >
                  {leaving ? <Loader2 className="w-4 h-4 animate-spin mr-1" /> : <CircleSlash className="w-4 h-4 mr-1" />}
                  Leave Trip
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>


          {/* Quick Share Location Button — available to ALL trip members */}
          {trip.status !== "completed" && trip.status !== "cancelled" && (
            sharing ? (
              <Button
                variant="outline"
                size="sm"
                onClick={stopSharing}
                className="border-destructive/40 text-destructive hover:bg-destructive/10 font-semibold"
                data-testid="header-stop-sharing-btn"
              >
                <Crosshair className="w-4 h-4 mr-1.5 animate-pulse text-destructive" /> Sharing ON
              </Button>
            ) : (
              <Button
                variant="outline"
                size="sm"
                onClick={startSharing}
                disabled={notGoing}
                className="border-primary/40 text-primary hover:bg-primary/10 font-semibold"
                data-testid="header-start-sharing-btn"
              >
                <Crosshair className="w-4 h-4 mr-1.5" /> Share Location
              </Button>
            )
          )}

          {!isLeader && trip.status !== "completed" && trip.status !== "cancelled" && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="icon" variant="ghost" data-testid="member-more-btn"><MoreVertical className="w-4 h-4" /></Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                <DropdownMenuItem onClick={toggleAttendance} disabled={attendanceBusy} data-testid="member-attendance-toggle-btn">
                  {notGoing ? (
                    <><UserCheck className="w-4 h-4 mr-2 text-success" /> I'm going</>
                  ) : (
                    <><CircleSlash className="w-4 h-4 mr-2 text-warning" /> Not going</>
                  )}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => setOpenLeaveModal(true)}
                  className="text-destructive focus:text-destructive"
                  data-testid="leave-trip-menu"
                >
                  <CircleSlash className="w-4 h-4 mr-2" /> Leave trip
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}


          {isLeader && trip.status !== "completed" && trip.status !== "cancelled" && (
            <div className="flex items-center gap-1.5">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setOpenSettingsModal(true)}
                className="hidden sm:inline-flex items-center gap-1.5 font-bold text-xs h-9 rounded-xl border-border hover:bg-muted text-foreground"
                data-testid="header-trip-settings-btn"
                title="Trip Settings & Access Controls"
              >
                <SettingsIcon className="w-3.5 h-3.5 text-primary" /> Settings
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button size="icon" variant="ghost" data-testid="trip-more-btn"><MoreVertical className="w-4 h-4" /></Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuItem onClick={() => setOpenSettingsModal(true)} data-testid="trip-settings-btn">
                    <Shield className="w-4 h-4 mr-2 text-primary" /> Access Controls & Settings
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  {trip.status === "planning" && (
                    <DropdownMenuItem onClick={startTrip} data-testid="start-trip-btn">
                      <Play className="w-4 h-4 mr-2 text-primary" /> Start trip
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem onClick={toggleAttendance} disabled={attendanceBusy} data-testid="attendance-toggle-btn">
                    {notGoing ? (
                      <><UserCheck className="w-4 h-4 mr-2 text-success" /> I'm going</>
                    ) : (
                      <><CircleSlash className="w-4 h-4 mr-2 text-warning" /> Not going</>
                    )}
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => setTripActionTarget("complete")} data-testid="menu-complete-trip">
                    <Flag className="w-4 h-4 mr-2 text-success" /> Mark as completed
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setTripActionTarget("cancel")} className="text-destructive focus:text-destructive" data-testid="menu-cancel-trip">
                    <Ban className="w-4 h-4 mr-2" /> Cancel trip
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          )}


        </div>
      </div>

      {(normalizeStatus(trip.status) === RAW_TRIP_STATUS.COMPLETED || normalizeStatus(trip.status) === RAW_TRIP_STATUS.CANCELLED) && (
        <div className="px-6 pt-6 shrink-0">
          <div
            className={`rounded-xl px-4 py-3 flex items-center gap-3 border ${normalizeStatus(trip.status) === RAW_TRIP_STATUS.COMPLETED ? "bg-primary/5 border-primary/20 text-primary" : "bg-destructive/5 border-destructive/20 text-destructive"
              }`}
            data-testid="trip-status-banner"
          >
            {normalizeStatus(trip.status) === RAW_TRIP_STATUS.COMPLETED ? <Flag className="w-5 h-5" /> : <Ban className="w-5 h-5" />}
            <div className="font-display font-bold tracking-tight">
              {normalizeStatus(trip.status) === RAW_TRIP_STATUS.COMPLETED ? "Trip completed 🏁 — thanks for travelling together." : "Trip cancelled — see you on the next one."}
            </div>
          </div>
        </div>
      )}

      {dashboard && view === "map" && (
        <div className="px-3 py-2 md:p-[1rem] flex overflow-x-auto no-scrollbar lg:grid lg:grid-cols-6 gap-2 md:gap-3 shrink-0" data-testid="stats-grid">
          <StatCard label="Members" value={dashboard.total} icon={Users} />
          <StatCard label="On route" value={dashboard.active} icon={Activity} color="text-primary" />
          <StatCard label="Delayed" value={dashboard.delayed} icon={AlertCircle} color="text-destructive" />
          <StatCard label="Arrived" value={dashboard.arrived} icon={CheckCircle2} color="text-success" />
          <StatCard label="Avg ETA" value={dashboard.avg_eta_minutes ? `${dashboard.avg_eta_minutes}m` : "—"} icon={Clock} />
          <StatCard label="Progress" value={`${dashboard.group_progress_pct}%`} icon={TrendingUp} />
        </div>
      )}

      {/* Desktop: map OR feature panel, full width either way (Live Map / Features
          nav itself lives in AppLayout's sidebar). Mobile: switched by AppLayout's
          trip-tools tabs above this page.
          flex-1 min-h-0 is the key fix: it lets this row take exactly the remaining
          space and lets ITS children scroll internally, instead of growing taller
          than the viewport and pushing the whole page into a scroll. */}
      {/* Persistent Map + Feature Panel Container */}
      <div className="flex items-stretch min-w-0 flex-1 min-h-0 relative h-full w-full overflow-hidden">
        {/* Map view — stays mounted in DOM so Google Maps API script, position, zoom, and markers are preserved */}
        <div className={view === "map" ? "flex-1 min-w-0 p-2 md:p-6 min-h-0 flex flex-col h-full w-full" : "hidden"}>
          <Card className="border-neutral-200 shadow-none overflow-hidden h-full w-full relative">
            <LiveMap
              trip={trip}
              tripId={tripId}
              members={mergedMembers}
              meetingPoints={meetingPoints}
              selectedMember={selectedMember}
              onSelectMember={setSelectedMember}
              currentUserId={user?.user_id}
              showAllRoutes={showAllRoutes}
              onToggleShowAllRoutes={setShowAllRoutes}
              sharing={sharing}
              onStartSharing={startSharing}
              onStopSharing={stopSharing}
              notGoing={notGoing}
              fullScreenUrl={`/user/trips/${tripId}/map`}
            />
            {selectedMember && (
              <div className="absolute bottom-3 left-3 right-3 lg:right-auto lg:max-w-md z-[10] glass rounded-md p-4" data-testid="selected-member-card">
                <div className="flex items-start gap-3">
                  <Avatar className="w-10 h-10">
                    <AvatarImage src={selectedMember.picture} />
                    <AvatarFallback className="bg-[#002FA7] text-white">{(selectedMember.name || "U")[0]}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <div className="font-display font-bold tracking-tight">
                        {selectedMember.name}
                        {selectedMember.user_id === user?.user_id && " (you)"}
                      </div>
                      {selectedMember.vehicle_type && VEHICLE_ICONS[selectedMember.vehicle_type] && (() => {
                        const I = VEHICLE_ICONS[selectedMember.vehicle_type];
                        return <I className="w-3.5 h-3.5 text-muted-foreground" />;
                      })()}
                    </div>
                    {selectedMember.user_id !== user?.user_id ? (
                      meRouteInfo ? (
                        <div className="text-xs text-muted-foreground mt-1">
                          <span className="text-[#FF3B30] font-bold">{meRouteInfo.distance_km} km</span> by road ·{" "}
                          {Math.floor(meRouteInfo.duration_min / 60) > 0 && `${Math.floor(meRouteInfo.duration_min / 60)}h `}
                          {meRouteInfo.duration_min % 60}m drive
                        </div>
                      ) : (
                        <div className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                          <Loader2 className="w-3 h-3 animate-spin" /> Computing road route…
                        </div>
                      )
                    ) : (
                      <div className="text-xs text-muted-foreground mt-1">
                        {selectedMember.distance_remaining != null ? `${selectedMember.distance_remaining} km to destination` : "Awaiting location"}
                      </div>
                    )}
                  </div>
                  <Button size="icon" variant="ghost" onClick={() => setSelectedMember(null)} data-testid="clear-selected-btn">
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            )}
          </Card>
        </div>

        {/* Feature Panel view — full height and width */}
        <div className={view === "features" ? "flex-1 min-w-0 flex flex-col min-h-0 h-full w-full" : "hidden"}>
          <TripFeaturePanel
            activeFeatureId={activeFeatureId}
            onSelectFeature={handleSelectFeature}
            onClose={handleCloseFeatures}
            featureProps={featureProps}
          />
        </div>
      </div>


      {/* Mobile trip-tools tabs live in AppLayout, not here, so they share one
          source of truth with the desktop sidebar. */}



      <EditRouteDialog open={openChangeDest} onOpenChange={setOpenChangeDest} trip={trip} onChanged={refresh} />
      <TripSettingsDialog open={openSettingsModal} onOpenChange={setOpenSettingsModal} trip={trip} isLeader={isLeader} onUpdated={refresh} />

      <Dialog open={!!tripActionTarget} onOpenChange={(o) => !o && setTripActionTarget(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="font-display tracking-tight">
              {tripActionTarget === "complete" ? "Complete this trip?" : "Cancel this trip?"}
            </DialogTitle>
            <DialogDescription>
              {tripActionTarget === "complete" ? (
                <>The trip will be marked as <span className="font-semibold text-[#002FA7]">completed</span>. Members will stop sharing location and the trip moves to your history. Everyone gets a notification.</>
              ) : (
                <>The trip will be marked as <span className="font-semibold text-[#FF3B30]">cancelled</span>. Live tracking stops. Everyone gets a notification.</>
              )}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 mt-2">
            <Button variant="outline" onClick={() => setTripActionTarget(null)} data-testid="cancel-trip-action-btn">Keep going</Button>
            <Button
              onClick={confirmTripAction}
              disabled={tripActing}
              className={tripActionTarget === "complete" ? "bg-[#002FA7] hover:bg-[#001f6e] text-white" : "bg-[#FF3B30] hover:bg-[#cc2e25] text-white"}
              data-testid="confirm-trip-action-btn"
            >
              {tripActing ? "Saving…" : tripActionTarget === "complete" ? "Mark completed" : "Cancel trip"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </div>
  );
}



function StatCard({ label, value, icon: Icon, color = "text-foreground" }) {
  return (
    <Card className="shrink-0 flex flex-row md:flex-col items-center md:items-stretch gap-1.5 md:gap-0 rounded-full md:rounded-xl px-3 py-1.5 md:p-4 border-neutral-200 shadow-none">
      <div className="flex items-center gap-2">
        <Icon className={`w-4 h-4 ${color}`} /><span className="hidden md:flex uppercase-label">{label}</span>
      </div>
      <div className={`font-display md:text-center text-sm md:text-3xl font-black tracking-tighter md:mt-2 ${color}`}>{value}</div>
      <span className="md:hidden text-xs font-medium text-muted-foreground whitespace-nowrap">{label}</span>
    </Card>
  );
}

function EditRouteDialog({ open, onOpenChange, trip, onChanged }) {
  const [newStart, setNewStart] = useState(null);
  const [newDest, setNewDest] = useState(null);
  const [preview, setPreview] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) { setNewStart(null); setNewDest(null); setPreview(null); }
  }, [open]);

  const startPt = newStart || { label: trip.start_location, lat: trip.start_lat, lng: trip.start_lng };
  const destPt = newDest || { label: trip.destination, lat: trip.dest_lat, lng: trip.dest_lng };

  useEffect(() => {
    if (!newStart && !newDest) { setPreview(null); return; }
    let cancelled = false;
    (async () => {
      const info = await routePreview([startPt.lat, startPt.lng], [destPt.lat, destPt.lng]);
      if (!cancelled) setPreview(info);
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line
  }, [newStart, newDest]);

  const confirm = async () => {
    const payload = {};
    if (newStart) Object.assign(payload, { start_location: newStart.label, start_lat: newStart.lat, start_lng: newStart.lng });
    if (newDest) Object.assign(payload, { destination: newDest.label, dest_lat: newDest.lat, dest_lng: newDest.lng });
    if (!Object.keys(payload).length) { onOpenChange(false); return; }
    setBusy(true);
    try {
      await api.patch(`/trips/${trip.trip_id}/destination`, payload);
      toast.success("Route updated");
      onChanged();
      onOpenChange(false);
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail) || err.message);
    } finally { setBusy(false); }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader><DialogTitle className="font-display tracking-tight">Edit route</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div className="text-xs text-muted-foreground">Leave a field empty to keep the current value.</div>
          <PlaceAutocomplete label="Start" value={newStart || { label: trip.start_location }} onPick={setNewStart} testId="edit-start" placeholder="Search a new starting point…" biasLat={trip.start_lat} biasLng={trip.start_lng} />
          <PlaceAutocomplete label="Destination" value={newDest || { label: trip.destination }} onPick={setNewDest} testId="edit-dest" placeholder="Search a new destination…" biasLat={trip.dest_lat} biasLng={trip.dest_lng} />
        </div>
        {(newStart || newDest) && (
          <div className="bg-[#002FA7]/5 border border-[#002FA7]/20 rounded-md p-4">
            <div className="uppercase-label text-[#002FA7]">New route preview</div>
            <div className="font-display text-lg font-bold tracking-tight mt-1 truncate">{startPt.label.split(",")[0]}  {destPt.label.split(",")[0]}</div>
            {preview ? (
              <div className="mt-2 flex items-baseline gap-6">
                <div><span className="font-display text-2xl font-black tracking-tighter">{preview.distance_km}</span><span className="text-sm text-muted-foreground ml-1">km</span></div>
                <div><span className="font-display text-2xl font-black tracking-tighter">{Math.floor(preview.duration_min / 60)}h {preview.duration_min % 60}m</span><span className="text-sm text-muted-foreground ml-1">drive</span></div>
              </div>
            ) : (
              <div className="text-xs text-muted-foreground mt-2 flex items-center gap-1"><Loader2 className="w-3 h-3 animate-spin" /> Computing…</div>
            )}
          </div>
        )}
        <Button onClick={confirm} disabled={(!newStart && !newDest) || busy} className="bg-[#002FA7] hover:bg-[#001f6e] text-white h-12" data-testid="confirm-edit-route-btn">
          {busy ? "Saving…" : "Confirm changes"}
        </Button>
      </DialogContent>
    </Dialog>
  );
}
