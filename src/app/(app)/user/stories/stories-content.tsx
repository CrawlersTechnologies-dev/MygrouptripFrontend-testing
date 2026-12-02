"use client";

import TripStories from "@/screens/stories/TripStories";

/**
 * Interactive /user/stories content.
 *
 * `TripStories` navigates with `next/link` and `useRouter`, so its links are
 * ordinary soft App Router navigations. `/user/stories/new`, `/user/stories/[postId]`
 * and `/user/stories/edit/[postId]` are all native pages in this group, so no
 * `RouteExitBridge` re-request is involved and no SPA fallback is needed.
 *
 * `TripStories` renders no `<SEOHead>`, so there is no head-ownership conflict.
 */
export default function StoriesContent() {
  return <TripStories />;
}
