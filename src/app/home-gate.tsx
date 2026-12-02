"use client";

import dynamic from "next/dynamic";
import MarketplaceHomeSkeleton from "@/components/common/MarketplaceHomeSkeleton";

const HomeContent = dynamic(() => import("./home-content"), {
  ssr: false,
  loading: () => <MarketplaceHomeSkeleton />,
});

export default function HomeGate() {
  return <HomeContent />;
}
