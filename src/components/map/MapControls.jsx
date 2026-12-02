import { Compass, MapPin, Search, Users, TrafficCone, Layers } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

/**
 * Floating controls on the right side of the map.
 * Buttons: Nearby search · Meeting point · Traffic · Recenter · Search
 */
export default function MapControls({
  onOpenNearby, onOpenMeetingPoint, onOpenSearch, onRecenter,
  trafficOn, onToggleTraffic,
}) {
  return (
    <TooltipProvider delayDuration={150}>
      <aside
        className="absolute right-3 top-[118px] sm:top-16 z-[20] flex flex-col gap-2 transition-all duration-300"
        data-testid="map-controls"
        aria-label="Map Controls"
      >
        <ControlBtn label="Search places" onClick={onOpenSearch} testId="map-ctl-search">
          <Search className="w-4 h-4" />
        </ControlBtn>
        <ControlBtn label="Nearby places" onClick={onOpenNearby} testId="map-ctl-nearby" primary>
          <MapPin className="w-4 h-4" />
        </ControlBtn>
        <ControlBtn label="Add meeting point" onClick={onOpenMeetingPoint} testId="map-ctl-meeting">
          <Users className="w-4 h-4" />
        </ControlBtn>
        <ControlBtn
          label={trafficOn ? "Hide traffic layer" : "Show live traffic"}
          onClick={onToggleTraffic}
          testId="map-ctl-traffic"
          active={trafficOn}
        >
          <TrafficCone className="w-4 h-4" />
        </ControlBtn>
        <ControlBtn label="Recenter map" onClick={onRecenter} testId="map-ctl-recenter">
          <Compass className="w-4 h-4" />
        </ControlBtn>
      </aside>
    </TooltipProvider>
  );
}

function ControlBtn({ children, label, onClick, testId, primary, active }) {
  const base =
    "h-10 w-10 sm:h-11 sm:w-11 rounded-xl shadow-lg border backdrop-blur-md transition-all duration-200 flex items-center justify-center active:scale-95 hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary";
  
  const cls = primary
    ? "bg-primary text-primary-foreground border-primary/20 shadow-primary/20 hover:bg-primary/90"
    : active
    ? "bg-amber-500 text-white border-amber-500/30 shadow-amber-500/20 hover:bg-amber-600"
    : "bg-card/90 text-foreground border-border/60 hover:bg-muted/80";

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          onClick={onClick}
          className={`${base} ${cls}`}
          data-testid={testId}
          aria-label={label}
        >
          {children}
        </button>
      </TooltipTrigger>
      <TooltipContent side="left" className="text-xs font-medium px-2.5 py-1 bg-card/95 backdrop-blur-md text-card-foreground border-border/80 shadow-md">
        {label}
      </TooltipContent>
    </Tooltip>
  );
}
