"use client";

import dynamic from "next/dynamic";
import InitialLoader from "@/app/[...slug]/initial-loader";

const ProfileScreen = dynamic(() => import("@/screens/Profile"), {
  ssr: false,
  loading: () => <InitialLoader />,
});

export default function ProfileClient() {
  return <ProfileScreen />;
}
