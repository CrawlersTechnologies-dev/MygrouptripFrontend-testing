"use client";

import AppProviders from "@/components/providers/AppProviders";
import PublicGate from "./public-gate";
import MyGroupTrip from "@/components/landingpage/MyGroupTrip";

/**
 * Interactive Home content. Only ever loaded in the browser (see home-gate.tsx).
 *
 * Wrapped in `AppProviders` so the landing page has the same router, auth,
 * workspace, cart and toast context it had inside the SPA, and in `PublicGate`
 * so an authenticated visitor is still redirected to their resolved landing URL.
 *
 * Note `Landing` (src/screens/Landing.jsx) is intentionally NOT used. It renders
 * <SEOHead>, which would emit a second, competing set of head tags through
 * react-helmet-async on top of the ones `generateMetadata` already produced.
 */
export default function HomeContent() {
  return (
    <AppProviders hardNavigateFrom="/">
      <PublicGate>
        <MyGroupTrip />
      </PublicGate>
    </AppProviders>
  );
}
