"use client";

import AppProviders from "@/components/providers/AppProviders";
import PublicGate from "@/app/public-gate";
import EventsExplore from "@/screens/events/EventsExplore";

export default function EventsContent() {
  return (
    <AppProviders hardNavigateFrom="/events">
      <PublicGate>
        {/* page.tsx owns the head; see the `withSEO` note on the screen. */}
        <EventsExplore withSEO={false} />
      </PublicGate>
    </AppProviders>
  );
}
