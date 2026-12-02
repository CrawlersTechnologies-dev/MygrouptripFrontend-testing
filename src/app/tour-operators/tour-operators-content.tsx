"use client";

import AppProviders from "@/components/providers/AppProviders";
import TourOperatorsDirectory from "@/screens/marketplace/TourOperatorsDirectory";
import { AppRouterProvider } from "@/components/AppRouter";

/**
 * Interactive /tour-operators content, loaded in the browser only (see the gate).
 *
 * `withSEO={false}` hands head ownership to the server route: `SEOHead` writes
 * through react-helmet-async *after* hydration, which would overwrite the tags
 * `buildDirectoryMetadata` already put in the initial HTML.
 *
 * Wrapped in `AppRouterProvider` with `hardNavigateFrom={null}` so navigation to
 * dynamic routes like `/tour-operators/[slug]` uses Next.js soft client transitions
 * without full document reloads.
 */
export default function TourOperatorsContent() {
  return (
    <AppRouterProvider>
      <AppProviders hardNavigateFrom={null}>
        <TourOperatorsDirectory withSEO={false} />
      </AppProviders>
    </AppRouterProvider>
  );
}
