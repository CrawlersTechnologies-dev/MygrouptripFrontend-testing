"use client";

import AppProviders from "@/components/providers/AppProviders";
import PublicGate from "@/app/public-gate";
import EventDetail from "@/screens/events/EventDetail";

export default function EventContent({ eventId }: { eventId: string }) {
  return (
    <AppProviders hardNavigateFrom={`/events/${eventId}`}>
      <PublicGate>
        {/* page.tsx owns the head; see the `withSEO` note on the screen. */}
        <EventDetail eventId={eventId} withSEO={false} />
      </PublicGate>
    </AppProviders>
  );
}
