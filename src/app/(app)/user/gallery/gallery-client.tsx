"use client";

import dynamic from "next/dynamic";
import InitialLoader from "@/app/[...slug]/initial-loader";

const GalleryScreen = dynamic(() => import("@/screens/Gallery"), {
  ssr: false,
  loading: () => <InitialLoader />,
});

export default function GalleryClient() {
  return <GalleryScreen />;
}
