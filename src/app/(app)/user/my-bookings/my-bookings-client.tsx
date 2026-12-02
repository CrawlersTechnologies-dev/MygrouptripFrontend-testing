"use client";

import dynamic from "next/dynamic";
import InitialLoader from "@/app/[...slug]/initial-loader";

const MyBookingsScreen = dynamic(() => import("@/screens/agency/TravelerAgencyBookings"), {
  ssr: false,
  loading: () => <InitialLoader />,
});

export default function MyBookingsClient() {
  return <MyBookingsScreen />;
}
