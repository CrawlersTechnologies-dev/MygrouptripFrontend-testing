import type { Metadata } from "next";
import TripGalleryClient from "./trip-gallery-client";

/**
 * `/user/gallery/:tripId` — the trip's media gallery.
 *
 * The SPA served this as a nested react-router route
 * (`<Route path="gallery/:tripId" element={<TripGallery />} />`) under the `/app`
 * shell. Sibling `/user/gallery` (the index) stays a static segment and keeps
 * precedence for the bare URL.
 */
export const metadata: Metadata = {
  robots: { index: false, follow: false, nocache: true },
};

export default function TripGalleryPage() {
  return <TripGalleryClient />;
}
