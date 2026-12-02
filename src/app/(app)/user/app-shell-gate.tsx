"use client";

import dynamic from "next/dynamic";
import InitialLoader from "../../[...slug]/initial-loader";
import type { ReactNode } from "react";

/**
 * Client boundary for the whole `/app` route group.
 *
 * The group's shell (`AppProviders` -> `AppGuard` -> `AppLayout`) cannot be
 * server-rendered: `AppLayout` pulls in the drawer, avatar, cart and
 * notification components, which reach for `document` during render, so a
 * server pass fails with `ReferenceError: document is not defined`.
 *
 * That is not a defect to fix but the intended behaviour. These pages are
 * authenticated, plan §4 gives them no SEO requirement, and the SPA has always
 * rendered them client-only — so `ssr: false` reproduces today's behaviour
 * exactly and keeps the build green without auditing every component in the
 * shell for browser-only globals.
 *
 * `children` is threaded through the boundary rather than imported per page, so
 * each screen still gets its own boundary where it needs one and the group pays
 * for a single loader rather than a nested flash.
 */
const AppShell = dynamic(() => import("./app-shell"), {
  ssr: false,
  loading: () => <InitialLoader />,
});

export default function AppShellGate({ children }: { children: ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
