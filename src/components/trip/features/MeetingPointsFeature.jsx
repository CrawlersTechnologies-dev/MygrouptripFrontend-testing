import { useEffect, useState } from "react";
import { Loader2, MapPin } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { api, formatApiError } from "@/lib/api";
import { toast } from "sonner";

// Combines the "Gaps" (distance-analysis) and "Regroup suggestions" views
// from the old inline tabs. All three endpoints only fire when this
// feature is opened, not on every TripDetail render.
export default function MeetingPointsFeature({ trip, tripId, currentUserId, refresh }) {
  const [distAnalysis, setDistAnalysis] = useState([]);
  const [regroup, setRegroup] = useState([]);
  const [loading, setLoading] = useState(true);
  const isLeader = trip.leader_id === currentUserId;

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    Promise.all([api.get(`/trips/${tripId}/distance-analysis`), api.get(`/trips/${tripId}/regroup-suggestions`)])
      .then(([da, rg]) => {
        if (cancelled) return;
        setDistAnalysis(da.data);
        setRegroup(rg.data);
      })
      .catch((err) => {
        if (!cancelled) toast.error(formatApiError(err.response?.data?.detail) || err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [tripId]);

  const pinPoint = async (s) => {
    try {
      await api.post(`/trips/${tripId}/meeting-points`, { name: s.name, type: s.type, lat: s.lat, lng: s.lng });
      toast.success("Pinned");
      refresh();
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail) || err.message);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-10 text-muted-foreground gap-2 text-sm">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading…
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <div className="uppercase-label mb-2">Gaps between members</div>
        <div className="space-y-2">
          {distAnalysis.length === 0 && (
            <p className="text-sm text-muted-foreground">Waiting for 2+ members to share location.</p>
          )}
          {distAnalysis.map((p, i) => (
            <Card key={i} className="p-4 border-neutral-200 shadow-none">
              <div className="text-sm">
                <span className="font-semibold">{p.ahead}</span> is <span className="text-[#002FA7] font-bold">{p.gap_km} km</span> ahead
                of <span className="font-semibold">{p.behind}</span>
              </div>
            </Card>
          ))}
        </div>
      </div>

      <div>
        <div className="uppercase-label mb-2">Regroup suggestions</div>
        <div className="space-y-2">
          {regroup.length === 0 && (
            <p className="text-sm text-muted-foreground">Available once 2+ members share location.</p>
          )}
          {regroup.map((s, i) => (
            <Card key={i} className="p-4 border-neutral-200 shadow-none" data-testid={`regroup-${s.type}`}>
              <div className="flex items-center justify-between">
                <div className="font-semibold text-sm flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#002FA7]" /> {s.name}
                </div>
                {isLeader && (
                  <Button size="sm" variant="ghost" onClick={() => pinPoint(s)} data-testid={`pin-${s.type}-btn`}>
                    Pin
                  </Button>
                )}
              </div>
              <div className="text-xs text-muted-foreground mt-2 space-y-1">
                {s.per_member.map((p, j) => (
                  <div key={j}>
                    {p.name}: {p.distance_km} km
                  </div>
                ))}
              </div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
