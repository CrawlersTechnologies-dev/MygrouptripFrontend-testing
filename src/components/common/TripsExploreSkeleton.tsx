import React from "react";
import MarketplaceCardSkeleton from "./MarketplaceCardSkeleton";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Pixel-accurate Skeleton matching the Tour Packages / Trips explore layout.
 * Displays during SSR hydration and initial query load to eliminate layout shift (CLS).
 */
export const TripsExploreSkeleton: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B1220] text-foreground flex flex-col justify-between font-sans">
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6 w-full">
        {/* Title & Subtitle Skeleton */}
        <div className="space-y-2">
          <Skeleton className="h-8 sm:h-9 w-72 sm:w-96 rounded-xl" />
          <Skeleton className="h-4 w-full max-w-lg rounded-md" />
        </div>

        {/* Unified Search & Filter Bar Skeleton */}
        <div className="p-2 sm:p-2.5 rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#111C30] shadow-xs flex flex-col md:flex-row items-center gap-2">
          <Skeleton className="h-11 flex-1 w-full rounded-2xl" />
          <Skeleton className="h-11 w-full md:w-48 rounded-2xl shrink-0" />
          <Skeleton className="h-11 w-full md:w-44 rounded-2xl shrink-0" />
          <Skeleton className="h-11 w-full md:w-24 rounded-2xl shrink-0" />
        </div>

        {/* Results Counter Skeleton */}
        <div className="flex items-center justify-between px-1">
          <Skeleton className="h-4 w-48 rounded-md" />
        </div>

        {/* 6 Trip Card Skeletons Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <MarketplaceCardSkeleton key={i} />
          ))}
        </div>
      </main>
    </div>
  );
};

export default TripsExploreSkeleton;
