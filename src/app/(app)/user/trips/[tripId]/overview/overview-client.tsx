"use client";

import dynamic from "next/dynamic";
import InitialLoader from "@/app/[...slug]/initial-loader";

/**
 * `router="next"` routes this instance's params and navigation through the App
 * Router. The `src/App.jsx` instances default to `"spa"` and stay on
 * react-router. `withSEO={false}` because `page.tsx` emits the head itself and
 * this route is `noindex` anyway.
 */
const TripOverviewScreen = dynamic(() => import("@/screens/TripOverview"), {
  ssr: false,
  loading: () => <InitialLoader />,
});

export default function TripOverviewClient() {
  return <TripOverviewScreen router="next" withSEO={false} />;
}
