"use client";

import AppProviders from "@/components/providers/AppProviders";
import PublicGate from "../public-gate";
import { DestinationsDirectory } from "@/screens/marketplace/DestinationsDirectory";

/**
 * Interactive /destinations content, loaded in the browser only.
 *
 * `withSEO={false}` hands head ownership to the server route: `SEOHead` writes
 * through react-helmet-async after hydration, which would overwrite the tags
 * `generateMetadata` already put in the initial HTML.
 *
 * `hardNavigateFrom` is what makes the directory's react-router `<Link>`s
 * correct. There is no `<Routes>` mounted here, so a `Link` click would only
 * rewrite the address bar and leave the old grid on screen; the bridge turns
 * those into real navigations that Next resolves.
 */
export default function DestinationsContent() {
  return (
    <AppProviders hardNavigateFrom="/destinations">
      <PublicGate>
        <DestinationsDirectory withSEO={false} />
      </PublicGate>
    </AppProviders>
  );
}
