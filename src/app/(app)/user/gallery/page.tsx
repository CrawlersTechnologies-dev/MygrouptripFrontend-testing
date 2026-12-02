import type { Metadata } from "next";
import GalleryClient from "./gallery-client";

export const metadata: Metadata = {
  robots: { index: false, follow: false, nocache: true },
};

export default function GalleryPage() {
  return <GalleryClient />;
}
