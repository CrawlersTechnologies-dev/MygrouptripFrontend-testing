import type { Metadata } from "next";
import AppShellGate from "./app-shell-gate";

/**
 * Layout for the authenticated traveler app, `/user/*`.
 *
 * ## Why the route group
 *
 * The URL segment is `app`, so without a group the file would live at
 * `src/app/app/layout.tsx` — valid, but it reads as though the authenticated
 * area is nested inside the App Router root. `(app)` groups the segment without
 * contributing it to the URL, so the tree stays `src/app/(app)/user/...` while
 * the route is still `/user/...`. This is the naming note in plan §3.1.
 *
 * ## What is deliberately NOT here
 *
 * No `generateMetadata` and no JSON-LD. Plan §4 classifies authenticated
 * surfaces as "Client components, no SEO requirement" — these pages must never
 * be indexed, and the root layout's robots directive plus `middleware.ts`
 * already cover the group. Adding per-page metadata here would only invite a
 * route to be indexed by accident.
 *
 * The auth boundary is `AppGuard` inside `AppShell`, not this file: the decision
 * depends on client-side auth state, and the same pattern is already used by
 * `app/public-gate.tsx`.
 *
 * The shell is reached through `AppShellGate`, which marks it `ssr: false`.
 * That is required, not an optimisation: `AppLayout` reaches for `document`
 * during render, so a server pass throws. See app-shell-gate.tsx.
 */
export const metadata: Metadata = {
  // Belt-and-braces with middleware: a stray crawler must never see an indexable
  // authenticated shell.
  robots: { index: false, follow: false, nocache: true },
};

export default function AppGroupLayout({ children }: { children: React.ReactNode }) {
  return <AppShellGate>{children}</AppShellGate>;
}
