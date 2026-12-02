"use client";

import dynamic from "next/dynamic";
import InitialLoader from "@/app/[...slug]/initial-loader";

const WishlistScreen = dynamic(() => import("@/screens/account/WishlistScreen"), {
  ssr: false,
  loading: () => <InitialLoader />,
});

export default function WishlistClient() {
  return <WishlistScreen />;
}
