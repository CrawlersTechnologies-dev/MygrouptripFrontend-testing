import { useEffect, useRef, useState } from "react";
import { Users, MapPin, Bell, Route as RouteIcon, ChevronUp, ChevronDown, Grip } from "lucide-react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { classifyMotion, distanceMeters } from "@/lib/GoogleMapsService";

/**
 * Google-Maps-style draggable bottom sheet.
 * Three snap points: peek (56px), half (45vh), full (85vh).
 * User can drag the grab handle to change the snap, or tap the chevron.
 */
const SNAPS = { peek: 56, half: 0.45, full: 0.85 };

export default function TripBottomSheet({
  trip, members = [], meetingPoints = [], notifications = [],
  currentUserId, onSelectMember, onSelectMeetingPoint, onOpenNearby,
}) {
  const [snap, setSnap] = useState("peek");
  const [dragging, setDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState(0);
  const startYRef = useRef(0);
  const [tab, setTab] = useState("trip");

  const heightFor = (s) => {
    if (s === "peek") return SNAPS.peek;
    const vh = typeof window !== "undefined" ? window.innerHeight : 800;
    return Math.round(vh * SNAPS[s]);
  };

  const currentH = heightFor(snap);

  const onGrabDown = (e) => {
    setDragging(true);
    startYRef.current = e.touches?.[0]?.clientY ?? e.clientY;
  };
  const onGrabMove = (e) => {
    if (!dragging) return;
    const y = e.touches?.[0]?.clientY ?? e.clientY;
    setDragOffset(startYRef.current - y); // drag up = positive
  };
  const onGrabUp = () => {
    if (!dragging) return;
    setDragging(false);
    const delta = dragOffset;
    setDragOffset(0);
    // snap based on drag delta (~120px thresholds)
    if (delta > 100) setSnap(snap === "peek" ? "half" : "full");
    else if (delta < -100) setSnap(snap === "full" ? "half" : "peek");
  };

  useEffect(() => {
    if (!dragging) return;
    const move = (e) => onGrabMove(e);
    const up = () => onGrabUp();
    window.addEventListener("mousemove", move);
    window.addEventListener("mouseup", up);
    window.addEventListener("touchmove", move, { passive: false });
    window.addEventListener("touchend", up);
    return () => {
      window.removeEventListener("mousemove", move);
      window.removeEventListener("mouseup", up);
      window.removeEventListener("touchmove", move);
      window.removeEventListener("touchend", up);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dragging]);

  const me = members.find((m) => m.user_id === currentUserId);
  const membersWithLoc = members.filter((m) => m.location);

  return (
    <div
      className="absolute left-0 right-0 bottom-0 z-[16] bg-white shadow-[0_-4px_20px_rgba(0,0,0,0.08)] rounded-t-2xl border-t border-neutral-200 select-none"
      style={{
        height: Math.max(SNAPS.peek, currentH + dragOffset) + "px",
        transition: dragging ? "none" : "height 0.25s ease",
      }}
      data-testid="trip-bottom-sheet"
    >
      {/* Grip / header */}
      <div
        onMouseDown={onGrabDown}
        onTouchStart={onGrabDown}
        className="w-full flex flex-col items-center justify-center py-1.5 cursor-grab active:cursor-grabbing"
        data-testid="bottom-sheet-grip"
      >
        <div className="w-10 h-1 rounded-full bg-neutral-300" />
      </div>
      <div className="flex items-center justify-between px-4 pb-2">
        <div className="min-w-0">
          <div className="text-[10px] uppercase tracking-widest text-neutral-500">Trip</div>
          <div className="font-display font-bold text-neutral-900 truncate">
            {trip.start_location?.split(",")[0]}  {trip.destination?.split(",")[0]}
          </div>
        </div>
        <button
          onClick={() => setSnap(snap === "full" ? "half" : snap === "half" ? "peek" : "full")}
          className="w-8 h-8 rounded-full hover:bg-neutral-100 flex items-center justify-center"
          data-testid="bottom-sheet-toggle"
          aria-label="Toggle sheet"
        >
          {snap === "full" ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
        </button>
      </div>

      {/* Tabs — only render when past "peek" */}
      {snap !== "peek" && (
        <Tabs value={tab} onValueChange={setTab} className="px-2 pb-3 h-[calc(100%-72px)] flex flex-col">
          <TabsList className="grid grid-cols-4 h-9">
            <TabsTrigger value="trip" data-testid="bs-tab-trip"><RouteIcon className="w-3.5 h-3.5 mr-1" />Trip</TabsTrigger>
            <TabsTrigger value="members" data-testid="bs-tab-members"><Users className="w-3.5 h-3.5 mr-1" />Members</TabsTrigger>
            <TabsTrigger value="meets" data-testid="bs-tab-meets"><MapPin className="w-3.5 h-3.5 mr-1" />Meets</TabsTrigger>
            <TabsTrigger value="notifs" data-testid="bs-tab-notifs"><Bell className="w-3.5 h-3.5 mr-1" />Alerts</TabsTrigger>
          </TabsList>

          <TabsContent value="trip" className="mt-3 overflow-y-auto flex-1">
            <TripSummary trip={trip} members={members} me={me} />
          </TabsContent>

          <TabsContent value="members" className="mt-3 overflow-y-auto flex-1">
            <MembersList members={membersWithLoc} me={me} currentUserId={currentUserId} onSelectMember={onSelectMember} />
          </TabsContent>

          <TabsContent value="meets" className="mt-3 overflow-y-auto flex-1">
            <MeetsList meetingPoints={meetingPoints} onSelect={onSelectMeetingPoint} onOpenNearby={onOpenNearby} />
          </TabsContent>

          <TabsContent value="notifs" className="mt-3 overflow-y-auto flex-1">
            <NotifsList notifications={notifications} />
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}

function TripSummary({ trip, members, me }) {
  const arrived = members.filter((m) => m.status === "arrived").length;
  const delayed = members.filter((m) => m.status === "delayed").length;
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-2">
        <SummaryCard label="Members" value={members.length} />
        <SummaryCard label="Arrived" value={arrived} tone="ok" />
        <SummaryCard label="Delayed" value={delayed} tone="warn" />
      </div>
      <div className="text-xs text-neutral-500 px-2">
        Everyone gets a live update as members move. Tap a member above to see their driving ETA to you.
      </div>
    </div>
  );
}
function SummaryCard({ label, value, tone }) {
  const color = tone === "ok" ? "#34C759" : tone === "warn" ? "#FF3B30" : "#002FA7";
  return (
    <div className="p-3 border border-neutral-200 rounded-md">
      <div className="text-[10px] uppercase tracking-widest text-neutral-500">{label}</div>
      <div className="font-display font-black text-2xl" style={{ color }}>{value}</div>
    </div>
  );
}

function MembersList({ members, me, currentUserId, onSelectMember }) {
  if (!members.length) return <EmptyState text="No members have shared their location yet." />;
  return (
    <div className="space-y-1">
      {members.map((m) => {
        const isMe = m.user_id === currentUserId;
        const motion = m.status === "arrived" || m.status === "delayed" ? m.status : classifyMotion(m.location);
        const color = motion === "arrived" ? "#34C759" :
          motion === "delayed" ? "#FF3B30" :
            motion === "moving" ? "#002FA7" :
              motion === "stopped" ? "#FF9500" :
                motion === "offline" ? "#8E8E93" : "#002FA7";
        const distKm = !isMe && me?.location && m.location
          ? ((distanceMeters(me.location.lat, me.location.lng, m.location.lat, m.location.lng) || 0) / 1000).toFixed(1)
          : null;
        return (
          <button
            key={m.user_id}
            onClick={() => onSelectMember?.(m)}
            className="w-full text-left flex items-center gap-3 p-2 rounded-md hover:bg-neutral-50 border border-transparent hover:border-neutral-100"
            data-testid={`bs-member-${m.user_id}`}
          >
            <Avatar className="w-9 h-9 border-2" style={{ borderColor: color }}>
              <AvatarImage src={m.picture} />
              <AvatarFallback className="bg-[#002FA7] text-white text-xs font-bold">
                {(m.name || "?").charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium truncate">{m.name}{isMe && " (you)"}</span>
                <Badge className="text-white text-[9px] h-4 px-1.5 hover:opacity-100" style={{ backgroundColor: color }}>{motion}</Badge>
              </div>
              <div className="text-xs text-neutral-500">
                {m.location?.speed != null && <>· {Math.round((m.location.speed || 0) * 3.6)} km/h </>}
                {distKm != null && <>· {distKm} km away</>}
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}

function MeetsList({ meetingPoints, onSelect, onOpenNearby }) {
  if (!meetingPoints.length) {
    return (
      <div className="space-y-3">
        <EmptyState text="No meeting points yet." />
        <button
          onClick={onOpenNearby}
          className="w-full h-10 rounded-md border border-dashed border-neutral-300 text-sm text-[#002FA7] hover:bg-neutral-50"
          data-testid="bs-add-nearby"
        >
          Pick a place from Nearby
        </button>
      </div>
    );
  }
  return (
    <div className="space-y-1">
      {meetingPoints.map((p) => (
        <button
          key={p.mp_id}
          onClick={() => onSelect?.(p)}
          className="w-full text-left flex items-center gap-3 p-2 rounded-md hover:bg-neutral-50 border border-transparent hover:border-neutral-100"
          data-testid={`bs-meet-${p.mp_id}`}
        >
          {p.photo_url ? (
            <img src={p.photo_url} alt={p.name} className="w-10 h-10 rounded-md object-cover" />
          ) : (
            <div className="w-10 h-10 rounded-md bg-[#FFCC00]/20 flex items-center justify-center">
              <MapPin className="w-4 h-4 text-[#B45309]" />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="text-sm font-medium truncate">{p.name}</div>
            <div className="text-xs text-neutral-500 truncate">{p.address || `${p.lat?.toFixed(4)}, ${p.lng?.toFixed(4)}`}</div>
          </div>
          <Badge className={`text-[9px] h-4 px-1.5 hover:opacity-100 ${p.type === "ping" ? "bg-[#0891B2]" : "bg-[#FFCC00] text-black"}`}>
            {p.type}
          </Badge>
        </button>
      ))}
    </div>
  );
}

function NotifsList({ notifications }) {
  if (!notifications.length) return <EmptyState text="No trip alerts." />;
  return (
    <div className="space-y-1">
      {notifications.slice(0, 20).map((n, i) => (
        <div key={n.id || n.event_id || i} className="p-2 rounded-md border border-neutral-100 text-sm" data-testid={`bs-notif-${i}`}>
          <div className="font-medium">{n.title || n.message || n.kind}</div>
          {n.description && <div className="text-xs text-neutral-500">{n.description}</div>}
          {n.created_at && <div className="text-[10px] text-neutral-400 mt-0.5">{new Date(n.created_at).toLocaleString()}</div>}
        </div>
      ))}
    </div>
  );
}

function EmptyState({ text }) {
  return <div className="p-6 text-center text-sm text-neutral-500">{text}</div>;
}
