"use client";

import AppProviders from "@/components/providers/AppProviders";
import TripOverview from "@/screens/TripOverview";

export default function TripContent({
  operatorSlug,
  tripSlug,
  initialTrip,
}: {
  operatorSlug: string;
  tripSlug: string;
  initialTrip?: any;
}) {
  return (
    <AppProviders hardNavigateFrom={`/${operatorSlug}/${tripSlug}`}>
        {/* This is a native App Router page, so the screen must read params
            and navigate through Next — see the `router` prop on TripOverview.
            `withSEO={false}` because page.tsx already emitted the head. */}
        <TripOverview router="next" withSEO={false} initialTrip={initialTrip} />
    </AppProviders>
  );
}
