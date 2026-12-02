"use client";

import dynamic from "next/dynamic";
import InitialLoader from "@/app/[...slug]/initial-loader";

/**
 * Trip cockpit. See page.tsx for why this stays client-only.
 */
const TripDetailScreen = dynamic(() => import("@/screens/TripDetail"), {
  ssr: false,
  loading: () => <InitialLoader />,
});

export default function TripDetailClient() {
  return <TripDetailScreen />;
}
