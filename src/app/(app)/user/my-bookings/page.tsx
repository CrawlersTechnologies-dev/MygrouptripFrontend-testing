import type { Metadata } from "next";
import MyBookingsClient from "./my-bookings-client";

export const metadata: Metadata = {
  robots: { index: false, follow: false, nocache: true },
};

export default function MyBookingsPage() {
  return <MyBookingsClient />;
}
