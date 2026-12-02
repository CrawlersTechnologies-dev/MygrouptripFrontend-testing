import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function TripCardSkeleton() {
  return (
    <Card className="group overflow-hidden border border-border/70 rounded-2xl bg-card flex flex-col justify-between shadow-xs">
      <div>
        {/* 1. Image Header Skeleton */}
        <div className="relative h-44 sm:h-48 w-full bg-muted/50 overflow-hidden flex items-center justify-center">
          <Skeleton className="w-full h-full rounded-none bg-muted/60" />
          
          {/* Top Overlay Badges Placeholder */}
          <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2 z-10">
            <Skeleton className="h-5 w-20 rounded-full bg-background/60 backdrop-blur-xs" />
            <Skeleton className="h-7 w-7 rounded-full bg-background/60 backdrop-blur-xs" />
          </div>
        </div>

        {/* 2. Card Content Body */}
        <div className="p-5 space-y-3">
          {/* Route Header */}
          <div className="flex items-center gap-2">
            <Skeleton className="w-3.5 h-3.5 rounded-full shrink-0" />
            <Skeleton className="h-3.5 w-36 rounded" />
          </div>

          {/* Trip Title */}
          <div className="space-y-1.5 pt-0.5">
            <Skeleton className="h-5 w-4/5 rounded-md" />
            <Skeleton className="h-4 w-3/5 rounded-md" />
          </div>

          {/* Info Section (Date & People) */}
          <div className="space-y-2 pt-1.5">
            <div className="flex items-center gap-2">
              <Skeleton className="w-3.5 h-3.5 rounded shrink-0" />
              <Skeleton className="h-3 w-28 rounded" />
            </div>
            <div className="flex items-center gap-2">
              <Skeleton className="w-3.5 h-3.5 rounded shrink-0" />
              <Skeleton className="h-3 w-32 rounded" />
            </div>
          </div>
        </div>
      </div>

      {/* 3. Card Footer */}
      <div className="px-5 pb-5 pt-3 border-t border-border/50 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Skeleton className="w-5 h-5 rounded-full shrink-0" />
          <Skeleton className="h-3.5 w-24 rounded" />
        </div>
        <Skeleton className="h-9 w-24 rounded-xl shrink-0" />
      </div>
    </Card>
  );
}
