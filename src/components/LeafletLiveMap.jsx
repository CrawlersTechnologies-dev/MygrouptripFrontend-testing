import { useEffect, useMemo, useRef, useState, Fragment } from "react";
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from "react-leaflet";
import { Link } from "react-router-dom";
import { Maximize, Minimize, Navigation, Crosshair, Loader2, Route as RouteIcon, Maximize2 } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import L from "leaflet";

function isValidLatLng(lat, lng) {
  const nLat = Number(lat);
  const nLng = Number(lng);
  return !isNaN(nLat) && !isNaN(nLng) && nLat >= -90 && nLat <= 90 && nLng >= -180 && nLng <= 180;
}

function validNum(val, fallback = 0) {
  const n = Number(val);
  return isNaN(n) ? fallback : n;
}

function haversineKm(lat1, lon1, lat2, lon2) {
  const nLat1 = Number(lat1);
  const nLon1 = Number(lon1);
  const nLat2 = Number(lat2);
  const nLon2 = Number(lon2);
  if (!isValidLatLng(nLat1, nLon1) || !isValidLatLng(nLat2, nLon2)) return null;
  const R = 6371;
  const dLat = (nLat2 - nLat1) * (Math.PI / 180);
  const dLon = (nLon2 - nLon1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(nLat1 * (Math.PI / 180)) * Math.cos(nLat2 * (Math.PI / 180)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

function getStaleStatus(ts) {
  if (!ts) return "LIVE";
  const ageMs = Date.now() - new Date(ts).getTime();
  if (isNaN(ageMs)) return "LIVE";
  if (ageMs < 120_000) return "LIVE"; // < 2 min
  if (ageMs < 600_000) return "STALE"; // 2 - 10 min
  return "OFFLINE";
}

function extractLocation(m) {
  if (!m) return null;
  if (m.location && isValidLatLng(m.location.lat, m.location.lng)) {
    return { lat: Number(m.location.lat), lng: Number(m.location.lng), ts: m.location.ts };
  }
  if (isValidLatLng(m.lat, m.lng)) {
    return { lat: Number(m.lat), lng: Number(m.lng), ts: m.ts || m.updated_at };
  }
  if (isValidLatLng(m.latitude, m.longitude)) {
    return { lat: Number(m.latitude), lng: Number(m.longitude), ts: m.ts || m.updated_at };
  }
  return null;
}

const memberIcon = (name, picture, isCurrentUser, status, selected) => {
  const initials = (name || "?").trim().charAt(0).toUpperCase();
  const avatarHtml = picture
    ? `<img src="${picture}" style="width:100%;height:100%;border-radius:9999px;object-fit:cover;display:block;" onerror="this.style.display='none';if(this.nextElementSibling)this.nextElementSibling.style.display='flex';" /><div style="display:none;width:100%;height:100%;border-radius:9999px;align-items:center;justify-content:center;font-weight:800;font-size:13px;background:${isCurrentUser ? "#002FA7" : "#1E293B"};color:white;">${initials}</div>`
    : `<div style="width:100%;height:100%;border-radius:9999px;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:13px;background:${isCurrentUser ? "#002FA7" : "#1E293B"};color:white;">${initials}</div>`;

  const borderStyle = isCurrentUser
    ? "border:3px solid #002FA7;box-shadow:0 0 0 4px rgba(0,47,167,0.35), 0 4px 12px rgba(0,0,0,0.3);transform:scale(1.15);"
    : "border:2.5px solid white;box-shadow:0 3px 10px rgba(0,0,0,0.3);";

  const firstName = (name || "Member").split(" ")[0];
  const badgeHtml = isCurrentUser
    ? `<div style="position:absolute;bottom:-9px;left:50%;transform:translateX(-50%);background:#002FA7;color:white;font-size:9px;font-weight:900;padding:1px 6px;border-radius:4px;letter-spacing:0.05em;white-space:nowrap;box-shadow:0 2px 6px rgba(0,0,0,0.4);z-index:10;">YOU</div>`
    : `<div style="position:absolute;bottom:-9px;left:50%;transform:translateX(-50%);background:rgba(15,23,42,0.9);color:white;font-size:9px;font-weight:700;padding:1px 5px;border-radius:4px;white-space:nowrap;max-width:60px;overflow:hidden;text-overflow:ellipsis;box-shadow:0 1px 4px rgba(0,0,0,0.3);z-index:10;">${firstName}</div>`;

  return L.divIcon({
    html: `<div style="position:relative;width:44px;height:44px;display:flex;align-items:center;justify-content:center;"><div style="width:38px;height:38px;border-radius:9999px;overflow:hidden;background:#1E293B;${borderStyle}">${avatarHtml}</div>${badgeHtml}</div>`,
    className: "mgt-custom-avatar-marker",
    iconSize: [44, 44],
    iconAnchor: [22, 22],
  });
};

const distanceIcon = (distKm) =>
  L.divIcon({
    html: `<div style="background:#002FA7;color:white;font-size:10px;font-weight:800;padding:2px 7px;border-radius:12px;border:1.5px solid white;box-shadow:0 2px 6px rgba(0,0,0,0.35);white-space:nowrap;">📏 ${distKm} km</div>`,
    className: "mgt-custom-distance-badge",
    iconSize: [64, 20],
    iconAnchor: [32, 10],
  });

const flagIcon = (color, label) =>
  L.divIcon({
    html: `<div style="display:flex;flex-direction:column;align-items:center"><div style="background:${color};color:white;font-size:10px;font-weight:700;padding:2px 6px;border-radius:4px;margin-bottom:2px;letter-spacing:0.1em">${label}</div><div style="width:16px;height:16px;background:${color};border:2px solid white;border-radius:999px;box-shadow:0 2px 8px rgba(0,0,0,0.3)"></div></div>`,
    className: "",
    iconSize: [40, 32],
    iconAnchor: [20, 32],
  });

// Smooth Google-Maps-like fit with NaN safety
function SmartFit({ focusPoints, allTight, allMembersLatLng }) {
  const map = useMap();
  useEffect(() => {
    const validPts = (focusPoints || []).filter(
      (pt) => Array.isArray(pt) && pt.length >= 2 && isValidLatLng(pt[0], pt[1])
    );
    if (!validPts.length) return;
    try {
      const bounds = L.latLngBounds(validPts);
      let tight = false;
      if (allTight && allMembersLatLng && allMembersLatLng.length >= 2) {
        const validMem = allMembersLatLng.filter(
          (pt) => Array.isArray(pt) && pt.length >= 2 && isValidLatLng(pt[0], pt[1])
        );
        if (validMem.length >= 2) {
          bounds.extend(L.latLngBounds(validMem));
          tight = true;
        }
      }
      map.fitBounds(bounds, {
        padding: tight ? [60, 60] : [80, 80],
        maxZoom: tight ? 15 : 12,
        animate: true,
      });
    } catch { }
  }, [map, focusPoints, allTight, allMembersLatLng]);
  return null;
}

function InvalidateOnMount() {
  const map = useMap();
  useEffect(() => {
    const fix = () => map.invalidateSize();
    const t1 = setTimeout(fix, 0);
    const t2 = setTimeout(fix, 150);
    const t3 = setTimeout(fix, 500);
    window.addEventListener("resize", fix);
    let ro;
    const container = map.getContainer();
    if (typeof ResizeObserver !== "undefined" && container) {
      ro = new ResizeObserver(fix);
      ro.observe(container);
    }
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      window.removeEventListener("resize", fix);
      if (ro) ro.disconnect();
    };
  }, [map]);
  return null;
}

// OSRM road-route polyline with NaN guard
function RoadRoute({ from, to, color = "#002FA7", weight = 4 }) {
  const [coords, setCoords] = useState([]);
  useEffect(() => {
    let cancelled = false;
    if (!isValidLatLng(from?.[0], from?.[1]) || !isValidLatLng(to?.[0], to?.[1])) return;
    (async () => {
      try {
        const res = await fetch(
          `https://router.project-osrm.org/route/v1/driving/${from[1]},${from[0]};${to[1]},${to[0]}?overview=full&geometries=geojson`
        );
        const data = await res.json();
        if (cancelled) return;
        const pts = data.routes?.[0]?.geometry?.coordinates;
        if (pts && pts.length > 0) {
          const validRaw = pts
            .map((c) => [c[1], c[0]])
            .filter((pt) => isValidLatLng(pt[0], pt[1]));
          setCoords(validRaw);
        }
      } catch { }
    })();
    return () => {
      cancelled = true;
    };
  }, [from?.[0], from?.[1], to?.[0], to?.[1]]);
  if (!coords.length) return null;
  return <Polyline positions={coords} pathOptions={{ color, weight, opacity: 0.85 }} />;
}

function MapRefSetter({ setMap }) {
  const map = useMap();
  useEffect(() => {
    setMap(map);
  }, [map, setMap]);
  return null;
}

export default function LiveMap({
  trip = {},
  tripId,
  members = [],
  meetingPoints = [],
  selectedMember,
  onSelectMember,
  currentUserId,
  showAllRoutes,
  onToggleShowAllRoutes,
  sharing,
  onStartSharing,
  onStopSharing,
  notGoing,
  fullScreenUrl,
}) {
  const [mapStyle, setMapStyle] = useState("street");
  const mapWrapperRef = useRef(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [mapInstance, setMapInstance] = useState(null);
  const [locating, setLocating] = useState(false);

  const me = members.find((m) => m.user_id === currentUserId);

  const handleLocateMe = () => {
    const meLoc = me?.location;
    if (meLoc && isValidLatLng(meLoc.lat, meLoc.lng) && mapInstance) {
      mapInstance.flyTo([Number(meLoc.lat), Number(meLoc.lng)], 16, { duration: 1.2 });
      toast.success("Centered on your live location");
      return;
    }
    if (!navigator.geolocation) {
      toast.error("Geolocation is not supported by your browser");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const { latitude, longitude } = pos.coords;
        if (isValidLatLng(latitude, longitude) && mapInstance) {
          mapInstance.flyTo([latitude, longitude], 16, { duration: 1.2 });
          toast.success("Centered on your current GPS location");
        } else {
          toast.error("Invalid coordinates received");
        }
      },
      (err) => {
        setLocating(false);
        toast.error("Unable to retrieve location: " + err.message);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const startLat = validNum(trip?.start_lat, 20.5937);
  const startLng = validNum(trip?.start_lng, 78.9629);
  const destLat = validNum(trip?.dest_lat, 20.5937);
  const destLng = validNum(trip?.dest_lng, 78.9629);

  const center = useMemo(
    () => [(startLat + destLat) / 2, (startLng + destLng) / 2],
    [startLat, startLng, destLat, destLng]
  );

  const validMembers = useMemo(() => {
    return (members || [])
      .map((m) => {
        const loc = extractLocation(m);
        if (!loc) return null;
        return {
          ...m,
          user_id: m.user_id || m.userId || m.id,
          name: m.name || m.user?.name || "Member",
          picture: m.picture || m.avatar_url || m.user?.picture || m.user?.avatar_url,
          location: loc,
        };
      })
      .filter(Boolean);
  }, [members]);

  const allMembersLatLng = useMemo(
    () => validMembers.map((m) => [Number(m.location.lat), Number(m.location.lng)]),
    [validMembers]
  );

  const focusPoints = useMemo(() => {
    const meLoc =
      me?.location && isValidLatLng(me.location.lat, me.location.lng)
        ? [Number(me.location.lat), Number(me.location.lng)]
        : null;
    const selLoc =
      selectedMember?.location && isValidLatLng(selectedMember.location.lat, selectedMember.location.lng)
        ? [Number(selectedMember.location.lat), Number(selectedMember.location.lng)]
        : null;

    if (meLoc && selLoc) {
      return [meLoc, selLoc];
    }
    const pts = [[startLat, startLng], [destLat, destLng], ...allMembersLatLng].filter((pt) =>
      isValidLatLng(pt[0], pt[1])
    );
    return pts.length > 0 ? pts : [[20.5937, 78.9629]];
  }, [startLat, startLng, destLat, destLng, me, selectedMember, allMembersLatLng]);

  const toggleFullscreen = async () => {
    const element = mapWrapperRef.current;
    if (!element) return;
    if (document.fullscreenEnabled && element.requestFullscreen) {
      if (!document.fullscreenElement) {
        await element.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } else {
      setIsFullscreen(!isFullscreen);
    }
  };

  return (
    <div
      className={`${isFullscreen ? "fixed inset-0 z-[40] bg-background" : "relative w-full h-full overflow-hidden"}`}
      data-testid="live-map"
      ref={mapWrapperRef}
    >
      <MapContainer
        center={center}
        zoom={7}
        className="w-full h-full"
        style={{ height: "100%", width: "100%" }}
        scrollWheelZoom={true}
        preferCanvas={true}
        zoomSnap={0.25}
        zoomDelta={0.5}
        wheelPxPerZoomLevel={120}
        wheelDebounceTime={20}
        zoomAnimation={true}
        fadeAnimation={true}
        markerZoomAnimation={true}
        inertia={true}
        inertiaDeceleration={3000}
        worldCopyJump={true}
        data-testid="live-map"
      >
        <InvalidateOnMount />
        <TileLayer
          key={mapStyle}
          attribution={
            mapStyle === "satellite"
              ? "&copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics"
              : '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          }
          url={
            mapStyle === "satellite"
              ? "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
              : "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          }
          subdomains={mapStyle === "satellite" ? [""] : ["a", "b", "c"]}
          maxZoom={19}
        />
        {mapStyle === "satellite" && (
          <TileLayer
            url="https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Reference_Overlay/MapServer/tile/{z}/{y}/{x}"
            attribution="&copy; Esri"
            maxZoom={19}
            zIndex={2}
          />
        )}
        <SmartFit focusPoints={focusPoints} allTight={!selectedMember} allMembersLatLng={allMembersLatLng} />

        {/* Trip start/dest flags */}
        {isValidLatLng(startLat, startLng) && (
          <Marker position={[startLat, startLng]} icon={flagIcon("#0A0A0A", "START")}>
            <Popup>{(trip?.start_location || "Start").split(",")[0]}</Popup>
          </Marker>
        )}
        {isValidLatLng(destLat, destLng) && (
          <Marker position={[destLat, destLng]} icon={flagIcon("#FF3B30", "DEST")}>
            <Popup>{(trip?.destination || "Destination").split(",")[0]}</Popup>
          </Marker>
        )}

        {/* Main trip route */}
        {isValidLatLng(startLat, startLng) && isValidLatLng(destLat, destLng) && (
          <RoadRoute from={[startLat, startLng]} to={[destLat, destLng]} color="#002FA7" weight={3} />
        )}

        {/* Selected member route */}
        {selectedMember?.location &&
          me?.location &&
          selectedMember.user_id !== currentUserId &&
          isValidLatLng(me.location.lat, me.location.lng) &&
          isValidLatLng(selectedMember.location.lat, selectedMember.location.lng) && (
            <RoadRoute
              from={[Number(me.location.lat), Number(me.location.lng)]}
              to={[Number(selectedMember.location.lat), Number(selectedMember.location.lng)]}
              color="#FF3B30"
              weight={5}
            />
          )}

        {/* All-pairs routes & distance badges */}
        {showAllRoutes &&
          me?.location &&
          isValidLatLng(me.location.lat, me.location.lng) &&
          validMembers
            .filter((m) => m.user_id !== currentUserId)
            .map((m) => {
              const dKm = haversineKm(me.location.lat, me.location.lng, m.location.lat, m.location.lng);
              const midLat = (Number(me.location.lat) + Number(m.location.lat)) / 2;
              const midLng = (Number(me.location.lng) + Number(m.location.lng)) / 2;
              return (
                <Fragment key={`r-${m.user_id}`}>
                  <RoadRoute
                    from={[Number(me.location.lat), Number(me.location.lng)]}
                    to={[Number(m.location.lat), Number(m.location.lng)]}
                    color="#002FA7"
                    weight={3}
                  />
                  {dKm != null && <Marker position={[midLat, midLng]} icon={distanceIcon(dKm)} />}
                </Fragment>
              );
            })}

        {/* Member markers */}
        {validMembers.map((m) => {
          const distKm =
            me?.location && m.user_id !== currentUserId
              ? haversineKm(me.location.lat, me.location.lng, m.location.lat, m.location.lng)
              : null;
          const freshness = getStaleStatus(m.location?.ts || m.updated_at);
          return (
            <Marker
              key={m.user_id}
              position={[Number(m.location.lat), Number(m.location.lng)]}
              icon={memberIcon(
                m.name,
                m.picture || m.avatar_url,
                m.user_id === currentUserId,
                m.status,
                selectedMember?.user_id === m.user_id
              )}
              eventHandlers={{ click: () => onSelectMember?.(m) }}
            >
              <Popup>
                <div className="font-display font-bold tracking-tight text-base flex items-center justify-between gap-2">
                  <span>{m.name}{m.user_id === currentUserId ? " (you)" : ""}</span>
                  <span className={`text-[10px] px-1.5 py-0.5 rounded font-semibold text-white ${freshness === "LIVE" ? "bg-[#34C759]" : freshness === "STALE" ? "bg-[#FF9500]" : "bg-neutral-500"
                    }`}>{freshness}</span>
                </div>
                {distKm != null && (
                  <div className="text-xs font-semibold text-[#002FA7] mt-1">📍 {distKm} km away from you</div>
                )}
                <div className="text-xs text-muted-foreground mt-0.5">Status: {m.status || "on_route"}</div>
                {m.vehicle_type && <div className="text-xs">Vehicle: {m.vehicle_type}</div>}
                {m.distance_remaining != null && (
                  <div className="text-xs">{m.distance_remaining} km to destination</div>
                )}
                {m.eta_minutes != null && <div className="text-xs">ETA: {m.eta_minutes} min</div>}
              </Popup>
            </Marker>
          );
        })}

        {/* Meeting points */}
        {(meetingPoints || [])
          .filter((p) => isValidLatLng(p.lat, p.lng))
          .map((p) => (
            <Marker
              key={p.mp_id}
              position={[Number(p.lat), Number(p.lng)]}
              icon={flagIcon("#FFCC00", (p.type || "POINT").toUpperCase())}
            >
              <Popup>📍 {p.name}</Popup>
            </Marker>
          ))}
        <MapRefSetter setMap={setMapInstance} />
      </MapContainer>

      {/* Top Bar: Full-screen button + Street/Satellite style toggle + Status Pill */}
      <div className="absolute top-3 left-[100px] right-3 z-[500] pointer-events-auto flex items-center justify-between gap-2" data-testid="unified-map-toolbar">
        {/* Left Controls: Full-screen button + Street/Satellite style toggle */}
        <div className="flex items-center gap-2">
          {/* {fullScreenUrl && (
            <Link
              to={fullScreenUrl}
              className="glass rounded-xl px-3 py-1.5 flex items-center gap-2 text-xs font-semibold hover:bg-white/95 shadow-md text-foreground"
              data-testid="fullmap-open-btn"
            >
              <Maximize2 className="w-3.5 h-3.5 text-[#002FA7]" /> Full-screen map
            </Link>
          )} */}
          <div
            className="glass rounded-xl p-0.5 flex gap-0.5 text-xs shadow-md"
            data-testid="map-style-toggle"
          >
            <button
              type="button"
              onClick={() => setMapStyle("street")}
              className={`px-2.5 py-1 rounded-lg font-semibold transition-all ${mapStyle === "street" ? "bg-[#002FA7] text-white shadow-xs" : "text-foreground hover:bg-muted"
                }`}
              data-testid="map-style-street"
            >
              Street
            </button>
            <button
              type="button"
              onClick={() => setMapStyle("satellite")}
              className={`px-2.5 py-1 rounded-lg font-semibold transition-all ${mapStyle === "satellite" ? "bg-[#002FA7] text-white shadow-xs" : "text-foreground hover:bg-muted"
                }`}
              data-testid="map-style-satellite"
            >
              Satellite
            </button>
          </div>
        </div>

        {/* Live Status Pill */}
        <div className="hidden sm:flex glass px-3 py-1.5 rounded-xl text-xs font-semibold text-foreground border border-border/50 shadow-md items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#34C759] animate-pulse" />
          <span>{validMembers.length}/{members.length} sharing</span>
        </div>
      </div>

      {/* Bottom Right Floating Controls Stack (Icon-only with active color highlights) */}
      <div className="absolute bottom-4 right-3 z-[500] pointer-events-auto flex flex-col items-end gap-2" data-testid="map-floating-controls-stack">
        {/* Share GPS Toggle Icon */}
        {onStartSharing && (
          <button
            type="button"
            onClick={() => (sharing ? onStopSharing?.() : onStartSharing?.())}
            disabled={notGoing}
            title={sharing ? "Location Sharing Active — Click to Stop" : "Click to Share Location"}
            className={`p-2.5 rounded-xl shadow-lg border flex items-center justify-center transition-all ${sharing
              ? "bg-emerald-600 text-white border-emerald-500 shadow-emerald-600/30 scale-105"
              : "bg-card hover:bg-muted text-muted-foreground border-border/80"
              }`}
            data-testid="map-share-toggle"
          >
            <Crosshair className={`h-5 w-5 ${sharing ? "animate-pulse text-white" : "text-muted-foreground"}`} />
          </button>
        )}

        {/* Show Distances & Routes Toggle Icon */}
        {onToggleShowAllRoutes && (
          <button
            type="button"
            onClick={() => onToggleShowAllRoutes?.(!showAllRoutes)}
            title={showAllRoutes ? "Member Distances Active — Click to Hide" : "Click to Show Member Distances & Routes"}
            className={`p-2.5 rounded-xl shadow-lg border flex items-center justify-center transition-all ${showAllRoutes
              ? "bg-[#002FA7] text-white border-[#002FA7] shadow-blue-600/30 scale-105"
              : "bg-card hover:bg-muted text-muted-foreground border-border/80"
              }`}
            data-testid="all-routes-switch"
          >
            <RouteIcon className={`h-5 w-5 ${showAllRoutes ? "text-white" : "text-muted-foreground"}`} />
          </button>
        )}

        {/* Current Location Fly-To Button */}
        <button
          type="button"
          onClick={handleLocateMe}
          title="Show My Current Location"
          className="bg-card p-2.5 rounded-xl shadow-lg border border-border/80 hover:bg-muted text-foreground flex items-center justify-center transition-all group"
          data-testid="locate-me-btn"
        >
          {locating ? (
            <Loader2 className="h-5 w-5 text-primary animate-spin" />
          ) : (
            <Navigation className="h-5 w-5 text-[#002FA7] group-hover:scale-110 transition-transform fill-[#002FA7]/20" />
          )}
        </button>

        {/* Fullscreen Toggle Button */}
        <button
          type="button"
          onClick={toggleFullscreen}
          title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
          className="bg-card p-2.5 rounded-xl shadow-lg border border-border/80 hover:bg-muted text-foreground flex items-center justify-center transition-all"
        >
          {isFullscreen ? <Minimize className="h-5 w-5" /> : <Maximize className="h-5 w-5" />}
        </button>
      </div>
    </div>
  );
}
