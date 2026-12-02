"use client";

import ClientOnly from "@/components/common/ClientOnly";
import { TripBookingPageSkeleton } from "@/components/booking/TripBookingSkeleton";
import AppProviders from "@/components/providers/AppProviders";
import TripBookingScreen from "@/screens/marketplace/TripBookingScreen";

export default function BookGate({ operatorSlug, tripSlug }: { operatorSlug: string; tripSlug: string }) {
  return (
    <ClientOnly fallback={<TripBookingPageSkeleton />}>
      <AppProviders hardNavigateFrom={`/${operatorSlug}/${tripSlug}/book`}>
        <TripBookingScreen operatorSlug={operatorSlug} tripSlug={tripSlug} />
      </AppProviders>
    </ClientOnly>
  );
}
