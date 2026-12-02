"use client";

import dynamic from "next/dynamic";
import InitialLoader from "@/app/[...slug]/initial-loader";

const MessagesScreen = dynamic(() => import("@/screens/account/MessagesScreen"), {
  ssr: false,
  loading: () => <InitialLoader />,
});

export default function MessagesClient() {
  return <MessagesScreen />;
}
