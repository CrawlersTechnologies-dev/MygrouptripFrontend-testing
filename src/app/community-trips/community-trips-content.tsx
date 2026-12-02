"use client";

import AppProviders from "@/components/providers/AppProviders";
import PublicGate from "../public-gate";
import { PublicCommunityTrips } from "@/screens/public/PublicCommunityTrips";

/**
 * Interactive /community-trips content, loaded in the browser only.
 *
 * `withSEO={false}` hands head ownership to the server route: `SEOHead` writes
 * through react-helmet-async after hydration, which would overwrite the tags
 * `generateMetadata` already put in the initial HTML.
 *
 * `hardNavigateFrom` is what makes the screen's react-router `<Link>`s correct.
 * There is no `<Routes>` mounted here, so a `Link` click would only rewrite the
 * address bar and leave the old grid on screen; the bridge turns those into
 * real navigations that Next resolves. It is scoped to this exact path, so
 * leaving the page is a real transition and arriving is a real one too.
 */
export default function CommunityTripsContent() {
  return (
    <AppProviders hardNavigateFrom="/community-trips">
      <PublicGate>
        <PublicCommunityTrips withSEO={false} />
      </PublicGate>
    </AppProviders>
  );
}
