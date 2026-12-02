import { useEffect, useMemo, useRef, useState } from "react";
import {
  APIProvider, Map as GMap, AdvancedMarker, useMap, useMapsLibrary,
} from "@vis.gl/react-google-maps";
import { MarkerClusterer } from "@googlemaps/markerclusterer";
import { MapPin } from "lucide-react";

import { GOOGLE_MAPS_API_KEY, GOOGLE_MAPS_MAP_ID } from "@/lib/googleMapsConfig";
import { classifyMotion, driveRouteAlternatives } from "@/lib/GoogleMapsService";
import { CATEGORY_MAP } from "@/lib/mapCategories";
import { addRecent } from "@/lib/mapRecentSearches";

import MapControls from "@/components/map/MapControls";
import NearbyPlacesDrawer from "@/components/map/NearbyPlacesDrawer";
import MeetingPointDialog from "@/components/map/MeetingPointDialog";
import PlaceSearchBox from "@/components/map/PlaceSearchBox";
import TopSearchChips from "@/components/map/TopSearchChips";
import RoutePanel from "@/components/map/RoutePanel";
import RouteOptionsDialog from "@/components/map/RouteOptionsDialog";
import TripBottomSheet from "@/components/map/TripBottomSheet";
import MemberBottomSheet from "@/components/map/MemberBottomSheet";
import InAppNavigation from "@/components/map/InAppNavigation";

/**
 * Google-Maps-style live trip map.
 *
 * Layout (Google Maps inspired):
 *   • Top:      search pill + horizontally-scrolling category chips
 *   • Left:     RoutePanel with primary + alternative routes, ETA, arrival
 *   • Right:    floating MapControls (search / nearby / meeting / traffic / recenter)
 *   • Bottom:   draggable TripBottomSheet (peek / half / full) with tabs
 *   • On tap:   MemberBottomSheet (rich stats + navigate/ping)
 *
 * Member markers rotate by heading, animate between GPS updates, cluster
 * when zoomed out, and change border colour based on motion.
 */
export default function GoogleLiveMap({
  trip, members = [], meetingPoints = [], notifications = [],
  selectedMember, onSelectMember, currentUserId, showAllRoutes,
  tripId,
}) {
  const center = useMemo(
    () => ({
      lat: (trip.start_lat + trip.dest_lat) / 2,
      lng: (trip.start_lng + trip.dest_lng) / 2,
    }),
    [trip.start_lat, trip.start_lng, trip.dest_lat, trip.dest_lng]
  );
  const destination = useMemo(
    () => ({ lat: trip.dest_lat, lng: trip.dest_lng, name: trip.destination }),
    [trip.dest_lat, trip.dest_lng, trip.destination]
  );

  const me = useMemo(() => members.find((m) => m.user_id === currentUserId), [members, currentUserId]);

  // UI state
  const [nearbyOpen, setNearbyOpen] = useState(false);
  const [nearbyPreset, setNearbyPreset] = useState(null);
  const [meetingOpen, setMeetingOpen] = useState(false);
  const [meetingPlace, setMeetingPlace] = useState(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [routeOptsOpen, setRouteOptsOpen] = useState(false);
  const [trafficOn, setTrafficOn] = useState(false);
  const [focusedPlace, setFocusedPlace] = useState(null);
  const [recenterKey, setRecenterKey] = useState(0);
  const [followMe, setFollowMe] = useState(false);
  const [memberSheetOpen, setMemberSheetOpen] = useState(false);

  // In-app navigation state (no external redirects)
  const [navTarget, setNavTarget] = useState(null);       // { lat, lng, name }
  const [navPath, setNavPath] = useState([]);             // polyline path (flattened steps)

  const startNavTo = (place) => {
    if (!place || place.lat == null || place.lng == null) return;
    if (!me?.location) {
      // No live GPS yet — seed from trip start so navigation still starts
      // with a straight-line synthetic step from the seeded origin.
      setNavTarget({ lat: place.lat, lng: place.lng, name: place.name || "Destination" });
    } else {
      setNavTarget({ lat: place.lat, lng: place.lng, name: place.name || "Destination" });
    }
    setMemberSheetOpen(false);
    setNearbyOpen(false);
  };
  const stopNav = () => { setNavTarget(null); setNavPath([]); setFollowMe(false); };

  // Route state
  const [travelMode, setTravelMode] = useState("DRIVING");
  const [avoid, setAvoid] = useState({ tolls: false, highways: false, ferries: false });
  const [routes, setRoutes] = useState([]);
  const [selectedRouteIdx, setSelectedRouteIdx] = useState(0);

  const nearbyCentre = useMemo(() => {
    if (me?.location) return { lat: me.location.lat, lng: me.location.lng };
    if (focusedPlace?.lat != null) return { lat: focusedPlace.lat, lng: focusedPlace.lng };
    return center;
  }, [me?.location?.lat, me?.location?.lng, focusedPlace, center]);

  // Fetch primary trip route(s) — RoutePanel handles UI, we mirror the state
  // for the polyline on the map.
  useEffect(() => {
    let cancelled = false;
    driveRouteAlternatives(
      { lat: trip.start_lat, lng: trip.start_lng },
      { lat: trip.dest_lat, lng: trip.dest_lng },
      { travelMode, avoid },
    ).then((rs) => {
      if (cancelled) return;
      setRoutes(rs || []);
      setSelectedRouteIdx(0);
    });
    return () => { cancelled = true; };
  }, [trip.start_lat, trip.start_lng, trip.dest_lat, trip.dest_lng, travelMode, JSON.stringify(avoid)]);

  // Handlers ------------------------------------------------------------
  const handleSelectMember = (m) => {
    onSelectMember?.(m);
    setMemberSheetOpen(!!m);
  };
  const handleChipPick = (categoryId) => {
    const cat = CATEGORY_MAP[categoryId];
    if (!cat) return;
    setNearbyPreset(cat);
    setNearbyOpen(true);
  };
  const handleSearchPick = (p) => {
    if (!p) return;
    addRecent(p);
    setFocusedPlace({ ...p, place_id: p.place_id || null });
  };

  return (
    <div className="relative w-full h-full overflow-hidden bg-neutral-100" data-testid="google-live-map">
      <APIProvider apiKey={GOOGLE_MAPS_API_KEY} libraries={["places", "routes", "geometry", "marker"]}>
        <GMap
          style={{ width: "100%", height: "100%" }}
          defaultCenter={center}
          defaultZoom={7}
          mapId={GOOGLE_MAPS_MAP_ID || undefined}
          gestureHandling="greedy"
          mapTypeControl={false}
          streetViewControl={false}
          fullscreenControl={false}
          disableDefaultUI={true}
        >
          <FitToBounds
            trip={trip}
            members={members}
            selectedMember={selectedMember}
            currentUserId={currentUserId}
            focusedPlace={focusedPlace}
            recenterKey={recenterKey}
            followMe={followMe}
            me={me}
          />

          <TrafficLayer enabled={trafficOn} />

          <FlagMarker
            position={{ lat: trip.start_lat, lng: trip.start_lng }}
            label="A" color="#0A0A0A"
            title={trip.start_location?.split(",")[0] || "Start"}
          />
          <FlagMarker
            position={{ lat: trip.dest_lat, lng: trip.dest_lng }}
            label="B" color="#FF3B30"
            title={trip.destination?.split(",")[0] || "Destination"}
          />

          {/* Draw all route alternatives (primary bold, others translucent) */}
          {routes.map((r, i) => (
            <RoutePathPolyline
              key={i}
              path={r.path}
              color={i === selectedRouteIdx ? "#002FA7" : "#8E8E93"}
              weight={i === selectedRouteIdx ? 6 : 4}
              opacity={i === selectedRouteIdx ? 0.9 : 0.4}
              zIndex={i === selectedRouteIdx ? 3 : 1}
              onClick={() => setSelectedRouteIdx(i)}
            />
          ))}

          {/* Optional peer-to-peer routes */}
          {showAllRoutes && me?.location && members
            .filter((m) => m.location && m.user_id !== currentUserId)
            .map((m) => (
              <RoutePolyline
                key={`mate-${m.user_id}`}
                from={{ lat: me.location.lat, lng: me.location.lng }}
                to={{ lat: m.location.lat, lng: m.location.lng }}
                color="#34C759" weight={3}
              />
            ))}

          {selectedMember?.location && selectedMember.user_id !== currentUserId && me?.location && (
            <RoutePolyline
              from={{ lat: me.location.lat, lng: me.location.lng }}
              to={{ lat: selectedMember.location.lat, lng: selectedMember.location.lng }}
              color="#FF3B30" weight={4}
            />
          )}

          <ClusteredMembers
            members={members.filter((m) => m.location)}
            selectedMember={selectedMember}
            currentUserId={currentUserId}
            onSelectMember={handleSelectMember}
          />

          {meetingPoints.map((p) => (
            <FlagMarker
              key={p.mp_id}
              position={{ lat: p.lat, lng: p.lng }}
              label={p.type === "ping" ? "📌" : "MP"}
              color={p.type === "ping" ? "#0891B2" : "#FFCC00"}
              title={p.name}
            />
          ))}

          {focusedPlace?.lat != null && (
            <AdvancedMarker position={{ lat: focusedPlace.lat, lng: focusedPlace.lng }} title={focusedPlace.name}>
              <div className="flex flex-col items-center" data-testid="focused-place-marker">
                <div className="px-2 py-1 rounded-md bg-[#FF9500] text-white text-[10px] font-bold shadow-lg">
                  {focusedPlace.name || "Selected"}
                </div>
                <MapPin className="w-6 h-6 text-[#FF9500] drop-shadow" fill="#FF9500" />
              </div>
            </AdvancedMarker>
          )}

          {/* In-app navigation polyline (blue, live-fed by turn-by-turn steps) */}
          {navPath.length > 1 && (
            <RoutePathPolyline
              path={navPath}
              color="#002FA7"
              weight={7}
              opacity={0.9}
              zIndex={10}
            />
          )}
        </GMap>
      </APIProvider>

      {/* Top chips */}
      <TopSearchChips
        onPick={handleChipPick}
        onOpenSearch={() => setSearchOpen(true)}
      />

      {/* Right controls */}
      <MapControls
        onOpenNearby={() => { setNearbyPreset(null); setNearbyOpen(true); }}
        onOpenMeetingPoint={() => { setMeetingPlace(null); setMeetingOpen(true); }}
        onOpenSearch={() => setSearchOpen(true)}
        onRecenter={() => setRecenterKey((k) => k + 1)}
        trafficOn={trafficOn}
        onToggleTraffic={() => setTrafficOn((v) => !v)}
      />

      {/* Bottom sheet */}
      <TripBottomSheet
        trip={trip}
        members={members}
        meetingPoints={meetingPoints}
        notifications={notifications}
        currentUserId={currentUserId}
        onSelectMember={handleSelectMember}
        onSelectMeetingPoint={(mp) => setFocusedPlace({ ...mp, place_id: null })}
        onOpenNearby={() => { setNearbyPreset(null); setNearbyOpen(true); }}
      />

      {/* Overlays */}
      <NearbyPlacesDrawer
        open={nearbyOpen}
        onOpenChange={setNearbyOpen}
        center={nearbyCentre}
        tripId={tripId}
        presetCategory={nearbyPreset}
        onFocusPlace={(p) => setFocusedPlace(p)}
        onSetMeetingPoint={(p) => { setMeetingPlace(p); setNearbyOpen(false); setMeetingOpen(true); }}
        onNavigate={(p) => startNavTo(p)}
      />

      <MeetingPointDialog
        open={meetingOpen}
        onOpenChange={setMeetingOpen}
        tripId={tripId}
        members={members}
        place={meetingPlace}
        onCreated={() => setMeetingPlace(null)}
      />

      <PlaceSearchBox
        open={searchOpen}
        onOpenChange={setSearchOpen}
        bias={{ lat: center.lat, lng: center.lng }}
        onPick={handleSearchPick}
      />

      <RouteOptionsDialog
        open={routeOptsOpen}
        onOpenChange={setRouteOptsOpen}
        travelMode={travelMode}
        avoid={avoid}
        onApply={({ travelMode: m, avoid: a }) => { setTravelMode(m); setAvoid(a); }}
      />

      <MemberBottomSheet
        open={memberSheetOpen && !!selectedMember}
        onOpenChange={(v) => { setMemberSheetOpen(v); if (!v) onSelectMember?.(null); }}
        member={selectedMember}
        meLocation={me?.location}
        destination={destination}
        tripId={tripId}
        isMe={selectedMember?.user_id === currentUserId}
        onNavigate={(m) => startNavTo({ lat: m.location.lat, lng: m.location.lng, name: m.name })}
      />

      {/* In-app turn-by-turn navigation (no external redirects) */}
      {navTarget && (
        <InAppNavigation
          target={navTarget}
          meLocation={me?.location || { lat: trip.start_lat, lng: trip.start_lng }}
          onExit={stopNav}
          onFollow={setFollowMe}
          onPathChange={setNavPath}
        />
      )}
    </div>
  );
}

/* -------------------- map helpers -------------------- */

function FitToBounds({ trip, members, selectedMember, currentUserId, focusedPlace, recenterKey, followMe, me }) {
  const map = useMap();
  useEffect(() => {
    if (!map || !window.google) return;
    if (focusedPlace?.lat != null) {
      map.panTo({ lat: focusedPlace.lat, lng: focusedPlace.lng });
      map.setZoom(Math.max(map.getZoom() || 12, 15));
      return;
    }
    if (followMe && me?.location) {
      map.panTo({ lat: me.location.lat, lng: me.location.lng });
      map.setZoom(Math.max(map.getZoom() || 14, 15));
      return;
    }
    const bounds = new window.google.maps.LatLngBounds();
    if (selectedMember?.location) {
      const meRef = members.find((m) => m.user_id === currentUserId);
      if (meRef?.location) bounds.extend(new window.google.maps.LatLng(meRef.location.lat, meRef.location.lng));
      bounds.extend(new window.google.maps.LatLng(selectedMember.location.lat, selectedMember.location.lng));
    } else {
      bounds.extend(new window.google.maps.LatLng(trip.start_lat, trip.start_lng));
      bounds.extend(new window.google.maps.LatLng(trip.dest_lat, trip.dest_lng));
      members.forEach((m) => {
        if (m.location) bounds.extend(new window.google.maps.LatLng(m.location.lat, m.location.lng));
      });
    }
    if (!bounds.isEmpty()) {
      map.fitBounds(bounds, { top: 120, right: 80, bottom: 200, left: 360 });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    map, trip.start_lat, trip.start_lng, trip.dest_lat, trip.dest_lng,
    selectedMember?.user_id, focusedPlace?.lat, focusedPlace?.lng, recenterKey, followMe,
  ]);
  return null;
}

function TrafficLayer({ enabled }) {
  const map = useMap();
  const layerRef = useRef(null);
  useEffect(() => {
    if (!map || !window.google?.maps?.TrafficLayer) return;
    if (enabled && !layerRef.current) {
      layerRef.current = new window.google.maps.TrafficLayer();
      layerRef.current.setMap(map);
    } else if (!enabled && layerRef.current) {
      layerRef.current.setMap(null);
      layerRef.current = null;
    }
  }, [enabled, map]);
  useEffect(() => () => { if (layerRef.current) layerRef.current.setMap(null); }, []);
  return null;
}

function FlagMarker({ position, label, color, title }) {
  return (
    <AdvancedMarker position={position} title={title}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
        <div style={{
          background: color, color: "white", fontSize: 11, fontWeight: 800,
          width: 22, height: 22, borderRadius: 11, display: "flex", alignItems: "center", justifyContent: "center",
          border: "2px solid white", boxShadow: "0 2px 8px rgba(0,0,0,0.35)", letterSpacing: 0,
        }}>{label}</div>
      </div>
    </AdvancedMarker>
  );
}

function ClusteredMembers({ members, selectedMember, currentUserId, onSelectMember }) {
  const map = useMap();
  const clustererRef = useRef(null);
  const markersRef = useRef([]);
  const prevLocationsRef = useRef(new window.Map());

  useEffect(() => {
    if (!map || !window.google?.maps?.marker?.AdvancedMarkerElement) return;

    for (const m of markersRef.current) { try { m.map = null; } catch { /* noop */ } }
    markersRef.current = [];
    if (clustererRef.current) clustererRef.current.clearMarkers();

    const markers = [];
    for (const member of members) {
      const initial = (member.name || "?").charAt(0).toUpperCase();
      const motion = member.status === "arrived" || member.status === "delayed"
        ? member.status
        : classifyMotion(member.location);
      const borderColor =
        motion === "arrived" ? "#34C759" :
        motion === "delayed" ? "#FF3B30" :
        motion === "moving" ? "#002FA7" :
        motion === "stopped" ? "#FF9500" :
        motion === "offline" ? "#8E8E93" : "#002FA7";
      const isSelected = selectedMember?.user_id === member.user_id;
      const size = isSelected ? 46 : 38;
      const heading = Number(member.location?.heading ?? 0);

      // Wrapper (rotates by heading) + avatar disc (counter-rotates so face stays upright)
      const wrap = document.createElement("div");
      wrap.style.cssText = `
        position: relative;
        width: ${size}px; height: ${size}px;
        display: flex; align-items: center; justify-content: center;
        transform: rotate(${heading}deg);
        transition: transform 0.4s ease;
      `;
      // triangular heading pointer
      if (motion === "moving" && heading !== 0) {
        const pointer = document.createElement("div");
        pointer.style.cssText = `
          position: absolute; top: -8px; left: 50%; transform: translateX(-50%);
          width: 0; height: 0; border-left: 6px solid transparent; border-right: 6px solid transparent;
          border-bottom: 10px solid ${borderColor};
        `;
        wrap.appendChild(pointer);
      }
      const disc = document.createElement("div");
      disc.style.cssText = `
        transform: rotate(${-heading}deg);
        background: white;
        border: ${isSelected ? 3 : 2}px solid ${borderColor};
        border-radius: 999px;
        width: ${size}px; height: ${size}px;
        display: flex; align-items: center; justify-content: center;
        font-weight: 700; font-size: 13px; color: ${borderColor};
        box-shadow: 0 4px 14px ${borderColor}55;
        cursor: pointer;
      `;
      if (member.picture) {
        const img = document.createElement("img");
        img.src = member.picture;
        img.style.cssText = "width:100%;height:100%;border-radius:999px;object-fit:cover;";
        disc.appendChild(img);
      } else {
        disc.textContent = initial;
      }
      const badge = document.createElement("div");
      badge.style.cssText = `
        position: absolute; bottom: -2px; right: -2px;
        width: 12px; height: 12px; border-radius: 999px;
        background: ${borderColor}; border: 2px solid white;
      `;
      disc.appendChild(badge);
      disc.setAttribute("data-testid", `member-marker-${member.user_id}`);
      wrap.appendChild(disc);

      const marker = new window.google.maps.marker.AdvancedMarkerElement({
        position: { lat: member.location.lat, lng: member.location.lng },
        content: wrap,
        title: member.name,
      });
      marker.addListener("click", () => onSelectMember?.(member));

      const prev = prevLocationsRef.current.get(member.user_id);
      if (prev && (prev.lat !== member.location.lat || prev.lng !== member.location.lng)) {
        animateMarker(marker, prev, member.location);
      }
      prevLocationsRef.current.set(member.user_id, { lat: member.location.lat, lng: member.location.lng });
      markers.push(marker);
    }
    markersRef.current = markers;

    if (!clustererRef.current) {
      clustererRef.current = new MarkerClusterer({ map, markers });
    } else {
      clustererRef.current.addMarkers(markers);
    }
  }, [map, members, selectedMember?.user_id, currentUserId, onSelectMember]);

  useEffect(() => () => {
    if (clustererRef.current) clustererRef.current.clearMarkers();
    for (const m of markersRef.current) { try { m.map = null; } catch { /* noop */ } }
  }, []);
  return null;
}

function animateMarker(marker, from, to, duration = 800) {
  const start = performance.now();
  const step = (now) => {
    const t = Math.min(1, (now - start) / duration);
    const lat = from.lat + (to.lat - from.lat) * t;
    const lng = from.lng + (to.lng - from.lng) * t;
    marker.position = { lat, lng };
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/**
 * Renders a Directions-fetched polyline (used for peer-to-peer routes).
 */
function RoutePolyline({ from, to, color = "#002FA7", weight = 4 }) {
  const map = useMap();
  const routesLib = useMapsLibrary("routes");
  useEffect(() => {
    if (!map || !routesLib || !from || !to) return;
    const directionsService = new routesLib.DirectionsService();
    let cancelled = false;
    let line = null;
    directionsService.route(
      { origin: from, destination: to, travelMode: routesLib.TravelMode.DRIVING },
      (result, status) => {
        if (cancelled) return;
        let path = [from, to];
        if (status === "OK" && result?.routes?.[0]?.overview_path) {
          path = result.routes[0].overview_path;
        }
        line = new window.google.maps.Polyline({
          path, strokeColor: color, strokeOpacity: 0.85, strokeWeight: weight, map,
        });
      }
    );
    return () => { cancelled = true; if (line) line.setMap(null); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, routesLib, from?.lat, from?.lng, to?.lat, to?.lng, color, weight]);
  return null;
}

/**
 * Renders an already-fetched overview_path (used for the main trip route
 * + alternatives from driveRouteAlternatives).
 */
function RoutePathPolyline({ path, color, weight, opacity, zIndex, onClick }) {
  const map = useMap();
  useEffect(() => {
    if (!map || !path?.length || !window.google) return;
    const line = new window.google.maps.Polyline({
      path,
      strokeColor: color,
      strokeOpacity: opacity ?? 0.85,
      strokeWeight: weight,
      zIndex,
      clickable: !!onClick,
      map,
    });
    const listener = onClick ? line.addListener("click", onClick) : null;
    return () => {
      if (listener) window.google.maps.event.removeListener(listener);
      line.setMap(null);
    };
  }, [map, path, color, weight, opacity, zIndex, onClick]);
  return null;
}
