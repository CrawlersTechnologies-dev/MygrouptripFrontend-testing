"use client";

import Trips from "@/screens/Trips";

/**
 * Interactive /user/trips content.
 *
 * No `AppProviders` and no `PublicGate` here: both already sit in the group
 * layout (`src/app/(app)/user/app-shell.tsx`), which also supplies `AppLayout`.
 * Only the screen itself is loaded behind the `ssr: false` boundary.
 *
 * `Trips` renders no `<SEOHead>`, so there is no head-ownership conflict with
 * the group's `robots` metadata.
 */
export default function TripsContent() {
  return <Trips />;
}
