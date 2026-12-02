"use client";

import ClientOnly from "@/components/common/ClientOnly";
import DestinationDetailContent from "./destination-detail-content";

export default function DestinationDetailGate({ slug }: { slug: string }) {
  return (
    <ClientOnly>
      <DestinationDetailContent slug={slug} />
    </ClientOnly>
  );
}
