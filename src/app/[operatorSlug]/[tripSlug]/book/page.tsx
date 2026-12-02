import type { Metadata } from "next";
import BookGate from "./book-gate";

export const metadata: Metadata = {
  title: "Book seats | MyGroupTrip",
  robots: { index: false, follow: false, nocache: true },
};

/**
 * The booking step for a tour package. It is fetched in the browser rather than
 * from the trip page's 5-minute ISR cache, because seats left must be current.
 */
export default async function TripBookingPage({
  params,
}: {
  params: Promise<{ operatorSlug: string; tripSlug: string }>;
}) {
  const { operatorSlug, tripSlug } = await params;
  return <BookGate operatorSlug={operatorSlug} tripSlug={tripSlug} />;
}
