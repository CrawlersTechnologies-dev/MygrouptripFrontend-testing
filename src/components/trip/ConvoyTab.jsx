import { useEffect, useState, useCallback } from "react";
import { api, formatApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Truck, Play, Square, AlertTriangle, GripVertical, Loader2, History } from "lucide-react";
import { toast } from "sonner";

const STATUS_LABEL = {
  with_leader: { label: "With leader", color: "bg-[#34C759] text-white" },
  ahead: { label: "Ahead", color: "bg-[#002FA7] text-white" },
  behind: { label: "Behind", color: "bg-[#FFCC00] text-black" },
  regroup_needed: { label: "Regroup", color: "bg-[#FF3B30] text-white" },
  off_route: { label: "Off route", color: "bg-[#FF3B30] text-white" },
  no_signal: { label: "No signal", color: "bg-neutral-400 text-white" },
  on_route: { label: "On route", color: "bg-[#34C759] text-white" },
};

export default function ConvoyTab({ trip, currentUserId }) {
  const isLeader = trip?.leader_id === currentUserId;
  const tripId = trip?.db_trip_id || trip?.trip_id;
  const [state, setState] = useState(null);
  const [busy, setBusy] = useState(false);
  const [history, setHistory] = useState([]);

  const refresh = useCallback(async () => {
    try {
      const [s, ev] = await Promise.all([
        api.get(`/trips/${tripId}/convoy`),
        api.get(`/trips/${tripId}/convoy/events`),
      ]);
      setState(s.data);
      setHistory(ev.data || []);
    } catch (e) {
      toast.error(formatApiError(e?.response?.data?.detail) || e.message);
    }
  }, [tripId]);

  useEffect(() => {
    if (!tripId) return;
    refresh();
    const id = setInterval(refresh, 15000);
    return () => clearInterval(id);
  }, [tripId, refresh]);

  const start = async () => {
    setBusy(true);
    try { await api.post(`/trips/${tripId}/convoy/start`); toast.success("Convoy mode started"); await refresh(); }
    catch (e) { toast.error(formatApiError(e?.response?.data?.detail) || e.message); }
    finally { setBusy(false); }
  };
  const stop = async () => {
    setBusy(true);
    try { await api.post(`/trips/${tripId}/convoy/stop`); toast.success("Convoy mode stopped"); await refresh(); }
    catch (e) { toast.error(formatApiError(e?.response?.data?.detail) || e.message); }
    finally { setBusy(false); }
  };

  const moveMember = async (uid, dir) => {
    if (!isLeader || !state?.order) return;
    const idx = state.order.indexOf(uid);
    if (idx < 0) return;
    const j = idx + dir;
    if (j < 0 || j >= state.order.length) return;
    const next = [...state.order];
    [next[idx], next[j]] = [next[j], next[idx]];
    try {
      await api.patch(`/trips/${tripId}/convoy/order`, { order: next });
      await refresh();
    } catch (e) { toast.error(formatApiError(e?.response?.data?.detail) || e.message); }
  };

  if (!state) {
    return <div className="p-6 flex justify-center"><Loader2 className="w-5 h-5 animate-spin" /></div>;
  }

  return (
    <div className="space-y-3" data-testid="convoy-tab">
      {/* Strip / control card */}
      <Card className="p-4 bg-card border-border">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${state.active ? "bg-[#34C759]/15" : "bg-muted"}`}>
              <Truck className={`w-5 h-5 ${state.active ? "text-[#34C759]" : "text-neutral-500"}`} />
            </div>
            <div>
              <div className="font-display font-bold tracking-tight">
                Convoy mode {state.active ? <span className="text-[#34C759]">· Active</span> : <span className="text-neutral-500">· Off</span>}
              </div>
              <div className="text-xs text-muted-foreground">
                {(state.members || []).length} members tracked · {(state.alerts || []).length} alerts
              </div>
            </div>
          </div>
          {isLeader && (
            state.active ? (
              <Button onClick={stop} disabled={busy} variant="outline" data-testid="convoy-stop-btn"
                className="border-[#FF3B30] text-[#FF3B30] hover:bg-[#FF3B30] hover:text-white">
                <Square className="w-4 h-4 mr-2" /> Stop
              </Button>
            ) : (
              <Button onClick={start} disabled={busy} data-testid="convoy-start-btn"
                className="bg-[#002FA7] hover:bg-[#001f6e] text-white">
                <Play className="w-4 h-4 mr-2" /> Start
              </Button>
            )
          )}
        </div>

        {(state.alerts || []).length > 0 && (
          <div className="mt-4 p-3 rounded-md bg-[#FF3B30]/10 border border-[#FF3B30]/30 text-sm flex gap-2 dark:bg-red-900/20" data-testid="convoy-alerts">
            <AlertTriangle className="w-4 h-4 text-[#FF3B30] mt-0.5 shrink-0" />
            <div className="text-foreground">
              {state.alerts.map((a, i) => (
                <div key={i}>{a.name} — gap {a.gap_km != null ? `${a.gap_km} km` : "off route"}</div>
              ))}
            </div>
          </div>
        )}
      </Card>

      {/* Member status list */}
      <Card className="p-3 bg-card border-border">
        <div className="font-display text-sm font-bold uppercase tracking-wider text-muted-foreground px-1 pb-2">Order & status</div>
        {(state.members || []).map((m, idx) => {
          const meta = STATUS_LABEL[m.convoy_status] || STATUS_LABEL.no_signal;
          return (
            <div key={m.user_id} className="flex items-center gap-2 py-2 border-t border-border first:border-t-0" data-testid={`convoy-member-${m.user_id}`}>
              <div className="w-6 text-xs font-bold text-muted-foreground text-right">{idx + 1}.</div>
              {isLeader && state.active && (
                <div className="flex flex-col">
                  <button onClick={() => moveMember(m.user_id, -1)} className="text-[10px] text-muted-foreground hover:text-[#002FA7] disabled:opacity-30" disabled={idx === 0} title="Move up">▲</button>
                  <button onClick={() => moveMember(m.user_id, 1)} className="text-[10px] text-muted-foreground hover:text-[#002FA7] disabled:opacity-30" disabled={idx === state.members.length - 1} title="Move down">▼</button>
                </div>
              )}
              <div className="flex-1 min-w-0">
                <div className="text-sm font-semibold truncate">
                  {m.name} {m.user_id === trip.leader_id && <span className="text-[10px] text-[#002FA7]">· Organizer</span>}
                </div>
                <div className="text-xs text-muted-foreground">
                  {m.dist_to_dest_km != null ? `${m.dist_to_dest_km} km to dest` : "—"}
                  {m.gap_km != null && <span className="ml-2">· {m.gap_km > 0 ? `+${m.gap_km}` : m.gap_km} km vs organizer</span>}
                </div>
              </div>
              <Badge className={`${meta.color} text-[10px] py-0.5`}>{meta.label}</Badge>
            </div>
          );
        })}
      </Card>

      {/* History */}
      {history.length > 0 && (
        <Card className="p-3 bg-card border-border">
          <div className="font-display text-sm font-bold uppercase tracking-wider text-muted-foreground px-1 pb-2 flex items-center gap-1.5">
            <History className="w-3.5 h-3.5" /> History
          </div>
          <div className="text-xs space-y-1.5 max-h-44 overflow-auto scroll-thin">
            {history.map((h) => (
              <div key={h.event_id || h.created_at} className="flex justify-between gap-3">
                <span className="text-foreground truncate">{h.message}</span>
                <span className="text-muted-foreground shrink-0">{new Date(h.created_at).toLocaleString()}</span>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
