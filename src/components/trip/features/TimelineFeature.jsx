import { Loader2 } from "lucide-react";
import useFeatureFetch from "@/hooks/useFeatureFetch";

// GET /trips/:id/timeline only fires once this feature is opened.
export default function TimelineFeature({ tripId }) {
  const { data: timeline, loading } = useFeatureFetch(`/trips/${tripId}/timeline`, [tripId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-10 text-muted-foreground gap-2 text-sm">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading timeline…
      </div>
    );
  }

  if (!timeline?.length) {
    return <p className="text-sm text-muted-foreground">No events yet.</p>;
  }

  return (
    <div className="space-y-2 max-h-[70vh] overflow-auto scroll-thin">
      {timeline.map((e) => (
        <div key={e.event_id} className="border-l-2 border-[#002FA7] pl-4 py-1">
          <div className="text-sm">{e.message}</div>
          <div className="text-xs text-muted-foreground">{new Date(e.created_at).toLocaleString()}</div>
        </div>
      ))}
    </div>
  );
}
