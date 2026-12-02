"use client";

import dynamic from "next/dynamic";
import InitialLoader from "@/app/[...slug]/initial-loader";

const TripGalleryScreen = dynamic(() => import("@/screens/TripGallery"), {
  ssr: false,
  loading: () => <InitialLoader />,
});

export default function TripGalleryClient() {
  return <TripGalleryScreen />;
}
