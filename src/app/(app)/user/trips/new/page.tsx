import type { Metadata } from "next";
import NewTripClient from "./new-trip-client";

export const metadata: Metadata = {
  robots: { index: false, follow: false, nocache: true },
};

export default function NewTripPage() {
  return <NewTripClient />;
}
