"use client";

import AppProviders from "@/components/providers/AppProviders";
import PublicGate from "@/app/public-gate";
import PublicAgencyProfile from "@/screens/agency/PublicAgencyProfile";
import { AppRouterProvider } from "@/components/AppRouter";

export default function OperatorContent({ slug }: { slug: string }) {
  return (
    <AppRouterProvider>
      <AppProviders hardNavigateFrom={null}>
        <PublicGate>
          {/* page.tsx owns the head; see the `withSEO` note on the screen. */}
          <PublicAgencyProfile slug={slug} withSEO={false} />
        </PublicGate>
      </AppProviders>
    </AppRouterProvider>
  );
}
