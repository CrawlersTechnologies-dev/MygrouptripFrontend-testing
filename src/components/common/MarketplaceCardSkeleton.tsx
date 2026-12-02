import React from "react";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Pixel-accurate Skeleton matching MarketplaceTripCard dimensions to eliminate Layout Shift (CLS).
 */
export const MarketplaceCardSkeleton: React.FC = () => {
  return (
    <div className="rounded-3xl border border-border bg-card overflow-hidden shadow-xs flex flex-col h-full animate-pulse">
      {/* 1. Image Banner Skeleton */}
      <div className="relative h-52 bg-slate-200/80 dark:bg-slate-800/60 shrink-0">
        <div className="absolute top-3 left-3 w-24 h-6 rounded-full bg-slate-300/80 dark:bg-slate-700/80" />
        <div className="absolute top-3 right-3 flex items-center gap-1.5">
          <div className="w-8 h-8 rounded-full bg-slate-300/80 dark:bg-slate-700/80" />
          <div className="w-14 h-6 rounded-full bg-slate-300/80 dark:bg-slate-700/80" />
        </div>
      </div>

      {/* 2. Card Content Body Skeleton */}
      <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
        <div className="space-y-3">
          {/* Duration & Availability Row */}
          <div className="flex items-center justify-between">
            <Skeleton className="h-4 w-20 rounded-md" />
            <Skeleton className="h-4 w-24 rounded-md" />
          </div>

          {/* Title */}
          <div className="space-y-1.5">
            <Skeleton className="h-5 w-4/5 rounded-lg" />
            <Skeleton className="h-4 w-3/5 rounded-md" />
          </div>

          {/* Organizer */}
          <div className="flex items-center gap-2 pt-1">
            <Skeleton className="w-6 h-6 rounded-full shrink-0" />
            <Skeleton className="h-3.5 w-32 rounded-md" />
          </div>
        </div>

        {/* 3. Bottom Action & Price Row */}
        <div className="pt-3 border-t border-border flex items-center justify-between gap-3">
          <div className="space-y-1">
            <Skeleton className="h-3 w-16 rounded" />
            <Skeleton className="h-5 w-24 rounded-md" />
          </div>
          <Skeleton className="h-9 w-24 rounded-xl" />
        </div>
      </div>
    </div>
  );
};

export default MarketplaceCardSkeleton;
