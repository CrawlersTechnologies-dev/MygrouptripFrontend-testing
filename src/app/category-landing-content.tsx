"use client";

import AppProviders from "@/components/providers/AppProviders";
import CategoryTripsLanding from "@/screens/marketplace/CategoryTripsLanding";

/**
 * Interactive category-landing content, loaded in the browser only (see
 * `category-landing-gate.tsx`).
 *
 * `withSEO={false}` hands head ownership to the server route: `SEOHead` writes
 * through react-helmet-async *after* hydration, which would overwrite the tags
 * `buildDirectoryMetadata` already put in the initial HTML.
 *
 * `hardNavigateFrom` is what makes the screen's react-router `<Link>`s correct.
 * There is no `<Routes>` mounted here, so a `Link` click would only rewrite the
 * address bar and leave the old page on screen; the bridge turns those into real
 * navigations that Next resolves. It is derived from the slug so each category
 * route owns exactly its own path.
 */
export default function CategoryLandingContent({ categorySlug }: { categorySlug: string }) {
  return (
    <AppProviders hardNavigateFrom={`/${categorySlug}`}>
      <CategoryTripsLanding categorySlug={categorySlug} withSEO={false} />
    </AppProviders>
  );
}
