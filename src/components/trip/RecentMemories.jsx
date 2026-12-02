import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Images, ArrowRight } from "lucide-react";

export default function RecentMemories({ tripId }) {
  const [images, setImages] = useState([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!tripId) return;
    (async () => {
      try {
        const { data } = await api.get(`/trips/${tripId}/gallery/recent`, { params: { limit: 5 } });
        setImages(data || []);
      } catch {
        // Non-critical preview — fail quietly and just hide the section.
      } finally {
        setLoaded(true);
      }
    })();
  }, [tripId]);

  // Nothing uploaded yet — still surface the entry point so members know it exists.
  if (loaded && images.length === 0) {
    return (
      <Card className="p-5 bg-card border-border" data-testid="recent-memories-empty">
        <div className="flex items-center justify-between">
          <div>
            <div className="font-display font-bold tracking-tight">Recent Memories</div>
            <p className="text-xs text-muted-foreground mt-1">No photos yet — be the first to add one.</p>
          </div>
          <Link href={`/user/gallery/${tripId}`}>
            <Button size="sm" variant="outline" data-testid="view-gallery-btn">
              View Gallery <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </Button>
          </Link>
        </div>
      </Card>
    );
  }

  if (!loaded || images.length === 0) return null;

  return (
    <Card className="p-5 bg-card border-border" data-testid="recent-memories">
      <div className="flex items-center justify-between mb-3">
        <div className="font-display font-bold tracking-tight flex items-center gap-2">
          <Images className="w-4 h-4" /> Recent Memories
        </div>
        <Link href={`/user/gallery/${tripId}`}>
          <Button size="sm" variant="outline" data-testid="view-gallery-btn">
            View Gallery <ArrowRight className="w-3.5 h-3.5 ml-1" />
          </Button>
        </Link>
      </div>
      <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
        {images.map((img) => (
          <Link
            href={`/user/gallery/${tripId}`}
            key={img.image_id}
            className="aspect-square rounded-lg overflow-hidden bg-muted block"
          >
            <img
              src={img.thumbnail_url}
              alt={img.caption || "Trip memory"}
              loading="lazy"
              className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
            />
          </Link>
        ))}
      </div>
    </Card>
  );
}
