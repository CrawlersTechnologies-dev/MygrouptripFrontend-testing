import React from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { Card } from "@/components/ui/card";

/**
 * Pixel-accurate Skeleton matching AgencyTripOverview and TripOverview layouts.
 */
export const TripOverviewSkeleton: React.FC = () => {
  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-10 py-6 sm:py-8 space-y-8 font-sans animate-pulse">
      {/* Back Button Skeleton */}
      <div>
        <Skeleton className="h-9 w-20 rounded-xl" />
      </div>

      {/* Main 2-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
        {/* LEFT COLUMN (8 cols) */}
        <div className="lg:col-span-8 space-y-6">
          {/* Header Title Block Skeleton */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-2 flex-1">
              <Skeleton className="h-9 w-3/4 rounded-xl" />
              <Skeleton className="h-5 w-1/2 rounded-lg" />
            </div>
            <div className="flex items-center gap-2">
              <Skeleton className="h-10 w-10 rounded-2xl" />
              <Skeleton className="h-10 w-24 rounded-2xl" />
            </div>
          </div>

          {/* Hero Media Showcase Skeleton */}
          <div className="rounded-3xl overflow-hidden border border-border">
            <div className="h-72 sm:h-96 md:h-[460px] w-full bg-slate-200/80 dark:bg-slate-800/60" />
          </div>

          {/* Category Badges Skeleton */}
          <div className="flex items-center gap-2">
            <Skeleton className="h-7 w-24 rounded-full" />
            <Skeleton className="h-7 w-32 rounded-full" />
          </div>

          {/* Details Grid (4 Cards) */}
          <div className="space-y-3">
            <Skeleton className="h-4 w-20 rounded" />
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="p-4 rounded-2xl border border-border bg-card space-y-2">
                  <Skeleton className="h-3 w-16 rounded" />
                  <Skeleton className="h-5 w-full rounded" />
                </div>
              ))}
            </div>
          </div>

          {/* Inclusions Summary Skeleton */}
          <div className="space-y-3">
            <Skeleton className="h-4 w-24 rounded" />
            <div className="flex items-center gap-2 flex-wrap">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-8 w-28 rounded-xl" />
              ))}
            </div>
          </div>

          {/* Interactive Tabs Skeleton */}
          <div className="space-y-4 pt-2">
            <div className="flex items-center gap-2 border-b border-border pb-3">
              {[...Array(4)].map((_, i) => (
                <Skeleton key={i} className="h-9 w-24 rounded-full" />
              ))}
            </div>
            <Card className="p-6 rounded-3xl border border-border bg-card space-y-4">
              <Skeleton className="h-6 w-44 rounded-lg" />
              <div className="space-y-2">
                <Skeleton className="h-4 w-full rounded" />
                <Skeleton className="h-4 w-11/12 rounded" />
                <Skeleton className="h-4 w-4/5 rounded" />
              </div>
            </Card>
          </div>
        </div>

        {/* RIGHT COLUMN (4 cols) */}
        <div className="lg:col-span-4 space-y-6">
          {/* Host Card Skeleton */}
          <Card className="p-6 rounded-3xl border border-border bg-card space-y-4">
            <Skeleton className="h-3 w-20 rounded" />
            <div className="flex items-center gap-3.5">
              <Skeleton className="w-14 h-14 rounded-2xl shrink-0" />
              <div className="space-y-1.5 flex-1">
                <Skeleton className="h-5 w-40 rounded-lg" />
                <Skeleton className="h-3.5 w-28 rounded" />
                <Skeleton className="h-3.5 w-16 rounded" />
              </div>
            </div>
            <div className="pt-2 border-t border-border flex items-center gap-2">
              <Skeleton className="h-10 flex-1 rounded-2xl" />
              <Skeleton className="h-10 flex-1 rounded-2xl" />
            </div>
          </Card>

          {/* More Trips Skeleton */}
          <Card className="p-5 rounded-3xl border border-border bg-card space-y-3.5">
            <Skeleton className="h-3.5 w-36 rounded" />
            <div className="space-y-3">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="p-2.5 rounded-2xl border border-border flex items-center gap-3">
                  <Skeleton className="w-14 h-14 rounded-xl shrink-0" />
                  <div className="flex-1 space-y-1.5">
                    <Skeleton className="h-3.5 w-32 rounded" />
                    <Skeleton className="h-3 w-20 rounded" />
                    <Skeleton className="h-3.5 w-16 rounded" />
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default TripOverviewSkeleton;
