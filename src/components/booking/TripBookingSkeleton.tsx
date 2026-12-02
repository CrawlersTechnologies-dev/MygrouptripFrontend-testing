import React from "react";
import { Skeleton } from "@/components/ui/skeleton";

/** Mirrors the booking form layout so the page does not jump when the trip loads. */
export function TripBookingFormSkeleton() {
  return (
    <div className="space-y-5" aria-label="Loading booking" role="status">
      <Skeleton className="h-[60px] sm:h-[68px] w-full rounded-3xl" />
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] gap-5 items-start">
        <div className="space-y-5">
          <div className="p-5 sm:p-6 rounded-3xl border border-border bg-card space-y-5">
            <div className="space-y-2">
              <Skeleton className="h-6 w-56 rounded-lg" />
              <Skeleton className="h-3 w-full max-w-md rounded" />
            </div>
            <div className="p-4 sm:p-5 rounded-2xl border border-border/70 space-y-4">
              <div className="flex items-center gap-3">
                <Skeleton className="w-9 h-9 rounded-full" />
                <Skeleton className="h-4 w-40 rounded" />
              </div>
              <Skeleton className="h-11 w-full rounded-xl" />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Skeleton className="h-11 w-full rounded-xl" />
                <Skeleton className="h-11 w-full rounded-xl" />
              </div>
            </div>
          </div>
        </div>
        <div className="p-4 sm:p-5 rounded-3xl border border-border bg-card space-y-4">
          <Skeleton className="h-32 w-full rounded-2xl" />
          <Skeleton className="h-4 w-full rounded" />
          <Skeleton className="h-4 w-2/3 rounded" />
          <Skeleton className="h-[46px] w-full rounded-full" />
          <Skeleton className="h-4 w-full rounded" />
          <Skeleton className="h-12 w-full rounded-full" />
        </div>
      </div>
    </div>
  );
}

export function TripBookingPageSkeleton() {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 pb-28 space-y-5">
      <Skeleton className="h-[38px] w-32 rounded-[10px]" />
      <TripBookingFormSkeleton />
    </div>
  );
}
