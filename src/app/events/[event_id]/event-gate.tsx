"use client";

import ClientOnly from "@/components/common/ClientOnly";
import EventContent from "./event-content";

export default function EventGate({ eventId }: { eventId: string }) {
  return (
    <ClientOnly>
      <EventContent eventId={eventId} />
    </ClientOnly>
  );
}
