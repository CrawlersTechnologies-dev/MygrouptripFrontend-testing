import React, { Suspense } from "react";
import { BrowserRouter, useLocation } from "react-router-dom";
import { WorkspaceProvider } from "@/contexts/WorkspaceContext";
import { TripCompareProvider } from "@/contexts/TripCompareContext";
import { CartProvider } from "@/contexts/CartContext";
import ThemeManager from "@/components/ThemeManager";
import UnifiedChatDrawer from "@/components/chat/UnifiedChatDrawer";
import InitialPageLoader from "@/components/common/InitialPageLoader";
import { finishNavigation } from "@/lib/navigationProgress";
import { trackPageView } from "@/lib/analyticsTracker";

function AnalyticsRouteTracker() {
  const location = useLocation();
  React.useEffect(() => {
    finishNavigation(location.pathname + location.search);
    trackPageView(location.pathname + location.search, document.title);
  }, [location]);
  return null;
}

/**
 * The provider shell that used to live inline in App.jsx.
 *
 * Extracted in Phase 3 so that a surface can be a real App Router route while
 * keeping the exact provider context the SPA has always had. Without this,
 * `WorkspaceProvider` / `CartProvider` and the router would
 * be unreachable from a server route, and the page would silently lose auth
 * state, toasts and the chat drawer.
 *
 * Rendered by:
 *   - src/App.jsx                     (the React Router SPA, all 117 routes)
 *   - src/app/page.tsx                (Home, converted to a server route)
 *   - src/app/(app)/user/app-shell.tsx (the converted /app route group)
 *
 * The `future` flags on BrowserRouter are carried over verbatim from App.jsx
 * so router behaviour is unchanged.
 */
/**
 * Makes react-router navigation inside a converted App Router route perform a
 * real navigation.
 *
 * Why this is needed: on a server route we mount `BrowserRouter` (so the shared
 * provider tree and any `useLocation` consumers keep working) but we do NOT mount
 * the SPA's `<Routes>`. A react-router `<Link>` calls `preventDefault()` and then
 * `pushState`, so the address bar changes to e.g. `/destinations/goa` while
 * React keeps rendering the old screen — the user gets a URL that lies about what
 * is on screen, and Next's route tree is now out of sync with the URL.
 *
 * `hardNavigateFrom` names the URL(s) that the mounted tree is allowed to
 * represent. Any navigation that leaves them is a navigation the SPA cannot
 * serve, so we hand it to the browser and let Next resolve it (a real route, or
 * the `[...slug]` shell). The SPA passes nothing and is therefore unaffected.
 *
 * It accepts a string or an array of strings. An array is only correct when one
 * document genuinely serves several URLs. The converted `/app` route group
 * deliberately does NOT use it: each page there is its own Next document, so a
 * move between them always needs the hard navigation, and owning the sibling
 * paths would just make the bridge stand down. See
 * `src/app/(app)/user/app-shell.tsx`.
 *
 * Defaults to `null` so the prop is genuinely optional; the SPA omits it.
 *
 * The decision reads `window.location` rather than the router's location on
 * purpose: after a *Next* client-side navigation the newly mounted tree can see
 * a stale react-router location, and trusting it would trigger a spurious reload
 * back to the previous URL. `window.location` is always accurate; the router
 * location is used only as a re-render trigger.
 */
function normalizePath(p) {
  if (!p) return "";
  const [base] = p.split(/[?#]/);
  const trimmed = base.replace(/\/+$/, "");
  return trimmed === "" ? "/" : trimmed;
}

function RouteExitBridge({ ownedPath }) {
  const location = useLocation();
  const initialUrlRef = React.useRef(
    typeof window !== "undefined" ? window.location.href : ""
  );

  const owned = React.useMemo(
    () => (Array.isArray(ownedPath) ? ownedPath : ownedPath ? [ownedPath] : []),
    [ownedPath],
  );

  React.useEffect(() => {
    if (owned.length === 0) return;

    const currentPath = normalizePath(window.location.pathname);
    const currentFull = window.location.pathname + window.location.search;

    const isMatch = owned.some((target) => {
      if (!target) return false;
      // If the target explicitly specifies a query string, match against pathname + search
      if (target.includes("?")) {
        return target === currentFull;
      }
      // Otherwise match against normalized pathname (ignoring query strings and trailing slashes)
      return normalizePath(target) === currentPath;
    });

    if (isMatch) return;

    // Prevent reload loops: never trigger a reload if the browser URL hasn't changed
    // since this bridge component mounted
    if (typeof window !== "undefined" && window.location.href === initialUrlRef.current) {
      return;
    }

    window.location.replace(window.location.href);
  }, [location, owned]);

  return null;
}

export default function AppProviders({ children, hardNavigateFrom = null }) {
  React.useEffect(() => {
    if (typeof document !== "undefined") {
      document.body.classList.add("mgt-hydrated");
    }
    if (typeof window !== "undefined" && window.localStorage) {
      try {
        window.localStorage.removeItem("mgt_cart");
        window.localStorage.removeItem("mgt_consent_settings");
        window.localStorage.removeItem("mgt_wishlist");
        window.localStorage.removeItem("mgt_guest_wishlist");
        window.localStorage.removeItem("mgt_user_location");
      } catch { }
    }
  }, []);

  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <WorkspaceProvider>
        <TripCompareProvider>
          <CartProvider>
            <ThemeManager />
            <AnalyticsRouteTracker />
            <RouteExitBridge ownedPath={hardNavigateFrom} />
            <Suspense fallback={<InitialPageLoader />}>
              {children}
            </Suspense>
            <UnifiedChatDrawer />
            {/* No <Toaster> here. `src/app/providers.tsx` already renders one for
                the whole app, and the SPA is mounted *inside* that layout via
                SpaShell, so both instances used to be live at once and every toast
                rendered twice — which is what made the admin block/unblock and
                delete tests fail on a strict-mode violation against two identical
                toast nodes. A second Toaster is a duplicate, not a fallback:
                sonner's `toast()` publishes to every mounted container. */}
          </CartProvider>
        </TripCompareProvider>
      </WorkspaceProvider>
    </BrowserRouter>
  );
}
