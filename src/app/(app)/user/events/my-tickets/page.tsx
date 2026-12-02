import type { Metadata } from "next";
import MyTicketsClient from "./my-tickets-client";

/**
 * `/user/events/my-tickets` — the traveller's event tickets.
 *
 * The SPA served this as a nested react-router route
 * (`<Route path="events/my-tickets" element={<MyTickets />} />`) under the `/app`
 * shell. It is the only `/user/events/*` URL that exists, so the directory has no
 * index page and the bare `/user/events` is deliberately absent.
 */
export const metadata: Metadata = {
  robots: { index: false, follow: false, nocache: true },
};

export default function MyTicketsPage() {
  return <MyTicketsClient />;
}
