import type { Metadata } from "next";
import AppIndexRedirect from "../app-index-redirect";

/**
 * `/user/home` — a legacy alias the SPA redirected to `/user/trips`
 * (`<Route path="home" element={<Navigate to="/user/trips" replace />} />`).
 *
 * Kept so the URL keeps resolving. Plan §4.1 makes public URL preservation a hard
 * constraint, and although this one is authenticated, dropping it would turn a
 * bookmarked URL into a 404 for no gain.
 */
export const metadata: Metadata = {
  robots: { index: false, follow: false, nocache: true },
};

export default function AppHomePage() {
  return <AppIndexRedirect to="/user/trips" />;
}
