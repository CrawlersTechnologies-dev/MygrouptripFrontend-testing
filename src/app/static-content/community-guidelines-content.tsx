"use client";

import dynamic from "next/dynamic";
import AppProviders from "@/components/providers/AppProviders";
import PublicGate from "@/app/public-gate";
import InitialLoader from "@/app/[...slug]/initial-loader";

/**
 * Interactive content for `/community-guidelines`, loaded in the browser only (see
 * `static-page-gate.tsx`).
 *
 * `withSEO={false}` hands head ownership to `layout.tsx`, which emits the title,
 * canonical, robots and JSON-LD on the server. `SEOHead` writes through
 * react-helmet-async *after* hydration and would overwrite those tags.
 *
 * `hardNavigateFrom` is the path this document owns, which is what turns the
 * screen's react-router `<Link>`s into real navigations: there is no `<Routes>`
 * mounted here, so a `Link` would only rewrite the address bar and leave this
 * page on screen.
 */
const CommunityGuidelines = dynamic(() => import("@/screens/public/CommunityGuidelines"), {
  ssr: false,
  loading: () => <InitialLoader />,
});

export default function CommunityGuidelinesContent() {
  return (
    <AppProviders hardNavigateFrom="/community-guidelines">
      <PublicGate>
        <CommunityGuidelines withSEO={false} />
      </PublicGate>
    </AppProviders>
  );
}
