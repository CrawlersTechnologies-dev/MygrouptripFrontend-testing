import { useEffect, useMemo, useState } from "react";
import {
  X, Navigation, ArrowUp, RotateCw, Milestone,
  MapPin, ArrowUpRight, ArrowUpLeft, Loader2, CornerUpLeft, CornerUpRight,
} from "lucide-react";
import { getRouteSteps, distanceMeters } from "@/lib/GoogleMapsService";

/**
 * In-app turn-by-turn navigation overlay (Uber / Google-Maps style).
 * No external redirects — the same map canvas keeps rendering. This
 * component only owns the banner + step logic and reports its "current"
 * polyline path via the onPathChange callback so the parent map can draw it.
 *
 * Props:
 *   target      { lat, lng, name }
 *   meLocation  live GPS from parent (WS-fed)
 *   onExit()    parent tears down nav mode
 *   onFollow()  parent enables follow-me camera
 *   onPathChange(path[]) parent redraws blue nav polyline
 */
export default function InAppNavigation({ target, meLocation, onExit, onFollow, onPathChange }) {
  const [steps, setSteps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stepIdx, setStepIdx] = useState(0);
  const [arrived, setArrived] = useState(false);

  // Fetch turn-by-turn steps whenever the origin / target changes materially
  useEffect(() => {
    // Guard: if steps array is empty (getRouteSteps returned []), still
    // clear the loading state so the UI never gets stuck.
    if (!meLocation || !target) { setLoading(false); return; }
    let cancelled = false;
    setLoading(true);
    getRouteSteps(
      { lat: meLocation.lat, lng: meLocation.lng },
      { lat: target.lat, lng: target.lng },
    ).then((s) => {
      if (cancelled) return;
      setSteps(s || []);
      setStepIdx(0);
      setLoading(false);
      // Flatten paths for parent polyline
      const path = (s || []).flatMap((step) => step.path);
      onPathChange?.(path.length ? path : (
        meLocation && target ? [
          { lat: meLocation.lat, lng: meLocation.lng },
          { lat: target.lat, lng: target.lng },
        ] : []
      ));
    }).catch(() => {
      if (!cancelled) { setSteps([]); setLoading(false); }
    });
    onFollow?.(true);
    return () => { cancelled = true; onFollow?.(false); onPathChange?.([]); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target?.lat, target?.lng]);

  // Advance step + arrival detection as `me` moves
  useEffect(() => {
    if (!meLocation || !steps.length) return;
    const current = steps[stepIdx];
    if (!current) return;
    const dToStepEnd = distanceMeters(meLocation.lat, meLocation.lng, current.end.lat, current.end.lng) || 0;
    if (dToStepEnd < 40 && stepIdx < steps.length - 1) {
      setStepIdx((i) => i + 1);
    }
    if (target && distanceMeters(meLocation.lat, meLocation.lng, target.lat, target.lng) < 40) {
      setArrived(true);
    }
  }, [meLocation?.lat, meLocation?.lng, steps, stepIdx, target]);

  const totalRemainingKm = useMemo(() => {
    if (!steps.length) return null;
    const remaining = steps.slice(stepIdx).reduce((s, st) => s + st.distance_m, 0);
    return Math.round((remaining / 1000) * 10) / 10;
  }, [steps, stepIdx]);
  const totalRemainingMin = useMemo(() => {
    if (!steps.length) return null;
    return steps.slice(stepIdx).reduce((s, st) => s + (st.duration_min || 0), 0);
  }, [steps, stepIdx]);
  const arrivalTime = totalRemainingMin != null
    ? new Date(Date.now() + totalRemainingMin * 60_000) : null;

  const current = steps[stepIdx];
  const dToNextTurn = current && meLocation
    ? distanceMeters(meLocation.lat, meLocation.lng, current.end.lat, current.end.lng)
    : null;
  const ManeuverIcon = current ? maneuverIcon(current.maneuver) : Navigation;

  return (
    <>
      {/* Top navigation banner */}
      <div
        className="absolute top-3 left-1/2 -translate-x-1/2 z-[30] w-[min(96vw,720px)] rounded-2xl bg-primary text-primary-foreground shadow-2xl overflow-hidden backdrop-blur-md transition-all duration-300 border border-primary/20"
        data-testid="in-app-nav"
        role="region"
        aria-label="Navigation Directions"
      >
        <div className="flex items-center p-3.5 gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-primary-foreground/15 flex items-center justify-center shrink-0 shadow-inner">
            {loading ? <Loader2 className="w-6 h-6 animate-spin" /> : <ManeuverIcon className="w-7 h-7" />}
          </div>

          <div className="flex-1 min-w-0">
            {arrived ? (
              <div className="font-display font-black text-xl tracking-tight">You have arrived!</div>
            ) : loading ? (
              <div className="text-sm font-medium opacity-90">Calculating directions…</div>
            ) : current ? (
              <>
                {dToNextTurn != null && (
                  <div className="font-display text-2xl font-black leading-tight tracking-tight">
                    {dToNextTurn < 1000 ? `${Math.round(dToNextTurn)} m` : `${(dToNextTurn / 1000).toFixed(1)} km`}
                  </div>
                )}
                <div
                  className="text-xs sm:text-sm font-medium opacity-95 mt-0.5 line-clamp-2 leading-snug"
                  dangerouslySetInnerHTML={{ __html: sanitize(current.instruction) }}
                />
              </>
            ) : (
              <div className="text-sm font-medium opacity-90">No turn-by-turn steps</div>
            )}
          </div>

          <button
            type="button"
            onClick={onExit}
            className="w-10 h-10 rounded-xl bg-primary-foreground/15 hover:bg-primary-foreground/25 active:scale-95 flex items-center justify-center shrink-0 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-foreground"
            data-testid="in-app-nav-exit"
            aria-label="Exit in-app navigation"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Progress footer */}
        <div className="bg-black/25 px-4 py-2 flex items-center justify-between text-xs font-semibold backdrop-blur-sm border-t border-primary-foreground/10">
          <div className="flex items-center gap-2 truncate max-w-[50%]">
            <MapPin className="w-3.5 h-3.5 text-primary-foreground/80 shrink-0" />
            <span className="truncate">{target?.name || "Destination"}</span>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            {totalRemainingKm != null && <span>{totalRemainingKm} km</span>}
            {totalRemainingMin != null && <span>{totalRemainingMin} min</span>}
            {arrivalTime && (
              <span className="opacity-90">{arrivalTime.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

function maneuverIcon(m) {
  if (!m) return ArrowUp;
  if (m.includes("left"))  return m.includes("slight") ? ArrowUpLeft : CornerUpLeft;
  if (m.includes("right")) return m.includes("slight") ? ArrowUpRight : CornerUpRight;
  if (m.includes("roundabout")) return RotateCw;
  if (m.includes("straight")) return ArrowUp;
  if (m.includes("uturn")) return RotateCw;
  return Milestone;
}

// Google returns HTML for instructions ("Turn <b>left</b> onto <b>MG Road</b>").
// B10: rebuild the markup from scratch so only bare <b>/<i>/<br>/<div> survive, with
// no attributes (the old regex let `<b onmouseover=...>` through) and all text escaped.
const ALLOWED_TAGS = new Set(["B", "I", "BR", "DIV"]);
function escapeHtml(text) {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function sanitize(html) {
  if (!html) return "";
  if (typeof DOMParser === "undefined") return escapeHtml(String(html).replace(/<[^>]*>/g, ""));
  const doc = new DOMParser().parseFromString(String(html), "text/html");
  const walk = (node) => {
    let out = "";
    node.childNodes.forEach((child) => {
      if (child.nodeType === 3) out += escapeHtml(child.textContent || "");
      else if (child.nodeType === 1) {
        const tag = child.tagName;
        if (tag === "BR") out += "<br>";
        else if (ALLOWED_TAGS.has(tag)) out += `<${tag.toLowerCase()}>${walk(child)}</${tag.toLowerCase()}>`;
        else if (tag !== "SCRIPT" && tag !== "STYLE") out += walk(child);
      }
    });
    return out;
  };
  return walk(doc.body);
}
