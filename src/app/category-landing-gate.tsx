"use client";

import dynamic from "next/dynamic";
import TripsExploreSkeleton from "@/components/common/TripsExploreSkeleton";

/**
 * Client boundary shared by the high-intent category landings
 * (`/group-tours`, `/weekend-trips`, `/trekking-trips`, …).
 *
 * `ssr: false` has to sit *above* `AppProviders`, not just above the screen:
 * `AppProviders` mounts a `BrowserRouter` and reads `document.title` /
 * `window.location`, so server-rendering it throws
 * `ReferenceError: document is not defined` and fails the build during
 * prerender. See `home-gate.tsx` for why the indirection exists at all.
 *
 * One gate for all category routes, because the only thing that varies is a slug
 * — a per-route gate would be several identical files.
 */
const CategoryLandingContent = dynamic(() => import("./category-landing-content"), {
  ssr: false,
  loading: () => <TripsExploreSkeleton />,
});

export default function CategoryLandingGate({ categorySlug }: { categorySlug: string }) {
  return <CategoryLandingContent categorySlug={categorySlug} />;
}
