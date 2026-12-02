"use client";

import dynamic from "next/dynamic";
import InitialLoader from "@/app/[...slug]/initial-loader";

/**
 * `CreateTrip` is shared by `/user/trips/new` and `/user/trips/edit/[trip_id]`, so
 * there is one wrapper per URL rather than one per screen.
 */
const CreateTripScreen = dynamic(() => import("@/screens/CreateTrip"), {
  ssr: false,
  loading: () => <InitialLoader />,
});

export default function EditTripClient() {
  return <CreateTripScreen />;
}
