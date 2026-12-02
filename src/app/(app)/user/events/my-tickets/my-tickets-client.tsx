"use client";

import { Suspense } from "react";
import dynamic from "next/dynamic";
import InitialLoader from "@/app/[...slug]/initial-loader";

/**
 * `MyTickets` reads `useSearchParams()` for the `?booking_id=` deep link. In
 * development the App Router resolves that hook through a promise, so the
 * screen can suspend on the first paint; it needs a `<Suspense>` boundary to
 * avoid tripping the group error boundary.
 */
const MyTicketsScreen = dynamic(() => import("@/screens/events/MyTickets"), {
  ssr: false,
  loading: () => <InitialLoader />,
});

export default function MyTicketsClient() {
  return (
    <Suspense fallback={<InitialLoader />}>
      <MyTicketsScreen />
    </Suspense>
  );
}
