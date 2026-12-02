"use client";

import dynamic from "next/dynamic";
import InitialLoader from "@/app/[...slug]/initial-loader";

const CreateTripScreen = dynamic(() => import("@/screens/CreateTrip"), {
  ssr: false,
  loading: () => <InitialLoader />,
});

export default function NewTripClient() {
  return <CreateTripScreen />;
}
