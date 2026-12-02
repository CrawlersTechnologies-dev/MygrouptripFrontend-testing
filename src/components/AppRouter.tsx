"use client";

import { createContext, useCallback, useContext, type ReactNode, type MouseEvent } from "react";
import { beginNavigation, finishNavigation } from "@/lib/navigationProgress";
import NextLink from "next/link";
import { useRouter } from "next/navigation";
import { Link as SpaLink } from "react-router-dom";
import { UNSAFE_NavigationContext } from "react-router";

/**
 * Navigation that works in both trees the app is made of.
 *
 * ## The problem
 *
 * A number of components render in *both* the native App Router `/app` group and
 * the React Router SPA that still owns the public, auth, event and admin routes:
 * `AuthContext`, `WorkspaceContext`, `Navbar`, `GoogleSignInButton`,
 * `IndividualTripOverview`, `TourOperatorTripDetails`, … Each of them used to
 * reach for react-router's `useNavigate`/`Link`, which is correct in the SPA and
 * silently broken in `/app`.
 *
 * "Silently broken" is the important part. Nothing throws. The click rewrites the
 * address bar and the screen underneath never changes, because react-router and
 * Next are two different navigation systems: Next patches `history.pushState` so
 * its own router stays in sync, but that patch does not make an App Router page
 * re-render for a subtree that the *other* router mounted. The user taps a link
 * and the URL changes to a page that never appears.
 *
 * Converting these components outright is not an option either — their SPA
 * instances still need react-router, and a component cannot tell which tree it
 * was mounted into by looking at props.
 *
 * ## The fix
 *
 * `AppShell` marks its subtree with `AppRouterProvider`. Anything below it is
 * under the App Router and must navigate with Next; anything else is in the SPA
 * and keeps using react-router.
 *
 * Using `UNSAFE_NavigationContext` allows inspecting whether React Router context
 * is available without calling `useNavigate()`, which would throw an invariant
 * error outside `<Router>`.
 *
 * `useSearchParams` is deliberately not used anywhere in here: it forces a
 * `<Suspense>` boundary, and these components render in trees without one.
 */

const AppRouterContext = createContext(false);

export function AppRouterProvider({ children }: { children: ReactNode }) {
  return <AppRouterContext.Provider value>{children}</AppRouterContext.Provider>;
}

/** True when the calling component is mounted under the native `/app` shell. */
export function useIsAppRouter() {
  return useContext(AppRouterContext);
}

const SPA_ROUTES = [
  "/login",
  "/register",
  "/forgot-password",
  "/verify-otp",
  "/reset-password",
  "/join",
  "/admin",
];

export function isSpaRoute(path: string | number): boolean {
  if (typeof path !== "string") return false;
  return SPA_ROUTES.some((prefix) => path === prefix || path.startsWith(`${prefix}/`) || path.startsWith(`${prefix}?`));
}

type NavigateOptions = { replace?: boolean };

/**
 * Drop-in replacement for react-router's `useNavigate`, covering the three call
 * shapes used in this codebase: `go(to)`, `go(to, { replace: true })` and
 * `go(-1)` for "back".
 */
export function useAppNavigate() {
  const isAppRouter = useIsAppRouter();
  const nextRouter = useRouter();
  const navContext = useContext(UNSAFE_NavigationContext);

  return useCallback(
    (to: string | number, options?: NavigateOptions) => {
      // If we are in App Router, or React Router context is missing, or the target
      // is a Next.js route (e.g. /tour-operators/:slug, /trips, etc.), navigate via Next.js
      // router for a smooth client-side transition without full page reloads.
      if (isAppRouter || !navContext?.navigator || !isSpaRoute(to)) {
        if (to === -1) return nextRouter.back();
        return options?.replace
          ? nextRouter.replace(String(to))
          : nextRouter.push(String(to));
      }
      // react-router types `to` as a path, but it accepts -1 at runtime to mean
      // "back" and several call sites rely on that, hence the cast.
      if (to === -1) return (navContext.navigator as any).go(-1);
      beginNavigation(String(to));
      try {
        return options?.replace
          ? (navContext.navigator as any).replace(String(to), options)
          : (navContext.navigator as any).push(String(to), options);
      } catch (error) {
        finishNavigation();
        throw error;
      }
    },
    [isAppRouter, nextRouter, navContext],
  );
}

/**
 * Drop-in replacement for react-router's `Link`.
 *
 * Takes `to` or `href` so existing call sites need no change and forwards the rest.
 * For any route owned by Next.js App Router (such as dynamic /tour-operators/:slug,
 * /trips, /user, etc.) it renders a `next/link`, which produces a soft client-side
 * App Router navigation with zero document reloads; elsewhere it stays a react-router `Link`.
 */
export function AppLink({
  to,
  href,
  children,
  ...rest
}: {
  to?: string;
  href?: string;
  children?: ReactNode;
  [key: string]: unknown;
}) {
  const isAppRouter = useIsAppRouter();
  const navContext = useContext(UNSAFE_NavigationContext);
  const target = to || href || "";

  if (isAppRouter || !navContext?.navigator || !isSpaRoute(target)) {
    return (
      <NextLink href={target} {...rest}>
        {children}
      </NextLink>
    );
  }

  return (
    <SpaLink to={target} {...rest} onClick={(event: MouseEvent<HTMLAnchorElement>) => {
      (rest.onClick as ((event: MouseEvent<HTMLAnchorElement>) => void) | undefined)?.(event);
      if (!event.defaultPrevented && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey
        && (!event.currentTarget.target || event.currentTarget.target === "_self") && !event.currentTarget.hasAttribute("download")) {
        beginNavigation(target);
      }
    }}>
      {children}
    </SpaLink>
  );
}

