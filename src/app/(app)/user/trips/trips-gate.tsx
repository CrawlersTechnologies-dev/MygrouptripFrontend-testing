"use client";

import dynamic from "next/dynamic";
import InitialLoader from "../../../[...slug]/initial-loader";

/**
 * Client boundary for /user/trips. See ../../../home-gate.tsx for why the
 * indirection exists (`ssr: false` is only legal inside a Client Component).
 *
 * The screen is client-only in practice — Redux, axios and localStorage — and
 * plan §4 gives authenticated surfaces no SEO requirement, so there is nothing
 * to gain from server-rendering it and a real risk of hydration mismatch.
 */
const TripsContent = dynamic(() => import("./trips-content"), {
  ssr: false,
  loading: () => <InitialLoader />,
});

export default function TripsGate() {
  return <TripsContent />;
}
