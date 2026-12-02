import { useEffect, useState } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Gauge, Clock, Route as RouteIcon, Loader2, Battery, Navigation, Bell,
  Wifi, WifiOff, Activity, Square,
} from "lucide-react";
import { toast } from "sonner";
import { driveRoute, classifyMotion } from "@/lib/GoogleMapsService";
import { api, formatApiError } from "@/lib/api";

const STATUS_META = {
  online:  { label: "Online",  color: "#34C759", Icon: Wifi },
  offline: { label: "Offline", color: "#8E8E93", Icon: WifiOff },
  moving:  { label: "Moving",  color: "#002FA7", Icon: Activity },
  stopped: { label: "Stopped", color: "#FF9500", Icon: Square },
  arrived: { label: "Arrived", color: "#34C759", Icon: Wifi },
  delayed: { label: "Delayed", color: "#FF3B30", Icon: Clock },
};

/**
 * Bottom-sheet variant of the Member detail card. Opens on marker click.
 */
export default function MemberBottomSheet({
  open, onOpenChange, member, meLocation, tripId, destination, isMe, onNavigate,
}) {
  const [routeToMe, setRouteToMe] = useState(null);
  const [routeToDest, setRouteToDest] = useState(null);
  const [loading, setLoading] = useState(false);
  const [pinging, setPinging] = useState(false);

  useEffect(() => {
    if (!open || !member?.location) return;
    setRouteToMe(null); setRouteToDest(null);
    setLoading(true);
    Promise.all([
      !isMe && meLocation
        ? driveRoute({ lat: meLocation.lat, lng: meLocation.lng }, { lat: member.location.lat, lng: member.location.lng })
        : null,
      destination
        ? driveRoute({ lat: member.location.lat, lng: member.location.lng }, destination)
        : null,
    ]).then(([toMe, toDest]) => {
      setRouteToMe(toMe); setRouteToDest(toDest); setLoading(false);
    });
  }, [open, member?.user_id, member?.location?.ts, meLocation?.lat, meLocation?.lng, destination?.lat, destination?.lng, isMe]);

  const pingMember = async () => {
    if (!member || !tripId) return;
    setPinging(true);
    try {
      await api.post(`/trips/${tripId}/chat`, {
        text: `👋 Hey ${member.name}, checking in — where are you?`,
      });
      toast.success(`Pinged ${member.name}`);
    } catch (err) {
      toast.error(formatApiError(err?.response?.data?.detail) || err.message);
    } finally { setPinging(false); }
  };

  if (!member) return null;
  const motion = member.status === "arrived" || member.status === "delayed" ? member.status : classifyMotion(member.location);
  const meta = STATUS_META[motion] || STATUS_META.online;
  const { Icon: StatusIcon } = meta;
  const lastSeen = member.location?.ts ? new Date(member.location.ts) : null;
  const speed = member.location?.speed != null ? Math.round((member.location.speed || 0) * 3.6) : null;
  const heading = member.location?.heading != null ? Math.round(member.location.heading) : null;
  const battery = member.location?.battery ?? member.battery ?? null;
  const nav = null; // in-app navigation - no external URLs

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="p-0 max-h-[75vh] rounded-t-2xl" data-testid="member-bottom-sheet">
        <SheetHeader className="p-4 border-b border-neutral-100 flex-row items-center gap-3 space-y-0">
          <Avatar className="w-12 h-12 border-2" style={{ borderColor: meta.color }}>
            <AvatarImage src={member.picture} />
            <AvatarFallback className="bg-[#002FA7] text-white font-bold">
              {(member.name || "?").charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <SheetTitle className="font-display tracking-tight text-left truncate">
              {member.name}{isMe && " (you)"}
            </SheetTitle>
            <div className="flex items-center gap-2 mt-1">
              <Badge className="text-white text-[10px] h-4 px-1.5" style={{ backgroundColor: meta.color }}>
                <StatusIcon className="w-2.5 h-2.5 mr-1" /> {meta.label}
              </Badge>
              {member.vehicle_type && <span className="text-xs text-neutral-500">{member.vehicle_type}</span>}
            </div>
          </div>
        </SheetHeader>

        <div className="p-4 space-y-4 overflow-y-auto">
          {/* Live stats grid */}
          <div className="grid grid-cols-2 gap-2">
            <Stat label="Speed" value={speed != null ? `${speed} km/h` : "—"} icon={<Gauge className="w-3.5 h-3.5" />} />
            <Stat label="Heading" value={heading != null ? `${heading}°` : "—"} icon={<Navigation className="w-3.5 h-3.5" />} />
            <Stat label="Last update" value={lastSeen ? timeAgo(lastSeen) : "—"} icon={<Clock className="w-3.5 h-3.5" />} />
            <Stat label="Battery" value={battery != null ? `${battery}%` : "—"} icon={<Battery className="w-3.5 h-3.5" />} />
          </div>

          {/* Driving-based distances */}
          <div className="rounded-md border border-neutral-200 divide-y divide-neutral-100">
            {loading && (
              <div className="p-3 text-sm text-neutral-500 flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" /> Calculating driving distances…
              </div>
            )}
            {!loading && !isMe && (
              <Row
                icon={<RouteIcon className="w-4 h-4 text-[#002FA7]" />}
                label="From you"
                value={routeToMe
                  ? `${routeToMe.distance_km} km · ${routeToMe.duration_in_traffic_min || routeToMe.duration_min} min`
                  : "—"}
                testId="member-eta-to-me"
              />
            )}
            {!loading && (
              <Row
                icon={<RouteIcon className="w-4 h-4 text-[#FF3B30]" />}
                label="To destination"
                value={routeToDest
                  ? `${routeToDest.distance_km} km · ${routeToDest.duration_in_traffic_min || routeToDest.duration_min} min`
                  : "—"}
                testId="member-eta-to-dest"
              />
            )}
          </div>

          {/* Actions */}
          {!isMe && (
            <div className="grid grid-cols-2 gap-2">
              <Button
                onClick={pingMember}
                disabled={pinging}
                className="bg-[#FFCC00] hover:bg-[#e6b800] text-black h-11"
                data-testid="member-ping-btn"
              >
                <Bell className="w-4 h-4 mr-2" />
                {pinging ? "Pinging…" : "Ping member"}
              </Button>
              <Button
                onClick={() => onNavigate?.(member)}
                disabled={!member?.location}
                className="bg-[#002FA7] hover:bg-[#001f6e] text-white h-11"
                data-testid="member-navigate-btn"
              >
                <Navigation className="w-4 h-4 mr-2" /> Navigate to member
              </Button>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

function Stat({ label, value, icon }) {
  return (
    <div className="p-3 rounded-md border border-neutral-200 bg-white">
      <div className="text-[10px] uppercase tracking-widest text-neutral-500 flex items-center gap-1">
        {icon} {label}
      </div>
      <div className="font-display font-bold text-neutral-900 mt-0.5">{value}</div>
    </div>
  );
}
function Row({ icon, label, value, testId }) {
  return (
    <div className="p-3 flex items-center gap-2" data-testid={testId}>
      {icon}
      <div className="text-sm text-neutral-500 flex-1">{label}</div>
      <div className="text-sm font-medium">{value}</div>
    </div>
  );
}
function timeAgo(d) {
  const s = Math.round((Date.now() - d.getTime()) / 1000);
  if (s < 30) return "just now";
  if (s < 60) return `${s}s ago`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  return d.toLocaleDateString();
}
