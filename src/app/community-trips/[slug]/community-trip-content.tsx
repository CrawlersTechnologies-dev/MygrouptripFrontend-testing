"use client";

import AppProviders from "@/components/providers/AppProviders";
import TripOverview from "@/screens/TripOverview";

export default function CommunityTripContent({ slug }: { slug: string }) {
  return (
    <AppProviders hardNavigateFrom={`/community-trips/${slug}`}>
        {/* Native App Router page: Next owns the params and the navigation. */}
        <TripOverview router="next" withSEO={false} />
    </AppProviders>
  );
}
