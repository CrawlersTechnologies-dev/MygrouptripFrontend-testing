import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function GalleryCardSkeleton() {
  return (
    <Card className="overflow-hidden border border-border rounded-2xl bg-card shadow-xs flex flex-col h-full">
      {/* 1. Cover Image Skeleton */}
      <div className="relative h-44 bg-muted/60 overflow-hidden shrink-0">
        <Skeleton className="w-full h-full rounded-none bg-muted/70" />

        {/* Destination Pill Placeholder */}
        <div className="absolute top-3 left-3">
          <Skeleton className="h-6 w-24 rounded-full bg-background/70 backdrop-blur-md" />
        </div>

        {/* Photo Count Pill Placeholder */}
        <div className="absolute bottom-3 right-3">
          <Skeleton className="h-6 w-14 rounded-full bg-background/70 backdrop-blur-md" />
        </div>
      </div>

      {/* 2. Card Content Skeleton */}
      <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
        <div className="space-y-2">
          <Skeleton className="h-5 w-3/4 rounded-md" />
          <Skeleton className="h-3.5 w-1/2 rounded-md" />
        </div>

        <div className="pt-3 border-t border-border/40 flex items-center justify-between">
          <Skeleton className="h-4 w-20 rounded" />
          <Skeleton className="h-4 w-4 rounded-full" />
        </div>
      </div>
    </Card>
  );
}
