"use client";

import dynamic from "next/dynamic";
import InitialLoader from "../../[...slug]/initial-loader";

const CommunityTripContent = dynamic(() => import("./community-trip-content"), {
  ssr: false,
  loading: () => <InitialLoader />,
});

export default function CommunityTripGate({ slug }: { slug: string }) {
  return <CommunityTripContent slug={slug} />;
}
