"use client";

import { clearLegacyStoredToken } from "@/lib/authSession";
import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { ACCOUNT_TYPES, getUserAccountType } from "@/lib/authNavigation";
import InitialPageLoader from "@/components/common/InitialPageLoader";
import SessionUnavailable from "@/components/common/SessionUnavailable";

/**
 * Auth gate for the converted `/app` route group
 * (`src/app/(app)/user/layout.tsx`).
 *
 * The Next equivalent of `src/components/ProtectedRoute.jsx`, and deliberately
 * rule-for-rule identical to it for the paths this group owns:
 *   1. auth still resolving  -> branded loader
 *   2. no user               -> drop the stale token, then either home (if the
 *                               user just signed out) or /login with a redirect
 *   3. ADMIN on /user/*       -> /admin/dashboard
 *
 * The redirects go through the App Router's `router.replace` rather than
 * `window.location.replace`. A react-router `<Navigate replace>` was never an
 * option here: this page is owned by the Next router but renders inside a
 * `BrowserRouter` (AppProviders, still needed by the public and admin SPA), and
 * letting react-router rewrite history behind Next's back left the App Router's
 * route state pointing at the old URL — the two-routers desync described in
 * app-shell.tsx.
 *
 * `/` is a native route, so that sign-out hop is now a soft client navigation.
 * `/login` and `/admin/dashboard` are still SPA-only, so Next treats them as
 * outside its manifest and hard-navigates — the same observable result as before,
 * reached without a hand-rolled document write.
 *
 * Rules 1–3 are the subset of `ProtectedRoute` that applies under `/app`. The
 * operator/event-host portal branches are unchanged and still live in the SPA.
 */
export default function AppGuard({ children }: { children: ReactNode }) {
  const { user, loading, sessionUnavailable } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;

    if (!user && sessionUnavailable) return;

    if (!user) {
      clearLegacyStoredToken();

      // An intentional sign-out should land on home without a login prompt.
      if (sessionStorage.getItem("mgt_just_logged_out")) {
        sessionStorage.removeItem("mgt_just_logged_out");
        router.replace("/");
        return;
      }

      // Read-only: this is the URL to hand back as ?redirect=, not a navigation.
      // It stays on `window` rather than usePathname/useSearchParams because
      // useSearchParams would force a <Suspense> boundary around the whole gate.
      const dest = window.location.pathname + (window.location.search || "");
      router.replace(`/login?redirect=${encodeURIComponent(dest)}`);
      return;
    }

    // Admins live in /admin; ProtectedRoute bounces them out of /app the same way.
    if (getUserAccountType(user) === ACCOUNT_TYPES.ADMIN) {
      router.replace("/admin/dashboard");
    }
  }, [loading, user, sessionUnavailable, router]);

  if (loading) return <InitialPageLoader message="Authenticating session..." />;
  if (!user && sessionUnavailable) return <SessionUnavailable />;
  if (!user) return <InitialPageLoader message="Redirecting to login..." />;

  return <>{children}</>;
}
