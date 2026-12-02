"use client";

import dynamic from "next/dynamic";
import InitialLoader from "./initial-loader";

/**
 * Phase 2 SPA shell, now scoped to every path EXCEPT "/".
 *
 * Changed from an optional catch-all `[[...slug]]` to `[...slug]` in Phase 3 so
 * that "/" can be owned by a real server component (`app/page.tsx`). A
 * non-optional catch-all matches one-or-more segments, so it cannot shadow the
 * root.
 *
 * The existing React Router app is mounted here untouched, so all remaining
 * routes behave exactly as they do on Vite. They are converted to real server
 * components one at a time in Phase 3, value order:
 *   Destinations -> Destination detail -> Community trips -> Trip detail
 *   -> Agency storefront -> Events -> Event detail -> About -> Policies
 *
 * `ssr: false` is deliberate and matches the Vite behaviour: the app is
 * client-rendered today. SEO for these surfaces is Phase 3 work, gated by the
 * Phase 4 parity check.
 */
const App = dynamic(() => import("@/App"), {
  ssr: false,
  loading: () => <InitialLoader />,
});

export default function SpaShell() {
  return <App />;
}
