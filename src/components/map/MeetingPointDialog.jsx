import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Users, Loader2, MapPin } from "lucide-react";
import { toast } from "sonner";
import { distanceMatrix, centroid } from "@/lib/GoogleMapsService";
import { api, formatApiError } from "@/lib/api";

/**
 * Meeting Point picker.
 * Two modes:
 *   1. Pre-selected place (from Nearby drawer) — just confirm with per-member ETA.
 *   2. Auto — suggest a point (centroid of members) and let leader confirm.
 */
export default function MeetingPointDialog({
  open, onOpenChange, tripId, members = [], place, onCreated,
}) {
  const [loading, setLoading] = useState(false);
  const [matrix, setMatrix] = useState([]);
  const [busy, setBusy] = useState(false);
  const [target, setTarget] = useState(null);

  useEffect(() => {
    if (!open) return;
    // Pick target: explicit place OR centroid of member locations
    let pt = null;
    if (place?.lat != null && place?.lng != null) {
      pt = { lat: place.lat, lng: place.lng, name: place.name || "Meeting point", address: place.address || place.vicinity };
    } else {
      const c = centroid(members.filter((m) => m.location).map((m) => m.location));
      if (c) pt = { ...c, name: "Best meeting point", address: `${c.lat.toFixed(4)}, ${c.lng.toFixed(4)}` };
    }
    setTarget(pt);
    if (!pt) return;

    setLoading(true);
    const originsWithLoc = members.filter((m) => m.location).map((m) => m);
    distanceMatrix(pt, originsWithLoc.map((m) => ({ lat: m.location.lat, lng: m.location.lng })))
      .then((rows) => {
        setMatrix(originsWithLoc.map((m, i) => ({ member: m, ...(rows[i] || {}) })));
      })
      .finally(() => setLoading(false));
  }, [open, place?.lat, place?.lng, members.length]);

  const confirm = async () => {
    if (!target || !tripId) return;
    setBusy(true);
    try {
      // Reuse existing meeting-points endpoint
      await api.post(`/trips/${tripId}/meeting-points`, {
        name: target.name,
        lat: target.lat,
        lng: target.lng,
        type: "meet",
        address: target.address,
      });
      // Also ping to chat so members are notified
      try {
        await api.post(`/trips/${tripId}/chat`, {
          text: `👥 Meeting point set: ${target.name}\nhttps://www.google.com/maps/search/?api=1&query=${target.lat},${target.lng}`,
        });
      } catch { /* chat is best-effort */ }
      toast.success("Meeting point saved");
      onCreated?.(target);
      onOpenChange(false);
    } catch (err) {
      toast.error(formatApiError(err?.response?.data?.detail) || err.message);
    } finally { setBusy(false); }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg" data-testid="meeting-point-dialog">
        <DialogHeader>
          <DialogTitle className="font-display tracking-tight flex items-center gap-2">
            <Users className="w-5 h-5 text-[#002FA7]" /> Meeting point
          </DialogTitle>
          <DialogDescription>
            {target?.address || "Everyone will be notified in the group chat."}
          </DialogDescription>
        </DialogHeader>

        {!target && (
          <div className="p-6 text-sm text-neutral-500 text-center">
            No member locations available. Ask members to share their location first, or pick a place from Nearby.
          </div>
        )}

        {target && (
          <div className="space-y-3">
            <div className="rounded-md border border-neutral-200 p-3 flex items-center gap-3" data-testid="meeting-target">
              <div className="w-9 h-9 rounded-md bg-[#FFCC00]/20 flex items-center justify-center">
                <MapPin className="w-4 h-4 text-[#B45309]" />
              </div>
              <div className="min-w-0">
                <div className="font-medium truncate">{target.name}</div>
                <div className="text-xs text-neutral-500 truncate">{target.address}</div>
              </div>
            </div>

            <div>
              <div className="text-xs uppercase tracking-widest text-neutral-500 mb-2">Per-member ETA</div>
              {loading && (
                <div className="p-4 text-sm text-neutral-500 flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" /> Calculating ETAs…
                </div>
              )}
              {!loading && matrix.length === 0 && (
                <div className="text-sm text-neutral-500">No member has shared location yet.</div>
              )}
              <div className="max-h-64 overflow-y-auto space-y-2">
                {matrix.map(({ member, distance_km, duration_min, duration_in_traffic_min, status }) => (
                  <div
                    key={member.user_id}
                    className="flex items-center gap-3 p-2 border-b border-neutral-100"
                    data-testid={`meeting-row-${member.user_id}`}
                  >
                    <div className="w-8 h-8 rounded-full bg-[#002FA7]/10 flex items-center justify-center text-xs font-bold text-[#002FA7]">
                      {(member.name || "?")[0]}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium truncate">{member.name}</div>
                      <div className="text-xs text-neutral-500">
                        {status === "OK"
                          ? `${distance_km} km · ${duration_in_traffic_min || duration_min} min`
                          : "No route"}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} data-testid="meeting-cancel-btn">Cancel</Button>
          <Button onClick={confirm} disabled={!target || busy} className="bg-[#002FA7] hover:bg-[#001f6e] text-white" data-testid="meeting-confirm-btn">
            {busy ? "Saving…" : "Confirm meeting point"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
