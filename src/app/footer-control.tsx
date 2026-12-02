"use client";

import { usePathname } from "next/navigation";
import HomeFooter from "@/components/home/HomeFooter";

/**
 * FooterControl
 *
 * Centrally manages the visibility and lifecycle of the primary landing footer.
 * Rendered persistently in `src/app/layout.tsx` (root layout) below `{children}`.
 *
 * Control Matrix:
 * - Hidden on `/user/*` (authenticated traveler cockpit uses AppLayout with sidebar & bottom nav).
 * - Hidden on `/admin/*` (dedicated admin portal uses AdminLayout).
 * - Hidden on standalone split-screen auth pages (/verify-otp, /reset-password, /forgot-password).
 * - Rendered on all public marketplace, discovery, legal, and SEO routes.
 */
export default function FooterControl() {
  const pathname = usePathname() || "";

  // 1. In-app traveler pages (sidebar + bottom nav owned by AppLayout)
  if (pathname.startsWith("/app") || pathname.startsWith("/user")) {
    return null;
  }

  // 2. Dedicated admin portal (admin sidebar + top bar owned by AdminLayout)
  if (pathname.startsWith("/admin")) {
    return null;
  }

  // 3. Standalone split-screen auth flows (AuthLayout owns full viewport)
  if (
    pathname === "/verify-otp" ||
    pathname === "/reset-password" ||
    pathname === "/forgot-password"
  ) {
    return null;
  }

  // Light Option B footer on every public page (change document, item 11).
  return <HomeFooter />;
}
