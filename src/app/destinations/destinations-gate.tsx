"use client";

import ClientOnly from "@/components/common/ClientOnly";
import DestinationsContent from "./destinations-content";

export default function DestinationsGate() {
  return (
    <ClientOnly>
      <DestinationsContent />
    </ClientOnly>
  );
}
