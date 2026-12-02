import { useCallback, useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

/**
 * Single source of truth for "which panel is showing" on a trip page.
 *
 * Backed by the URL's query string (?view=features&feature=chat) so that
 * AppLayout's sidebar (desktop) and TripDetail's own UI (mobile nav,
 * feature panel) can both read/drive it without any shared component
 * state or new routes. Navigating away from /user/trips/:tripId naturally
 * clears this since the query string goes with it.
 *
 * App Router notes:
 *  - `useSearchParams()` returns a ReadonlyURLSearchParams object directly
 *    (it is NOT a [params, setParams] tuple) and is `null` until the router
 *    is ready, so it must be read defensively.
 *  - Query writes are router.replace() calls; `scroll: false` keeps the cockpit
 *    from jumping when only the panel changes.
 *  - Writes rewrite the *current* pathname from `usePathname()` and swap only
 *    the query string, so a panel switch can never drop or mangle the trip id
 *    no matter which component drives it (AppLayout's sidebar and
 *    TripDetail's own UI both call this hook).
 */
export default function useTripView() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const query = useMemo(
    () => new URLSearchParams(searchParams ? searchParams.toString() : ""),
    [searchParams],
  );

  const view = query.get("view") === "features" ? "features" : "map";
  const activeFeatureId = query.get("feature");

  const commit = useCallback(
    (next) => {
      const search = next.toString();
      const path = pathname || "/user/trips";
      router.replace(search ? `${path}?${search}` : path, { scroll: false });
    },
    [router, pathname],
  );

  const selectMap = useCallback(() => {
    const next = new URLSearchParams(query.toString());
    next.delete("view");
    next.delete("feature");
    commit(next);
  }, [query, commit]);

  // Open the feature picker without jumping straight into one.
  const openFeatures = useCallback(() => {
    const next = new URLSearchParams(query.toString());
    next.set("view", "features");
    next.delete("feature");
    commit(next);
  }, [query, commit]);

  const selectFeature = useCallback(
    (id) => {
      const next = new URLSearchParams(query.toString());
      if (id) {
        next.set("view", "features");
        next.set("feature", id);
      } else {
        next.set("view", "features");
        next.delete("feature");
      }
      commit(next);
    },
    [query, commit],
  );

  return { view, activeFeatureId, selectMap, openFeatures, selectFeature };
}
