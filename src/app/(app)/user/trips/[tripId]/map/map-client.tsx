"use client";

import dynamic from "next/dynamic";
import InitialLoader from "@/app/[...slug]/initial-loader";

/**
 * Fullscreen map. See page.tsx.
 */
const TripMapScreen = dynamic(() => import("@/screens/trips/TripMapFullscreen"), {
  ssr: false,
  loading: () => <InitialLoader />,
});

export default function TripMapClient() {
  return <TripMapScreen />;
}
