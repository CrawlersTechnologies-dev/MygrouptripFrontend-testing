import { useEffect, useMemo, useState } from "react";
import * as LucideIcons from "lucide-react";
import { toast } from "sonner";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { NEARBY_CATEGORIES, RADIUS_OPTIONS } from "@/lib/mapCategories";
import {
  nearbySearch, placeDetails, driveRoute,
} from "@/lib/GoogleMapsService";
import { api, formatApiError } from "@/lib/api";
import {
  Star, MapPinned, Phone, Globe, Send, Loader2, ChevronRight,
  Navigation, X, ArrowLeft, Clock, Users,
} from "lucide-react";

/**
 * Nearby Places floating drawer.
 * Props:
 *  - open, onOpenChange
 *  - center { lat, lng }               centre to search around (usually "me" or map centre)
 *  - tripId                            for ping-to-group / meeting point
 *  - onFocusPlace(place)               parent centres map + drops a pin
 *  - onSetMeetingPoint(place)          opens meeting-point flow with pre-selected place
 */
export default function NearbyPlacesDrawer({
  open, onOpenChange, center, tripId, onFocusPlace, onSetMeetingPoint, onNavigate, presetCategory,
}) {
  const [category, setCategory] = useState(null);
  const [radius, setRadius] = useState(5000);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState(null); // detailed place
  const [details, setDetails] = useState(null);
  const [route, setRoute] = useState(null);

  useEffect(() => {
    if (!open) {
      setCategory(null); setResults([]); setSelected(null); setDetails(null); setRoute(null);
    } else if (presetCategory) {
      setCategory(presetCategory);
    }
  }, [open, presetCategory]);

  useEffect(() => {
    if (!category || !center) return;
    let cancelled = false;
    setLoading(true);
    nearbySearch({ lat: center.lat, lng: center.lng, category, radius })
      .then((r) => { if (!cancelled) setResults(r); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [category, radius, center?.lat, center?.lng]);

  const openDetails = async (p) => {
    setSelected(p);
    setDetails(null);
    setRoute(null);
    const [d, r] = await Promise.all([
      placeDetails(p.place_id),
      driveRoute(center, { lat: p.lat, lng: p.lng }),
    ]);
    setDetails(d);
    setRoute(r);
    onFocusPlace?.({ ...p, ...(d || {}) });
  };

  const pingToGroup = async (place) => {
    try {
      const photoUrl = place.photos?.[0] || place.photo || null;
      const address = place.address || place.vicinity || null;
      const mapUrl = `https://www.google.com/maps/search/?api=1&query=${place.lat},${place.lng}${place.place_id ? `&query_place_id=${place.place_id}` : ""}`;
      const text = `📌 ${place.name}\n${address || ""}\n${mapUrl}`;
      // 1. Post to chat (existing behaviour)
      await api.post(`/trips/${tripId}/chat`, { text });
      // 2. Persist as a "ping" meeting-point so it also shows on the map for everyone.
      //    Best-effort: chat notification is the primary user signal.
      try {
        await api.post(`/trips/${tripId}/meeting-points`, {
          name: place.name,
          type: "ping",
          lat: place.lat,
          lng: place.lng,
          address,
          photo_url: photoUrl,
        });
      } catch (mpErr) {
        // Non-blocking: pin didn't persist as MP, but chat message did.
        console.warn("Ping-to-Group MP save failed", mpErr);
      }
      toast.success("Pinged to group");
    } catch (err) {
      toast.error(formatApiError(err?.response?.data?.detail) || err.message);
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="p-0 w-full sm:max-w-md flex flex-col bg-card border-border/80 shadow-2xl" data-testid="nearby-drawer">
        <SheetHeader className="p-4 border-b border-border/60 flex-row items-center gap-2">
          {selected && (
            <Button size="icon" variant="ghost" onClick={() => setSelected(null)} data-testid="nearby-back-btn" className="mr-1 h-9 w-9 rounded-full">
              <ArrowLeft className="w-4 h-4" />
            </Button>
          )}
          <SheetTitle className="font-display text-lg font-bold tracking-tight flex-1">
            {selected ? selected.name : category ? category.label : "Nearby Places"}
          </SheetTitle>
        </SheetHeader>

        {/* Category grid */}
        {!category && (
          <div className="p-4 overflow-y-auto flex-1 scroll-thin" data-testid="nearby-categories">
            <div className="grid grid-cols-3 gap-2.5">
              {NEARBY_CATEGORIES.map((c) => {
                const Icon = LucideIcons[c.icon] || MapPinned;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setCategory(c)}
                    className="p-3.5 rounded-xl border border-border/60 hover:border-primary/50 hover:bg-primary/5 transition-all duration-200 flex flex-col items-center gap-2 active:scale-95 group"
                    data-testid={`nearby-cat-${c.id}`}
                  >
                    <div className="w-11 h-11 rounded-xl flex items-center justify-center transition-transform group-hover:scale-110 shadow-sm" style={{ background: `${c.color}18` }}>
                      <Icon className="w-5.5 h-5.5" style={{ color: c.color }} />
                    </div>
                    <div className="text-xs font-semibold text-center text-foreground group-hover:text-primary transition-colors">{c.label}</div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Results list */}
        {category && !selected && (
          <>
            <div className="px-4 py-2.5 border-b border-border/60 flex items-center gap-2 overflow-x-auto no-scrollbar" data-testid="nearby-radius-bar">
              <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground shrink-0">Radius</span>
              {RADIUS_OPTIONS.map((r) => (
                <button
                  key={r.value}
                  type="button"
                  onClick={() => setRadius(r.value)}
                  className={`text-xs font-semibold px-3 py-1 rounded-full shrink-0 transition-all ${
                    radius === r.value ? "bg-primary text-primary-foreground shadow-sm" : "bg-muted text-muted-foreground hover:bg-muted/80 hover:text-foreground"
                  }`}
                  data-testid={`nearby-radius-${r.value}`}
                >
                  {r.label}
                </button>
              ))}
            </div>
            <div className="p-3 overflow-y-auto flex-1 space-y-2 scroll-thin">
              {loading && (
                <div className="p-8 text-center text-sm text-muted-foreground flex flex-col items-center justify-center gap-3">
                  <Loader2 className="w-6 h-6 animate-spin text-primary" />
                  <span>Loading nearby {category.label.toLowerCase()}…</span>
                </div>
              )}
              {!loading && results.length === 0 && (
                <div className="p-8 text-center text-sm text-muted-foreground">No {category.label.toLowerCase()} found within {radius / 1000} km</div>
              )}
              {results.map((p) => (
                <button
                  key={p.place_id}
                  type="button"
                  onClick={() => openDetails(p)}
                  className="w-full text-left p-3 hover:bg-muted/60 rounded-xl flex gap-3 border border-border/40 hover:border-border/80 transition-all active:scale-[0.99] group"
                  data-testid={`nearby-result-${p.place_id}`}
                >
                  {p.photo ? (
                    <img src={p.photo} alt={p.name} className="w-16 h-16 rounded-lg object-cover shrink-0 shadow-sm" />
                  ) : (
                    <div className="w-16 h-16 rounded-lg bg-muted flex items-center justify-center shrink-0">
                      <MapPinned className="w-6 h-6 text-muted-foreground" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-sm text-foreground truncate group-hover:text-primary transition-colors">{p.name}</div>
                    <div className="text-xs text-muted-foreground truncate mt-0.5">{p.vicinity}</div>
                    <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                      {p.rating != null && (
                        <span className="flex items-center gap-1 text-xs">
                          <Star className="w-3 h-3 fill-[#FFB800] text-[#FFB800]" />
                          {p.rating.toFixed(1)}
                          {p.user_ratings_total && <span className="text-neutral-400">({p.user_ratings_total})</span>}
                        </span>
                      )}
                      {p.open_now === true && <Badge className="bg-[#34C759] text-white hover:bg-[#34C759] text-[10px] h-4">Open</Badge>}
                      {p.open_now === false && <Badge className="bg-[#FF3B30] text-white hover:bg-[#FF3B30] text-[10px] h-4">Closed</Badge>}
                      {p.distance_m != null && (
                        <span className="text-xs text-neutral-500">{p.distance_m < 1000 ? `${p.distance_m} m` : `${(p.distance_m / 1000).toFixed(1)} km`}</span>
                      )}
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-neutral-400 self-center" />
                </button>
              ))}
            </div>
          </>
        )}

        {/* Detail view */}
        {selected && (
          <div className="overflow-y-auto flex-1" data-testid="nearby-details">
            {details?.photos?.[0] ? (
              <img src={details.photos[0]} alt={selected.name} className="w-full h-48 object-cover" />
            ) : selected.photo ? (
              <img src={selected.photo} alt={selected.name} className="w-full h-48 object-cover" />
            ) : (
              <div className="h-40 bg-gradient-to-br from-neutral-100 to-neutral-200 flex items-center justify-center">
                <MapPinned className="w-10 h-10 text-neutral-400" />
              </div>
            )}
            <div className="p-4 space-y-3">
              <div>
                <h3 className="font-display text-xl font-bold tracking-tight">{selected.name}</h3>
                <div className="text-sm text-neutral-500 mt-1">{details?.address || selected.vicinity}</div>
                <div className="flex items-center gap-2 mt-2 flex-wrap">
                  {(details?.rating ?? selected.rating) != null && (
                    <span className="flex items-center gap-1 text-sm">
                      <Star className="w-4 h-4 fill-[#FFB800] text-[#FFB800]" />
                      {(details?.rating ?? selected.rating).toFixed(1)}
                      <span className="text-neutral-400 text-xs">({details?.user_ratings_total ?? selected.user_ratings_total ?? 0})</span>
                    </span>
                  )}
                  {details?.open_now === true && <Badge className="bg-[#34C759] text-white hover:bg-[#34C759]">Open now</Badge>}
                  {details?.open_now === false && <Badge className="bg-[#FF3B30] text-white hover:bg-[#FF3B30]">Closed</Badge>}
                </div>
              </div>

              {route && (
                <div className="rounded-md bg-[#002FA7]/5 border border-[#002FA7]/20 p-3 flex items-baseline gap-4" data-testid="nearby-route-info">
                  <div>
                    <div className="text-xs uppercase tracking-widest text-[#002FA7]">Distance</div>
                    <div className="font-display text-xl font-black">{route.distance_km} km</div>
                  </div>
                  <div>
                    <div className="text-xs uppercase tracking-widest text-[#002FA7]">ETA</div>
                    <div className="font-display text-xl font-black">
                      {route.duration_in_traffic_min || route.duration_min} min
                    </div>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                <Button
                  onClick={() => onSetMeetingPoint?.({ ...selected, ...(details || {}) })}
                  className="bg-[#FFCC00] hover:bg-[#e6b800] text-black h-11"
                  data-testid="nearby-meeting-btn"
                >
                  <Users className="w-4 h-4 mr-2" /> Meeting point
                </Button>
                <Button
                  onClick={() => pingToGroup({ ...selected, ...(details || {}) })}
                  className="bg-[#002FA7] hover:bg-[#001f6e] text-white h-11"
                  data-testid="nearby-ping-btn"
                >
                  <Send className="w-4 h-4 mr-2" /> Ping to group
                </Button>
              </div>

              <div className="grid grid-cols-1 gap-2">
                <Button
                  onClick={() => onNavigate?.({ ...selected, ...(details || {}) })}
                  className="bg-[#002FA7] hover:bg-[#001f6e] text-white h-11"
                  data-testid="nearby-navigate-btn"
                >
                  <Navigation className="w-4 h-4 mr-2" /> Navigate here
                </Button>
              </div>

              {details?.phone && (
                <a href={`tel:${details.phone}`} className="flex items-center gap-2 text-sm text-[#002FA7] hover:underline" data-testid="detail-phone">
                  <Phone className="w-4 h-4" /> {details.phone}
                </a>
              )}
              {details?.website && (
                <a href={details.website} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-sm text-[#002FA7] hover:underline truncate" data-testid="detail-website">
                  <Globe className="w-4 h-4 shrink-0" /> <span className="truncate">{details.website}</span>
                </a>
              )}

              {details?.weekday_text?.length > 0 && (
                <details className="text-sm">
                  <summary className="flex items-center gap-2 cursor-pointer text-neutral-700">
                    <Clock className="w-4 h-4" /> Opening hours
                  </summary>
                  <ul className="mt-2 pl-6 space-y-1 text-neutral-600 text-xs">
                    {details.weekday_text.map((line, i) => <li key={i}>{line}</li>)}
                  </ul>
                </details>
              )}

              {details?.reviews?.length > 0 && (
                <div className="pt-2 border-t border-neutral-100">
                  <div className="text-xs uppercase tracking-widest text-neutral-500 mb-2">Recent reviews</div>
                  <div className="space-y-3">
                    {details.reviews.map((r, i) => (
                      <div key={i} className="text-sm">
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{r.author}</span>
                          <span className="flex items-center text-xs">
                            <Star className="w-3 h-3 fill-[#FFB800] text-[#FFB800]" />
                            {r.rating}
                          </span>
                          <span className="text-xs text-neutral-400">· {r.time}</span>
                        </div>
                        <div className="text-xs text-neutral-600 line-clamp-3 mt-1">{r.text}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}

function NavBtn({ label, href, testId }) {
  return (
    <a
      href={href} target="_blank" rel="noreferrer"
      className="flex items-center justify-center gap-1 text-xs h-9 border border-neutral-200 rounded-md hover:bg-neutral-50"
      data-testid={testId}
    >
      <Navigation className="w-3 h-3" /> {label}
    </a>
  );
}
// eslint-disable-next-line no-unused-vars
const _unused_NavBtn = NavBtn;
