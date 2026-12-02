"use client";

import ClientOnly from "@/components/common/ClientOnly";
import TripsContent from "./trips-content";
import TripsExploreSkeleton from "@/components/common/TripsExploreSkeleton";
import { MarketplaceTrip } from "@/types/marketplace";

export default function TripsGate({ initialTrips }: { initialTrips?: MarketplaceTrip[] }) {
  return (
    <ClientOnly fallback={<TripsExploreSkeleton />}>
      <TripsContent initialTrips={initialTrips} />
    </ClientOnly>
  );
}
