import type { Metadata } from "next";
import AppIndexRedirect from "./app-index-redirect";

/**
 * `/app` — the authenticated shell's index. The SPA redirected this to
 * `/user/trips`; see app-index-redirect.tsx for why that stays a client-side
 * replace rather than becoming an HTTP redirect.
 */
export const metadata: Metadata = {
  robots: { index: false, follow: false, nocache: true },
};

export default function AppIndexPage() {
  return <AppIndexRedirect to="/user/trips" />;
}
