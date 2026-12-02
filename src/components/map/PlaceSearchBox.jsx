import { useEffect, useRef, useState } from "react";
import { Search, X, MapPin, Loader2, Clock } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { googleAutocomplete, resolvePlace } from "@/lib/googlePlaces";
import { listRecent, addRecent, clearRecent } from "@/lib/mapRecentSearches";

/**
 * Full-screen search sheet — Google autocomplete, coordinate parsing,
 * plus a recent-searches list (localStorage).
 */
export default function PlaceSearchBox({ open, onOpenChange, bias, onPick }) {
  const [q, setQ] = useState("");
  const [predictions, setPredictions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [recent, setRecent] = useState([]);
  const inputRef = useRef(null);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 100);
      setRecent(listRecent());
    }
    if (!open) { setQ(""); setPredictions([]); }
  }, [open]);

  useEffect(() => {
    if (!q.trim()) { setPredictions([]); return; }
    const m = q.match(/^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/);
    if (m) {
      setPredictions([{ place_id: null, primary: `${m[1]}, ${m[2]}`, secondary: "Coordinates", coords: { lat: +m[1], lng: +m[2] } }]);
      return;
    }
    let cancelled = false;
    setLoading(true);
    const t = setTimeout(async () => {
      const res = await googleAutocomplete(q, 2, { biasLat: bias?.lat, biasLng: bias?.lng });
      if (!cancelled) { setPredictions(res); setLoading(false); }
    }, 250);
    return () => { cancelled = true; clearTimeout(t); setLoading(false); };
  }, [q, bias?.lat, bias?.lng]);

  const handlePick = async (p) => {
    let picked = null;
    if (p.coords) {
      picked = { ...p.coords, display_name: p.primary, name: p.primary, place_id: null };
    } else if (p.lat != null && p.lng != null) {
      picked = { ...p };
    } else if (p.place_id) {
      picked = await resolvePlace(p.place_id);
    }
    if (picked) { addRecent(picked); onPick(picked); }
    onOpenChange(false);
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="top" className="max-w-2xl mx-auto rounded-b-2xl p-0 border-border/80 bg-card shadow-2xl" data-testid="place-search-sheet">
        <SheetHeader className="p-4 border-b border-border/60 flex flex-row items-center justify-between">
          <SheetTitle className="font-display text-lg font-bold tracking-tight">Search Places</SheetTitle>
        </SheetHeader>
        <div className="p-4">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              ref={inputRef}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search address, city, landmark or coordinates (lat, lng)..."
              className="w-full pl-10 pr-10 py-3 rounded-xl border border-border/80 bg-muted/40 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:bg-card text-sm font-medium transition-all"
              data-testid="place-search-input"
            />
            {q && (
              <button
                type="button"
                onClick={() => setQ("")}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                aria-label="Clear search text"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="mt-3 max-h-[55vh] overflow-y-auto space-y-1 scroll-thin">
            {loading && (
              <div className="p-6 text-sm text-muted-foreground flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-primary" /> Searching places…
              </div>
            )}
            {!loading && predictions.length === 0 && q && (
              <div className="p-6 text-sm text-center text-muted-foreground">No places found matching &quot;{q}&quot;</div>
            )}
            {predictions.map((p, i) => (
              <button
                key={p.place_id || `coord-${i}`}
                type="button"
                onClick={() => handlePick(p)}
                className="w-full text-left px-3.5 py-3 rounded-xl hover:bg-muted/70 flex items-start gap-3 transition-colors border border-transparent hover:border-border/40 active:scale-[0.99]"
                data-testid={`place-search-result-${i}`}
              >
                <MapPin className="w-4 h-4 mt-0.5 text-primary shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="font-semibold text-sm text-foreground truncate">{p.primary}</div>
                  {p.secondary && <div className="text-xs text-muted-foreground truncate mt-0.5">{p.secondary}</div>}
                </div>
              </button>
            ))}

            {/* Recent searches (only when no query) */}
            {!q && recent.length > 0 && (
              <div className="mt-2 pt-2 border-t border-border/40">
                <div className="flex items-center justify-between px-3 py-1.5">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Recent Searches</span>
                  <button
                    type="button"
                    className="text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
                    onClick={() => { clearRecent(); setRecent([]); }}
                    data-testid="place-search-clear-recent"
                  >
                    Clear All
                  </button>
                </div>
                {recent.map((r, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => handlePick(r)}
                    className="w-full text-left px-3.5 py-2.5 rounded-xl hover:bg-muted/60 flex items-start gap-3 transition-colors"
                    data-testid={`place-search-recent-${i}`}
                  >
                    <Clock className="w-4 h-4 mt-0.5 text-muted-foreground shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="font-medium text-sm text-foreground truncate">{r.name}</div>
                      {r.address && <div className="text-xs text-muted-foreground truncate">{r.address}</div>}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
