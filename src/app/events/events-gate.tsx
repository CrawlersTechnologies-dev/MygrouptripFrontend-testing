"use client";

import ClientOnly from "@/components/common/ClientOnly";
import EventsContent from "./events-content";

export default function EventsGate() {
  return (
    <ClientOnly>
      <EventsContent />
    </ClientOnly>
  );
}
