"use client";

import type { ReactNode } from "react";
import AppProviders from "@/components/providers/AppProviders";
import AppLayout from "@/components/AppLayout";
import AppGuard from "./app-guard";
import { AppRouterProvider } from "@/components/AppRouter";

/**
 * Client shell for the `/app` route group.
 *
 * Mounted once by the persistent layout in `src/app/(app)/user/layout.tsx`, so it
 * survives every navigation within the group: switching from `/user/trips` to
 * `/user/profile`, or opening a trip cockpit, swaps one child while this shell and
 * every provider below it stay mounted. That is the whole point — a document
 * reload here would tear down Redux, React Query and the auth context and flash
 * the full-page loader on each tap.
 *
 * `AppProviders` supplies the auth, workspace, cart and compare contexts and still
 * mounts the `BrowserRouter` that the public, auth and admin SPA routes need.
 * `AppRouterProvider` wraps *it* rather than sitting inside it, so the contexts
 * `AppProviders` creates are covered by the marker too — see the note below.
 *
 * ## Why the bridge is disarmed
 *
 * The whole `/app` group is native now, so nothing under this shell navigates
 * with react-router any more:
 *
 *   - the shell itself (`AppLayout`, its trip bar and tabs, the public bottom nav) uses
 *     `next/link`, and a native `<Link>` move never touches `RouteExitBridge`, so
 *     it stays a soft App Router navigation — zero document requests, no remount
 *     (asserted by APP-GROUP-014);
 *   - the components that are shared with the SPA and still used to call
 *     react-router's `useNavigate`/`Link` now go through `useAppNavigate`/
 *     `AppLink` in `components/AppRouter.tsx`, which dispatches to Next in this
 *     subtree and to react-router in the SPA.
 *
 * Passing the whole `OWNED_APP_PATHS` list used to make the bridge stand down for
 * exactly the navigation it exists to catch, and passing the single served-at
 * path only papered over the shared components above: a react-router click there
 * changed the URL without re-rendering, because Next's `pushState` patch updates
 * the address bar without making an App Router page re-render for a subtree the
 * other router mounted. `scripts/audit-app-router-links.cjs` walks the import
 * graph to prove no such call site is left; it should report nothing but the
 * shim itself. (`TripOverview` picks its router through an explicit prop rather
 * than the shim, and is deliberately not part of that scan.)
 *
 * Redux, React Query, Helmet and Google OAuth are NOT repeated: they already sit
 * in the root layout (`src/app/providers.tsx`).
 *
 * `AppLayout` receives `children`; it no longer renders a react-router `<Outlet />`
 * because `src/App.jsx` no longer owns any `/app` route.
 */
export default function AppShell({ children }: { children: ReactNode }) {
  return (
    /* The marker has to sit ABOVE `AppProviders`, not inside it. `AppProviders`
       mounts a `BrowserRouter`, which makes react-router's `UNSAFE_NavigationContext`
       available to every context it wraps — `WorkspaceProvider` included. With the
       marker below, `WorkspaceContext` saw `isAppRouter === false` *and* an available
       react-router navigator, so `useAppNavigate` took the react-router branch
       (`WorkspaceContext.tsx:63`): the `navigate("/user/trips")` at line 182 moved the
       address bar without re-rendering the page. Same for `AuthContext`, which uses
       the shim too. Putting the marker outermost means everything inside the shell,
       including the providers, is unambiguously App-Router-owned. */
    <AppRouterProvider>
      <AppProviders hardNavigateFrom={null}>
        <AppGuard>
          <AppLayout>{children}</AppLayout>
        </AppGuard>
      </AppProviders>
    </AppRouterProvider>
  );
}
