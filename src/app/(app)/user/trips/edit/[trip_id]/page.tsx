import type { Metadata } from "next";
import EditTripClient from "./edit-trip-client";

/**
 * `/user/trips/edit/:trip_id` — the edit form for an existing trip.
 *
 * The SPA served this as a nested react-router route
 * (`<Route path="trips/edit/:trip_id" element={<CreateTrip />} />`) under the
 * `/app` shell. It renders the same `CreateTrip` screen as `/user/trips/new`; the
 * screen tells the two apart by whether `trip_id` is present in its params, which
 * it reads itself via `useParams()` from `next/navigation`.
 */
export const metadata: Metadata = {
  robots: { index: false, follow: false, nocache: true },
};

export default function EditTripPage() {
  return <EditTripClient />;
}
