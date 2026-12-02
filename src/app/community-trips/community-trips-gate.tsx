"use client";

import dynamic from "next/dynamic";
import InitialLoader from "../[...slug]/initial-loader";

/**
 * Client boundary for /community-trips. See ../home-gate.tsx for why the
 * indirection exists (`ssr: false` is only legal inside a Client Component).
 */
const CommunityTripsContent = dynamic(() => import("./community-trips-content"), {
  ssr: false,
  loading: () => <InitialLoader />,
});

export default function CommunityTripsGate() {
  return <CommunityTripsContent />;
}
