"use client";

import { usePathname } from "next/navigation";
import { useSelector } from "react-redux";
import HomeHeader from "@/components/home/HomeHeader";
import { useAuth } from "@/contexts/AuthContext";
import useNotificationsSocket from "@/hooks/useNotificationsSocket";
import PublicBottomNav from "@/components/landingpage/PublicBottomNav";

/**
 * NavbarControl
 *
 * Centrally manages the visibility and lifecycle of the primary navigation bar.
 * Rendered persistently in `src/app/layout.tsx` (root layout) so the Navbar stays
 * mounted across public route navigations without re-rendering or unmounting.
 *
 * Control Matrix:
 * - Shown on `/user/*` too: signed-in travellers keep the same header as guests,
 *   except inside a trip workspace (`/user/trips/:tripId`).
 * - Hidden on `/admin/*` (dedicated admin portal uses AdminLayout).
 * - Hidden on standalone split-screen auth pages (/verify-otp, /reset-password, /forgot-password).
 * - Rendered on all public discovery, marketplace, legal, and SEO routes.
 */
function hidesPublicNavigation(pathname: string) {
  // 1. Dedicated admin portal (admin sidebar + top bar owned by AdminLayout)
  if (pathname.startsWith("/admin")) return true;

  // 2. Standalone split-screen auth flows (AuthLayout owns full viewport)
  return (
    pathname === "/verify-otp" ||
    pathname === "/reset-password" ||
    pathname === "/forgot-password"
  );
}

/** `/user/trips/:tripId` workspace, which has its own trip bar and tools. */
export function isTripWorkspacePath(pathname: string) {
  const match = /^\/(?:app|user)\/trips\/([^/]+)$/.exec(pathname);
  return Boolean(match && match[1] !== "new");
}

export default function NavbarControl() {
  const pathname = usePathname() || "";
  const { user: authUser } = useAuth();
  const reduxUser = useSelector((state: { auth?: { user?: unknown } }) => state.auth?.user);
  const hidden = hidesPublicNavigation(pathname);

  // Owned here rather than by Navbar so entering or leaving a trip workspace,
  // which drops the header, keeps the one socket that carries SOS alerts open.
  useNotificationsSocket(Boolean(authUser || reduxUser) && !hidden);

  // A trip workspace is a focused screen: AppLayout draws its own bar with the
  // way back to My Trips and the account menu.
  if (hidden || isTripWorkspacePath(pathname)) return null;
  // Option B header on every customer page (homepage included).
  return <HomeHeader />;
}

/** Mobile bottom navigation, shown with the Navbar except inside a trip workspace. */
export function PublicBottomNavControl() {
  const pathname = usePathname() || "";
  if (hidesPublicNavigation(pathname) || isTripWorkspacePath(pathname)) return null;
  // AppLayout's scroll area already pads for the bar inside /app and /user.
  return <PublicBottomNav withSpacer={!pathname.startsWith("/app") && !pathname.startsWith("/user")} />;
}
