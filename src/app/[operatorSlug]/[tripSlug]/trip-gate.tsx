"use client";

import ClientOnly from "@/components/common/ClientOnly";
import TripContent from "./trip-content";

export default function TripGate({
  operatorSlug,
  tripSlug,
  initialTrip,
}: {
  operatorSlug: string;
  tripSlug: string;
  initialTrip?: any;
}) {
  return (
    <ClientOnly>
      <TripContent operatorSlug={operatorSlug} tripSlug={tripSlug} initialTrip={initialTrip} />
    </ClientOnly>
  );
}
