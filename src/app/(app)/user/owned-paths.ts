/**
 * The URLs that the converted `/app` and `/user` shells are allowed to represent.
 *
 * Every `page.tsx` in this group must appear here. This is the manifest the
 * review-time check in `e2e/08-app-route-group.spec.ts` (APP-GROUP-010) reads, and
 * it is deliberately NOT what `AppShell` passes to `AppProviders` — see
 * app-shell.tsx for why owning the whole set would break intra-group navigation.
 *
 * Dynamic segments are written as the App Router spells them (`[tripId]`), which
 * is what the test derives from the file tree.
 */
export const OWNED_APP_PATHS = [
  "/user",
  "/user/events/my-tickets",
  "/user/gallery",
  "/user/gallery/[tripId]",
  "/user/home",
  "/user/messages",
  "/user/my-bookings",
  "/user/payment-history",
  "/user/profile",
  "/user/settings",
  "/user/settings/payment-history",
  "/user/stories",
  "/user/stories/[postId]",
  "/user/stories/edit/[postId]",
  "/user/stories/new",
  "/user/trips",
  "/user/trips/[tripId]",
  "/user/trips/[tripId]/map",
  "/user/trips/[tripId]/overview",
  "/user/trips/edit/[trip_id]",
  "/user/trips/new",
  "/user/wishlist",
] as const;
