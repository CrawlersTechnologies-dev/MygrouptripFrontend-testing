import { useRef, useEffect } from "react";
import * as LucideIcons from "lucide-react";
import { TOP_CHIPS } from "@/lib/mapCategories";

/**
 * Horizontally scrollable Google-Maps-style category chips at the top of the map.
 * One tap opens the Nearby drawer already scoped to that category.
 */
export default function TopSearchChips({ onPick, onOpenSearch, activeCategoryId }) {
  const scrollerRef = useRef(null);

  return (
    <div className="absolute top-3 left-1/2 -translate-x-1/2 z-[15] w-[min(96vw,880px)] px-1" data-testid="map-top-chips">
      <div className="flex items-center gap-2">
        {/* Search pill (mimics Google Maps' search bar on top-left) */}
        <button
          type="button"
          onClick={onOpenSearch}
          className="flex items-center gap-2 h-11 px-4 rounded-full shadow-lg bg-card/90 backdrop-blur-md hover:bg-muted/80 border border-border/60 text-sm font-medium text-foreground shrink-0 transition-all duration-200 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          data-testid="map-top-search"
          aria-label="Search places on map"
        >
          <LucideIcons.Search className="w-4 h-4 text-primary shrink-0" />
          <span className="hidden sm:inline font-medium">Search places</span>
        </button>

        {/* Category chips — scroll horizontally on overflow */}
        <div
          ref={scrollerRef}
          className="flex items-center gap-2 overflow-x-auto no-scrollbar snap-x snap-mandatory flex-1 py-0.5"
          role="region"
          aria-label="Nearby Place Categories"
        >
          {TOP_CHIPS.map((c) => {
            const Icon = LucideIcons[c.icon] || LucideIcons.MapPin;
            const isActive = activeCategoryId === c.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => onPick(c.id)}
                className={`flex items-center gap-2 h-11 px-3.5 rounded-full shadow-md text-sm font-medium shrink-0 snap-start transition-all duration-200 active:scale-95 border backdrop-blur-md ${
                  isActive
                    ? "bg-primary text-primary-foreground border-primary/20 shadow-primary/20"
                    : "bg-card/90 text-foreground border-border/60 hover:bg-muted/80"
                }`}
                data-testid={`map-chip-${c.id}`}
                aria-label={`Search nearby ${c.label}`}
              >
                <Icon className={`w-4 h-4 ${isActive ? "text-primary-foreground" : "text-primary"}`} />
                <span className="whitespace-nowrap">{c.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
