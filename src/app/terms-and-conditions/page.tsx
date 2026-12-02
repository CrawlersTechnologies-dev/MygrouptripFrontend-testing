"use client";

import StaticPageGate from "@/app/static-page-gate";

/**
 * `/terms-and-conditions` — page body only. The server-emitted head lives in `layout.tsx`; the
 * interactive body is behind `StaticPageGate`, which keeps `AppProviders` out of
 * the server render (it mounts a `BrowserRouter` and reads `document`, so a
 * server pass throws).
 */
export default function TermsPage() {
  return <StaticPageGate pagePath="/terms-and-conditions" />;
}
