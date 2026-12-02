"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import InitialPageLoader from "@/components/common/InitialPageLoader";

/**
 * Client-side redirect for the `/app` index aliases.
 *
 * The SPA served these as `<Route index element={<Navigate to="/user/trips" replace />} />`
 * — a 200 that swaps the URL in place, with no HTTP redirect involved. A server
 * `redirect()` would answer 307 instead, so this keeps the observable behaviour
 * identical.
 *
 * `replace` semantics come from the App Router's own `router.replace`, which
 * leaves no history entry for the alias — matching react-router's `replace`, so
 * Back does not bounce the user between `/app` and `/user/trips`. The destination
 * is a sibling route in this same group, so this is a soft navigation and the
 * shell above stays mounted.
 *
 * ## Why it waits for auth
 *
 * In the SPA this redirect sat *inside* `<ProtectedRoute>`, so an
 * unauthenticated visit to `/app` was turned away by the guard first and landed
 * on `/login?redirect=%2Fapp` — the alias the user actually requested.
 *
 * Here the guard lives in the group layout, i.e. this component's *parent*, and
 * React runs child effects before parent effects. Without the `user` check this
 * would fire first, bounce to `/user/trips`, and only then be turned away by the
 * guard on the next page — producing `/login?redirect=%2Fapp%2Ftrips`. Gating on
 * `user` restores the original ordering, and the guard owns the unauthenticated
 * case exactly as it does everywhere else in the group.
 */
export default function AppIndexRedirect({ to }: { to: string }) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading || !user) return;
    router.replace(to);
  }, [loading, user, to, router]);

  if (loading) return <InitialPageLoader message="Authenticating session..." />;

  // Either the guard is about to take over, or auth failed outright. Both end
  // with a navigation away from here, so the loader is the correct steady state.
  return <InitialPageLoader message="Loading..." />;
}
