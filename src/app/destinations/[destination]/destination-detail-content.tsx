"use client";

import AppProviders from "@/components/providers/AppProviders";
import PublicGate from "../../public-gate";
import { DestinationGuide } from "@/screens/marketplace/DestinationGuide";

/**
 * Interactive /destinations/[destination] content, loaded in the browser only.
 *
 * `slug` comes from the server route rather than `useParams`, because no
 * `<Routes>` tree is mounted here for react-router to match against.
 *
 * `withSEO={false}` hands head ownership to the server route: `SEOHead` writes
 * through react-helmet-async after hydration, which would overwrite the tags
 * `generateMetadata` already put in the initial HTML.
 *
 * `hardNavigateFrom` is what makes the guide's react-router `<Link>`s correct.
 * There is no `<Routes>` mounted here, so a `Link` click would only rewrite the
 * address bar and leave the old guide on screen; the bridge turns those into
 * real navigations that Next resolves. It is scoped to this exact path, so the
 * breadcrumb link up to `/destinations` is a real client-side transition and
 * everything else hands off to the browser.
 */
export default function DestinationDetailContent({ slug }: { slug: string }) {
  return (
    <AppProviders hardNavigateFrom={`/destinations/${slug}`}>
      <PublicGate>
        <DestinationGuide slug={slug} withSEO={false} />
      </PublicGate>
    </AppProviders>
  );
}
