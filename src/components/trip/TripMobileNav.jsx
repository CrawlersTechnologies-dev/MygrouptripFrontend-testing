import { Map as MapIcon, LayoutGrid } from "lucide-react";

/**
 * Mobile bottom nav for a trip page: Map / Features. On desktop this same
 * navigation lives in AppLayout's left sidebar (it swaps to trip nav when
 * the URL matches /user/trips/:tripId) — there is no separate desktop
 * sidebar component here.
 */
export default function TripMobileNav({ view, onSelectMap, onOpenFeatures }) {
  return (
    <nav className="md:hidden fixed bottom-0 left-0 w-full z-30 bg-card border-t border-neutral-200 flex" data-testid="trip-mobile-nav">
      <button
        type="button"
        onClick={onSelectMap}
        className={`flex-1 flex flex-col items-center gap-1 py-2.5 text-xs font-semibold ${view === "map" ? "text-[#002FA7]" : "text-muted-foreground"
          }`}
        data-testid="mobile-nav-map-btn"
      >
        <MapIcon className="w-5 h-5" />
        Map
      </button>
      <button
        type="button"
        onClick={onOpenFeatures}
        className={`flex-1 flex flex-col items-center gap-1 py-2.5 text-xs font-semibold ${view === "features" ? "text-[#002FA7]" : "text-muted-foreground"
          }`}
        data-testid="mobile-nav-features-btn"
      >
        <LayoutGrid className="w-5 h-5" />
        Features
      </button>
    </nav>
  );
}