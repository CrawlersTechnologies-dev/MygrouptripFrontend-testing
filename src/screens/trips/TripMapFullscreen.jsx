import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import { api, formatApiError } from "@/lib/api";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Car, Footprints, Crosshair, X, Loader2 } from "lucide-react";
import LiveMap from "@/components/LiveMap";
import { useAuth } from "@/contexts/AuthContext";
import useLiveTrackingSocket from "@/hooks/useLiveTrackingSocket";
import { upsertTrip, setTripMembers } from "@/store/slices/tripsSlice";

/**
 * Dedicated full-screen map view for a trip.
 *
 * Purpose:
 *   - Give the map the entire viewport (minus a slim top bar) so users can
 *     inspect member positions and directions without competing with the
 *     feature panel.
 *   - Adds a driving/walking mode toggle wired to /api/maps/route and an
 *     ETA card populated from the same endpoint. `showAllRoutes` is enabled
 *     by default here since users came here specifically to see routes.
 *
 * Data flow mirrors TripDetail but drops the feature-panel machinery so
 * this stays a pure map surface.
 */
export default function TripMapFullscreen() {
  const { tripId } = useParams();
  const router = useRouter();
  const dispatch = useDispatch();
  const { user } = useAuth();
  const [trip, setTrip] = useState(null);
  useLiveTrackingSocket(tripId, Boolean(user && trip), trip?.db_trip_id || trip?.trip_id);
  const [members, setMembers] = useState([]);
  const [meetingPoints, setMeetingPoints] = useState([]);
  const [selectedMember, setSelectedMember] = useState(null);
  const [mode, setMode] = useState("driving"); // driving | walking
  const [route, setRoute] = useState(null);
  const [routeLoading, setRouteLoading] = useState(false);

  const EMPTY_OBJECT = useMemo(() => ({}), []);
  const liveLocations = useSelector((state) => state.liveTracking?.byTrip?.[tripId]?.locations) || EMPTY_OBJECT;

  const mergedMembers = useMemo(() => {
    return members.map((m) => {
      const liveLoc = liveLocations[m.user_id];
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

  const refresh = useCallback(async () => {
    try {
      const [t, m, mp] = await Promise.all([
        api.get(`/trips/${tripId}`),
        api.get(`/trips/${tripId}/members`),
        api.get(`/trips/${tripId}/meeting-points`),
      ]);
      setTrip(t.data);
      setMembers(m.data);
      setMeetingPoints(mp.data);
      dispatch(upsertTrip(t.data));
      dispatch(setTripMembers({ trip_id: tripId, members: m.data }));
    } catch (err) {
      const status = err?.response?.status;
      if (status === 404 || status === 403) {
        toast.error(status === 404 ? "Trip not found" : "You don't have access to this trip");
        router.replace("/user/trips");
        return;
      }
      toast.error(formatApiError(err.response?.data?.detail) || err.message);
    }
  }, [tripId, dispatch, router]);

  useEffect(() => { refresh(); }, [refresh]);
  useEffect(() => {
    const id = setInterval(refresh, 15000);
    return () => clearInterval(id);
  }, [refresh]);

  // Fetch route whenever mode or trip endpoints change.
  useEffect(() => {
    if (!trip) return undefined;
    let cancelled = false;
    setRouteLoading(true);
    api.get("/maps/route", {
      params: {
        from_lat: trip.start_lat, from_lng: trip.start_lng,
        to_lat: trip.dest_lat, to_lng: trip.dest_lng,
        mode,
      },
    })
      .then(({ data }) => { if (!cancelled) setRoute(data); })
      .catch(() => { if (!cancelled) setRoute(null); })
      .finally(() => { if (!cancelled) setRouteLoading(false); });
    return () => { cancelled = true; };
  }, [trip, mode]);

  const distanceText = useMemo(() => {
    if (!route) return "—";
    if (route.distance_km == null) return "—";
    return `${route.distance_km} km`;
  }, [route]);
  const etaText = useMemo(() => {
    if (!route) return "—";
    const m = route.duration_in_traffic_min ?? route.duration_min;
    return m == null ? "—" : `${m} min`;
  }, [route]);

  if (!trip) {
    return (
      <div className="h-full flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="relative h-full min-h-0 w-full bg-background">
      {/* The map surface — fills the whole viewport. */}
      <div className="absolute inset-0">
        <LiveMap
          trip={trip}
          tripId={tripId}
          members={mergedMembers}
          meetingPoints={meetingPoints}
          selectedMember={selectedMember}
          onSelectMember={setSelectedMember}
          currentUserId={user?.user_id}
          showAllRoutes
          travelMode={mode}
        />
      </div>

      {/* Top-left back button + trip name. */}
      <div className="absolute top-3 left-3 right-3 z-30 flex items-center gap-2 pointer-events-none">
        <Button
          size="icon"
          variant="secondary"
          className="pointer-events-auto shadow-lg"
          onClick={() => router.push(`/user/trips/${tripId}`)}
          data-testid="fullmap-back-btn"
        >
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <Card className="pointer-events-auto flex-1 sm:flex-none px-4 py-2 shadow-lg" data-testid="fullmap-title">
          <div className="font-display text-sm font-bold truncate max-w-[60vw] sm:max-w-none">{trip.name}</div>
          <div className="text-[10px] text-muted-foreground truncate">
            {trip.start_location?.split(",")[0]}  {trip.destination?.split(",")[0]}
          </div>
        </Card>
      </div>

      {/* Mode toggle — driving / walking. */}
      <Card className="absolute top-3 right-3 z-[30] p-1 flex gap-1 shadow-lg" data-testid="mode-toggle">
        {[
          { k: "driving", label: "Drive", icon: Car },
          { k: "walking", label: "Walk", icon: Footprints },
        ].map((o) => (
          <Button
            key={o.k}
            size="sm"
            variant={mode === o.k ? "default" : "ghost"}
            onClick={() => setMode(o.k)}
            data-testid={`mode-${o.k}`}
            className={mode === o.k ? "bg-[#002FA7] hover:bg-[#001f6e] text-white" : ""}
          >
            <o.icon className="w-3.5 h-3.5 mr-1" /> {o.label}
          </Button>
        ))}
      </Card>

      {/* Bottom ETA / distance card. */}
      <Card className="absolute left-3 right-3 bottom-3 z-[30] p-4 shadow-lg" data-testid="route-card">
        {routeLoading ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="w-4 h-4 animate-spin" /> Computing route…
          </div>
        ) : route ? (
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              {mode === "driving" ? <Car className="w-5 h-5 text-[#002FA7]" /> : <Footprints className="w-5 h-5 text-[#002FA7]" />}
              <div>
                <div className="text-lg font-display font-bold tracking-tight">
                  {distanceText} · ETA {etaText}
                </div>
                <div className="text-[11px] text-muted-foreground">
                  {route.source === "google" ? "Live Google Directions" : "Straight-line estimate"}
                  {route.duration_in_traffic_min ? " · with traffic" : ""}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="text-sm text-muted-foreground">Route unavailable</div>
        )}
      </Card>

      {/* Recenter shortcut — bottom-right, above ETA. */}
      <Button
        size="icon"
        variant="secondary"
        className="absolute bottom-24 right-3 z-[30] shadow-lg"
        onClick={() => {
          window.dispatchEvent(new CustomEvent("mgt:map:recenter", { detail: { tripId } }));
        }}
        title="Recenter"
        data-testid="fullmap-recenter-btn"
      >
        <Crosshair className="w-4 h-4" />
      </Button>

      {/* Selected member popup — same shape used by TripDetail so users have a consistent read-out. */}
      {selectedMember && (
        <Card className="absolute bottom-24 left-3 z-[30] p-3 max-w-xs shadow-lg" data-testid="selected-member-card">
          <div className="flex items-start gap-3">
            <div className="flex-1 min-w-0">
              <div className="font-semibold text-sm">{selectedMember.name}{selectedMember.user_id === user?.user_id ? " (you)" : ""}</div>
              <div className="text-xs text-muted-foreground">
                {selectedMember.status?.toUpperCase()}{selectedMember.distance_remaining != null ? ` · ${selectedMember.distance_remaining} km to go` : ""}
              </div>
              {selectedMember.eta_minutes != null && (
                <div className="text-xs mt-1">ETA {selectedMember.eta_minutes} min</div>
              )}
            </div>
            <button type="button" onClick={() => setSelectedMember(null)} className="p-1"><X className="w-3.5 h-3.5" /></button>
          </div>
        </Card>
      )}
    </div>
  );
}
