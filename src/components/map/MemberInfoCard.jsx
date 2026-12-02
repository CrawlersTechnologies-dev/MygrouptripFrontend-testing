import { useEffect, useState } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  X, Loader2, Navigation, Route as RouteIcon, Gauge, Clock, Wifi, WifiOff, Activity, Square,
} from "lucide-react";
import { driveRoute, navigationLinks, classifyMotion } from "@/lib/GoogleMapsService";

const STATUS_META = {
  online: { label: "Online", color: "#34C759", Icon: Wifi },
  offline: { label: "Offline", color: "#8E8E93", Icon: WifiOff },
  moving: { label: "Moving", color: "#002FA7", Icon: Activity },
  stopped: { label: "Stopped", color: "#FF9500", Icon: Square },
  arrived: { label: "Arrived", color: "#34C759", Icon: Wifi },
  delayed: { label: "Delayed", color: "#FF3B30", Icon: Clock },
};

export default function MemberInfoCard({ member, meLocation, onClose, isMe }) {
  const [route, setRoute] = useState(null);
  const [loadingRoute, setLoadingRoute] = useState(false);

  useEffect(() => {
    setRoute(null);
    if (isMe || !member?.location || !meLocation) return;
    let cancelled = false;
    setLoadingRoute(true);
    driveRoute(
      { lat: meLocation.lat, lng: meLocation.lng },
      { lat: member.location.lat, lng: member.location.lng }
    ).then((r) => {
      if (!cancelled) { setRoute(r); setLoadingRoute(false); }
    });
    return () => { cancelled = true; };
  }, [member?.location?.ts, member?.user_id, meLocation?.lat, meLocation?.lng, isMe]);

  if (!member) return null;
  const initial = (member.name || "?").charAt(0).toUpperCase();
  const motion = member.status === "arrived" || member.status === "delayed"
    ? member.status
    : classifyMotion(member.location);
  const meta = STATUS_META[motion] || STATUS_META.online;
  const { Icon } = meta;
  const lastSeen = member.location?.ts ? new Date(member.location.ts) : null;

  const nav = member.location ? navigationLinks({ lat: member.location.lat, lng: member.location.lng, name: member.name }) : null;

  return (
    <div className="glass rounded-md p-4 shadow-lg backdrop-blur-md bg-white/95 border border-neutral-200" data-testid="member-info-card">
      <div className="flex items-start gap-3">
        <Avatar className="w-11 h-11 border-2" style={{ borderColor: meta.color }}>
          <AvatarImage src={member.picture} />
          <AvatarFallback className="bg-[#002FA7] text-white font-bold">{initial}</AvatarFallback>
        </Avatar>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <div className="font-display font-bold tracking-tight truncate">
              {member.name}{isMe && " (you)"}
            </div>
            <Badge className="text-white text-[10px] h-4 px-1.5" style={{ backgroundColor: meta.color }}>
              <Icon className="w-2.5 h-2.5 mr-1" /> {meta.label}
            </Badge>
          </div>

          <div className="text-xs text-neutral-500 mt-1 flex flex-wrap gap-x-3 gap-y-1">
            {member.location?.speed != null && (
              <span className="flex items-center gap-1"><Gauge className="w-3 h-3" /> {Math.round((member.location.speed || 0) * 3.6)} km/h</span>
            )}
            {lastSeen && (
              <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {timeAgo(lastSeen)}</span>
            )}
          </div>

          {!isMe && meLocation && (
            <div className="mt-2 text-xs">
              {loadingRoute ? (
                <span className="flex items-center gap-1 text-neutral-500"><Loader2 className="w-3 h-3 animate-spin" /> Computing route…</span>
              ) : route ? (
                <div className="flex items-center gap-2">
                  <RouteIcon className="w-3 h-3 text-[#002FA7]" />
                  <span className="font-bold text-[#002FA7]">{route.distance_km} km</span>
                  <span className="text-neutral-500">·</span>
                  <span className="font-bold text-[#FF3B30]">{route.duration_in_traffic_min || route.duration_min} min drive</span>
                </div>
              ) : (
                <span className="text-neutral-400">No route available</span>
              )}
            </div>
          )}

          {isMe && member.distance_remaining != null && (
            <div className="mt-2 text-xs text-neutral-600">
              {member.distance_remaining} km to destination
            </div>
          )}

          {nav && !isMe && (
            <div className="mt-3 flex items-center gap-2">
              <a href={nav.google} target="_blank" rel="noreferrer" className="text-xs flex items-center gap-1 px-2 py-1 rounded border border-neutral-200 hover:bg-neutral-50" data-testid="member-nav-google">
                <Navigation className="w-3 h-3" /> Google
              </a>
              <a href={nav.apple} target="_blank" rel="noreferrer" className="text-xs flex items-center gap-1 px-2 py-1 rounded border border-neutral-200 hover:bg-neutral-50" data-testid="member-nav-apple">
                <Navigation className="w-3 h-3" /> Apple
              </a>
              <a href={nav.waze} target="_blank" rel="noreferrer" className="text-xs flex items-center gap-1 px-2 py-1 rounded border border-neutral-200 hover:bg-neutral-50" data-testid="member-nav-waze">
                <Navigation className="w-3 h-3" /> Waze
              </a>
            </div>
          )}
        </div>
        <Button size="icon" variant="ghost" onClick={onClose} data-testid="member-info-close">
          <X className="w-4 h-4" />
        </Button>
      </div>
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
