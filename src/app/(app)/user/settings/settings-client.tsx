"use client";

import dynamic from "next/dynamic";
import InitialLoader from "@/app/[...slug]/initial-loader";

const SettingsScreen = dynamic(() => import("@/screens/Settings"), {
  ssr: false,
  loading: () => <InitialLoader />,
});

export default function SettingsClient() {
  return <SettingsScreen />;
}
