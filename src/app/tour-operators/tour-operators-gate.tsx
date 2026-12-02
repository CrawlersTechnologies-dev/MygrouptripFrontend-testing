"use client";

import ClientOnly from "@/components/common/ClientOnly";
import TourOperatorsContent from "./tour-operators-content";

export default function TourOperatorsGate() {
  return (
    <ClientOnly>
      <TourOperatorsContent />
    </ClientOnly>
  );
}
