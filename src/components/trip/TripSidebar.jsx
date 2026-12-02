import { Map as MapIcon, LayoutGrid } from "lucide-react";
import { FEATURES } from "@/config/tripFeatures";

/**
 * Owns only navigation/selection UI. TripDetail owns the actual
 * `view` / `activeFeatureId` state and passes handlers down.
 */
export default function TripSidebar({
  view, // "map" | "features"
  activeFeatureId,
  onSelectMap,
  onOpenFeatures, // mobile: open the feature picker (no feature chosen yet)
  onSelectFeature, // desktop / mobile: jump straight to a feature
}) {
  return (
    <>
      {/* Desktop sidebar */}
      <aside
        className="hidden md:flex md:flex-col md:w-64 shrink-0 border-r border-neutral-200 bg-card h-[calc(100vh-64px)] sticky top-16 overflow-y-auto scroll-thin"
        data-testid="trip-sidebar-desktop"
      >
        <div className="p-3">
          <SidebarButton
            active={view === "map"}
            icon={MapIcon}
            label="Live Map"
            onClick={onSelectMap}
            testId="sidebar-live-map-btn"
          />
        </div>

        <div className="px-3 pb-3">
          <div className="uppercase-label px-2 mb-2 flex items-center gap-2 text-muted-foreground">
            <LayoutGrid className="w-3.5 h-3.5" /> Features
          </div>
          <div className="space-y-1">
            {FEATURES.map((f) => (
              <SidebarButton
                key={f.id}
                active={view === "features" && activeFeatureId === f.id}
                emoji={f.emoji}
                label={f.name}
                onClick={() => onSelectFeature(f.id)}
                testId={`sidebar-feature-${f.id}-btn`}
              />
            ))}
          </div>
        </div>
      </aside>

      {/* Mobile bottom nav */}
      <nav
        className="md:hidden fixed bottom-0 left-0 w-full z-30 bg-card border-t border-neutral-200 flex"
        data-testid="trip-sidebar-mobile"
      >
        <button
          type="button"
          onClick={onSelectMap}
          className={`flex-1 flex flex-col items-center gap-1 py-2.5 text-xs font-semibold ${
            view === "map" ? "text-[#002FA7]" : "text-muted-foreground"
          }`}
          data-testid="mobile-nav-map-btn"
        >
          <MapIcon className="w-5 h-5" />
          Map
        </button>
        <button
          type="button"
          onClick={onOpenFeatures}
          className={`flex-1 flex flex-col items-center gap-1 py-2.5 text-xs font-semibold ${
            view === "features" ? "text-[#002FA7]" : "text-muted-foreground"
          }`}
          data-testid="mobile-nav-features-btn"
        >
          <LayoutGrid className="w-5 h-5" />
          Features
        </button>
      </nav>
    </>
  );
}

function SidebarButton({ active, icon: Icon, emoji, label, onClick, testId }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-sm font-medium transition-colors text-left ${
        active ? "bg-[#002FA7]/10 text-[#002FA7]" : "text-foreground hover:bg-neutral-100"
      }`}
      data-testid={testId}
    >
      {emoji ? <span className="w-4 text-center">{emoji}</span> : Icon && <Icon className="w-4 h-4 shrink-0" />}
      <span className="truncate">{label}</span>
    </button>
  );
}
