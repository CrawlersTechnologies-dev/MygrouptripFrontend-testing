import { useEffect, useState } from "react";
import { Route as RouteIcon, Loader2, Settings2, Navigation, ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { driveRouteAlternatives, navigationLinks } from "@/lib/GoogleMapsService";

const AVOID_LABEL = { tolls: "Avoid tolls", highways: "No highways", ferries: "No ferries" };

/**
 * Google-Maps-style route card. Shows primary route + up to 2 alternatives.
 * Tap a row to switch the primary route (parent re-draws polyline).
 *
 * Props:
 *   trip: { start_lat, start_lng, dest_lat, dest_lng, destination }
 *   travelMode: "DRIVING" | "TWO_WHEELER" | "WALKING" | "BICYCLING"
 *   avoid: { tolls, highways, ferries }
 *   onSelectRoute(routeIndex): parent updates polyline
 *   onOpenOptions(): opens RouteOptionsDialog
 */
export default function RoutePanel({
  trip, travelMode, avoid, onSelectRoute, onOpenOptions, onStart, selectedIdx = 0,
}) {
  const [loading, setLoading] = useState(true);
  const [routes, setRoutes] = useState([]);
  const [collapsed, setCollapsed] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    driveRouteAlternatives(
      { lat: trip.start_lat, lng: trip.start_lng },
      { lat: trip.dest_lat, lng: trip.dest_lng },
      { travelMode, avoid },
    )
      .then((res) => {
        if (!cancelled) { setRoutes(res || []); setLoading(false); }
      })
      .catch(() => { if (!cancelled) { setRoutes([]); setLoading(false); } });
    return () => { cancelled = true; };
  }, [trip.start_lat, trip.start_lng, trip.dest_lat, trip.dest_lng, travelMode, JSON.stringify(avoid)]);

  const primary = routes[selectedIdx] || routes[0];
  const arrivalTime = primary?.duration_min != null
    ? new Date(Date.now() + (primary.duration_in_traffic_min || primary.duration_min) * 60_000)
    : null;

  return (
    <div
      className="absolute left-2 right-2 sm:left-3 sm:right-auto top-[172px] sm:top-[68px] z-[14] sm:w-[min(92vw,340px)] bg-white/95 backdrop-blur border border-neutral-200 rounded-md shadow-lg overflow-hidden"
      data-testid="route-panel"
    >
      <div className="p-3 border-b border-neutral-100 flex items-start gap-2">
        <RouteIcon className="w-5 h-5 text-[#002FA7] mt-0.5 shrink-0" />
        <div className="flex-1 min-w-0">
          <div className="text-[10px] uppercase tracking-widest text-neutral-500">Trip route</div>
          <div className="font-display font-bold text-neutral-900 truncate">
            {trip.destination?.split(",")[0] || "Destination"}
          </div>
          {primary && (
            <div className="flex items-baseline gap-2 mt-1">
              <span className="font-display text-lg font-black text-[#FF3B30]">
                {primary.duration_in_traffic_min || primary.duration_min} min
              </span>
              <span className="text-neutral-500 text-sm">·</span>
              <span className="text-sm font-medium text-neutral-700">{primary.distance_km} km</span>
            </div>
          )}
          {arrivalTime && (
            <div className="text-xs text-neutral-500 mt-0.5">
              Arrive by {arrivalTime.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
              {primary?.summary ? ` · via ${primary.summary}` : ""}
            </div>
          )}
        </div>
        <button
          onClick={() => setCollapsed((v) => !v)}
          className="text-neutral-400 hover:text-neutral-700"
          data-testid="route-panel-toggle"
          aria-label={collapsed ? "Expand" : "Collapse"}
        >
          {collapsed ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
        </button>
      </div>

      {!collapsed && (
        <>
          {/* Avoid pills */}
          {(avoid?.tolls || avoid?.highways || avoid?.ferries) && (
            <div className="px-3 pt-2 flex flex-wrap gap-1">
              {Object.entries(avoid).filter(([, v]) => v).map(([k]) => (
                <span key={k} className="text-[10px] px-2 py-0.5 rounded-full bg-neutral-100 text-neutral-600">
                  {AVOID_LABEL[k] || k}
                </span>
              ))}
            </div>
          )}

          {/* Alternatives */}
          <div className="max-h-56 overflow-y-auto">
            {loading && (
              <div className="p-3 text-sm text-neutral-500 flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" /> Finding best routes…
              </div>
            )}
            {!loading && routes.length === 0 && (
              <div className="p-3 text-sm text-neutral-500">No driving routes available.</div>
            )}
            {routes.map((r, i) => (
              <button
                key={i}
                onClick={() => onSelectRoute(i)}
                className={`w-full text-left px-3 py-2 hover:bg-neutral-50 flex items-center gap-3 border-t border-neutral-100 ${
                  i === selectedIdx ? "bg-[#002FA7]/5" : ""
                }`}
                data-testid={`route-alt-${i}`}
              >
                <div className="w-1 h-8 rounded" style={{ background: i === selectedIdx ? "#002FA7" : "#D4D4D8" }} />
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium truncate">
                    {r.summary || (i === 0 ? "Best route" : `Alternate ${i}`)}
                  </div>
                  <div className="text-xs text-neutral-500">
                    {r.duration_in_traffic_min || r.duration_min} min · {r.distance_km} km
                  </div>
                </div>
              </button>
            ))}
          </div>

          {/* Actions */}
          <div className="p-2 border-t border-neutral-100 flex items-center gap-2">
            <Button
              size="sm" variant="outline"
              className="h-9 flex-1"
              onClick={onOpenOptions}
              data-testid="route-options-btn"
            >
              <Settings2 className="w-3.5 h-3.5 mr-1.5" /> Options
            </Button>
            <button
              type="button"
              onClick={onStart}
              className="h-9 flex-1 rounded-md bg-[#002FA7] text-white text-sm font-medium flex items-center justify-center gap-1.5 hover:bg-[#001f6e]"
              data-testid="route-start-nav"
            >
              <Navigation className="w-3.5 h-3.5" /> Start
            </button>
          </div>
        </>
      )}
    </div>
  );
}
