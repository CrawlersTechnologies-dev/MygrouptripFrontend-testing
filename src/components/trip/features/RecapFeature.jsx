import { Loader2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import useFeatureFetch from "@/hooks/useFeatureFetch";

// GET /trips/:id/recap only fires once this feature is opened.
export default function RecapFeature({ trip, tripId }) {
  const { data: recap, loading } = useFeatureFetch(`/trips/${tripId}/recap`, [tripId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-10 text-muted-foreground gap-2 text-sm">
        <Loader2 className="w-4 h-4 animate-spin" /> Building recap…
      </div>
    );
  }

  if (!recap) {
    return <p className="text-sm text-muted-foreground">Recap isn't available for this trip yet.</p>;
  }

  return (
    <div className="space-y-5">
      <div className="text-sm text-muted-foreground">
        {trip.name} · {trip.start_location.split(",")[0]}  {trip.destination.split(",")[0]}
      </div>

      <div className="grid grid-cols-3 gap-3">
        <Card className="p-4 border-neutral-200 shadow-none">
          <div className="uppercase-label">Total distance</div>
          <div className="font-display text-3xl font-black tracking-tighter mt-1">
            {recap.total_distance_km}
            <span className="text-sm text-muted-foreground ml-1">km</span>
          </div>
        </Card>
        <Card className="p-4 border-neutral-200 shadow-none">
          <div className="uppercase-label">First arrived</div>
          <div className="font-display text-lg font-bold tracking-tight mt-1 truncate">{recap.first_arrived || "—"}</div>
        </Card>
        <Card className="p-4 border-neutral-200 shadow-none">
          <div className="uppercase-label">Last arrived</div>
          <div className="font-display text-lg font-bold tracking-tight mt-1 truncate">{recap.last_arrived || "—"}</div>
        </Card>
      </div>

      <div>
        <div className="uppercase-label mb-2">Per member</div>
        <div className="space-y-2 max-h-72 overflow-auto scroll-thin">
          {recap.member_stats.map((m) => (
            <Card key={m.user_id} className="p-3 border-neutral-200 shadow-none flex items-center justify-between">
              <div>
                <div className="font-semibold text-sm">{m.name}</div>
                <div className="text-xs text-muted-foreground">
                  {m.vehicle_type} · {m.ping_count} location pings
                </div>
              </div>
              <div className="text-right">
                <div className="font-display text-lg font-bold tracking-tight">{m.distance_km} km</div>
                <div className="text-xs text-muted-foreground">max {m.max_speed_kmh} km/h</div>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
