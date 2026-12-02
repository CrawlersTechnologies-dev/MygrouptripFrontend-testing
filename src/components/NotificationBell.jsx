import { useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import { api } from "@/lib/api";
import { Bell, Trash2, MapPin, UserPlus, Play, Route as RouteIcon, AlertCircle } from "lucide-react";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  setNotifications, setUnread, markRead, markAllRead,
} from "@/store/slices/notificationsSlice";
import { useAuth } from "@/contexts/AuthContext";

const ICONS = {
  removed_from_trip: Trash2,
  meeting_point_added: MapPin,
  member_joined: UserPlus,
  trip_started: Play,
  route_changed: RouteIcon,
  member_delayed: AlertCircle,
};

// The bell is mounted twice (mobile header + desktop sidebar) — share a single
// in-flight fetch so both mounts trigger one /notifications + /unread-count pair.
let notificationsPending = null;

function timeAgo(iso) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

export default function NotificationBell() {
  const { user } = useAuth();
  const dispatch = useDispatch();
  const rawItems = useSelector((s) => s.notifications?.items);
  const items = Array.isArray(rawItems) ? rawItems : [];
  const unread = useSelector((s) => s.notifications?.unread || 0);
  const wsConnected = useSelector((s) => s.notifications?.connected);
  const router = useRouter();

  const fetchAll = useCallback(() => {
    if (!user) return Promise.resolve();
    if (notificationsPending) return notificationsPending;
    notificationsPending = (async () => {
      try {
        const [list, count] = await Promise.all([
          api.get("/notifications"),
          api.get("/notifications/unread-count"),
        ]);
        const notifList = Array.isArray(list?.data)
          ? list.data
          : (list?.data?.notifications || list?.data?.items || list?.data?.data || []);
        dispatch(setNotifications(notifList));
        dispatch(setUnread(count?.data?.count || 0));
      } catch {
        /* keep last-known-good data */
      } finally {
        notificationsPending = null;
      }
    })();
    return notificationsPending;
  }, [dispatch, user]);

  useEffect(() => {
    if (!user) return;
    fetchAll();
    // Fallback poll: every 60s only if WS is not connected
    const id = setInterval(() => {
      if (!wsConnected) fetchAll();
    }, 60000);
    return () => clearInterval(id);
  }, [fetchAll, wsConnected, user]);

  const onItemClick = async (n) => {
    if (!n.read) {
      try { await api.post(`/notifications/${n.notif_id}/read`); } catch { }
      dispatch(markRead(n.notif_id));
    }
    if (n.trip_id && n.kind !== "removed_from_trip") {
      router.push(`/user/trips/${n.trip_id}`);
    }
  };

  const onMarkAll = async () => {
    try { await api.post("/notifications/read-all"); } catch { }
    dispatch(markAllRead());
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" aria-label="Notifications" className="relative p-2 rounded-md hover:bg-neutral-100 dark:hover:bg-neutral-800" data-testid="notification-bell">
          <Bell className="w-5 h-5 text-foreground" />
          {unread > 0 && (
            <span className="absolute top-0.5 right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#FF3B30] text-white text-[10px] font-bold flex items-center justify-center" data-testid="notification-badge">
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[20rem] md:w-96 p-0 left-[10px]">
        <div className="flex items-center justify-between px-4 py-3 border-b border-border">
          <DropdownMenuLabel className="p-0 font-display text-base font-bold tracking-tight flex items-center gap-2">
            Notifications
            <span
              className={`w-1.5 h-1.5 rounded-full ${wsConnected ? "bg-[#34C759]" : "bg-[#FFCC00]"}`}
              title={wsConnected ? "Live" : "Reconnecting"}
              data-testid="notif-ws-indicator"
            />
          </DropdownMenuLabel>
          {unread > 0 && (
            <button onClick={onMarkAll} className="text-xs text-[#002FA7] dark:text-blue-400 hover:underline" data-testid="mark-all-read-btn">
              Mark all read
            </button>
          )}
        </div>
        <ScrollArea className="max-h-96">
          {items.length === 0 ? (
            <div className="px-4 py-10 text-center text-sm text-muted-foreground">
              <Bell className="w-6 h-6 mx-auto opacity-40" />
              <div className="mt-2">You're all caught up.</div>
            </div>
          ) : (
            items.map((n) => {
              const I = ICONS[n.kind] || Bell;
              return (
                <button key={n.notif_id} onClick={() => onItemClick(n)}
                  className={`w-full text-left px-4 py-3 border-b last:border-b-0 border-border hover:bg-neutral-50 dark:hover:bg-neutral-800/60 ${!n.read ? "bg-[#002FA7]/[0.04] dark:bg-blue-900/20" : ""}`}
                  data-testid={`notification-item-${n.notif_id}`}>
                  <div className="flex gap-3">
                    <div className={`mt-0.5 w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 ${n.read ? "bg-muted" : "bg-[#002FA7]/10 dark:bg-blue-900/40"}`}>
                      <I className={`w-3.5 h-3.5 ${n.kind === "removed_from_trip" ? "text-[#FF3B30]" : "text-[#002FA7] dark:text-blue-400"}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className={`text-sm leading-snug ${!n.read ? "font-semibold" : "text-muted-foreground"}`}>{n.message}</div>
                      <div className="text-xs text-muted-foreground mt-0.5">{timeAgo(n.created_at)}</div>
                    </div>
                    {!n.read && <div className="w-2 h-2 rounded-full bg-[#002FA7] flex-shrink-0 mt-2" />}
                  </div>
                </button>
              );
            })
          )}
        </ScrollArea>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
