"use client";

import { useEffect, type ReactNode } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { resolveAuthenticatedLandingUrl } from "@/lib/authNavigation";
import { ACCOUNT_TYPES } from "@/constants/accountTypes";
import InitialPageLoader from "@/components/common/InitialPageLoader";

/**
 * Auth gate for App Router server routes (Phase 3).
 *
 * Behaviourally identical to the SPA's `PublicRoute`, with one deliberate
 * difference: it performs a hard navigation instead of React Router's
 * `<Navigate replace>`.
 *
 * Why: these pages are owned by the Next.js router, but they render inside a
 * `BrowserRouter` (AppProviders) because components still depend on router
 * context. A React Router `<Navigate>` would rewrite history behind Next's
 * back, leaving the App Router's internal route state pointing at the old URL —
 * the classic two-routers desync. `window.location.replace` moves both routers
 * at once and leaves no extra history entry.
 *
 * While auth is resolving it renders the same branded loader `PublicRoute`
 * does, so the transition is visually identical.
 *
 * Signed-in travellers see public pages under the same header as guests; only
 * admin accounts are sent on to their portal.
 */
function isAdminAccount(user: { role?: string; account_type?: string } | null) {
  if (!user) return false;
  return String(user.role || "").trim().toUpperCase() === "ADMIN" || user.account_type === ACCOUNT_TYPES.ADMIN;
}

export default function PublicGate({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const redirectAdmin = !loading && isAdminAccount(user);

  useEffect(() => {
    if (redirectAdmin) {
      window.location.replace(resolveAuthenticatedLandingUrl(user));
    }
  }, [redirectAdmin, user]);

  if (redirectAdmin) return <InitialPageLoader message="Redirecting..." />;

  return <>{children}</>;
}
