import React, { useEffect, useState } from "react";
import { useParams as useRouterParams, useNavigate, useLocation } from "react-router-dom";
import { useParams as useNextParams, usePathname, useRouter } from "next/navigation";
import { getPublicTripSummary, getTrip, getTripRequests, formatApiError } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Loader2, ArrowLeft, AlertCircle, Compass } from "lucide-react";
import IndividualTripOverview from "@/components/trip/IndividualTripOverview";
import TourOperatorTripDetails from "@/screens/marketplace/TourOperatorTripDetails";
import { isCommercialTrip, isCommunityTrip } from "@/lib/tripClassification";
import SEOHead from "@/components/SEOHead";
import TripOverviewSkeleton from "@/components/common/TripOverviewSkeleton";
import { generateTripMetadata } from "@/lib/seo/metadataGenerators";
import useTripInventorySocket from "@/hooks/useTripInventorySocket";
import { applyTripInventory, getTripSocketId } from "@/lib/tripInventory";

/**
 * This screen is mounted by three App Router pages:
 *
 *   - `/user/trips/:tripId/overview`  — persistent `/app` shell
 *   - `/community-trips/:slug`
 *   - `/:operatorSlug/:tripSlug`
 *
 * The three native routes mount `AppProviders`, which provides a `BrowserRouter`
 * with **no `<Routes>` inside it** (it exists only so shared components can call
 * `useLocation`). React Router's `useParams` therefore returns `{}` on all of
 * them: `matches` is empty, so there is no match to read params from.
 *
 * That is why the `router` prop exists and why it selects BOTH the param source
 * and the navigation source. Reading params from the wrong router is only half
 * the bug: navigating with the wrong one changes the URL without changing the
 * rendered route, because the Next route tree is the only thing that decides
 * what is on screen. A prop that picked params from one router and navigation
 * from the other would reintroduce exactly that.
 *
 * Every caller passes `router="next"`; the `"spa"` default is a leftover from
 * when `src/App.jsx` also mounted this screen.
 *
 * Every hook is called unconditionally on both sides — the tree that does not own
 * the route simply returns empty values — because conditionally calling hooks
 * would break the rules of hooks the moment the same component instance saw a
 * different router. `useSearchParams` is deliberately avoided: it forces a
 * `<Suspense>` boundary.
 *
 * `withSEO` is passed `false` by every native route. The server `generateMetadata`
 * already emitted the authoritative head, and `SEOHead` writes through
 * react-helmet-async after hydration, which would overwrite it.
 */
export default function TripOverview({ router = "spa", withSEO = true, initialTrip = null }) {
  const isNextRouter = router === "next";

  const routerParams = useRouterParams();
  const nextParams = useNextParams();
  const params = isNextRouter ? nextParams : routerParams;

  const tripId = params.tripId;
  const operatorSlug = params.operatorSlug;
  const tripSlug = params.tripSlug;
  const slug = params.slug;

  const resolvedIdentifier = slug || tripSlug || tripId;

  const routerNavigate = useNavigate();
  const nextRouter = useRouter();
  const routerLocation = useLocation();
  const nextPathname = usePathname();

  const navigate = (to, options) => {
    if (!isNextRouter) return routerNavigate(to, options);
    return options?.replace ? nextRouter.replace(to) : nextRouter.push(to);
  };

  // Only the public branch reads `search`, and there react-router's location is
  // the live one, so a single source is enough.
  const location = { pathname: isNextRouter ? nextPathname : routerLocation.pathname, search: routerLocation.search };
  const { user } = useAuth();

  const [loading, setLoading] = useState(!initialTrip);
  const [summary, setSummary] = useState(initialTrip || null);
  useTripInventorySocket(getTripSocketId(summary), payload => {
    setSummary(previous => applyTripInventory(previous, payload));
  }, Boolean(summary) && !loading);
  const [error, setError] = useState(null);

  const [joinRequests, setJoinRequests] = useState([]);
  const [loadingRequests, setLoadingRequests] = useState(false);

  // The App Router's authenticated trip pages live under /user/trips (the old
  // SPA used /app). Private trips must use the authenticated trip endpoint,
  // while public canonical routes use the public summary endpoint.
  const isAppTripRoute =
    location.pathname.startsWith("/app") || location.pathname.startsWith("/user/trips/");
  const isPublicRoute = !isAppTripRoute;

  const fetchSummary = async () => {
    if (!initialTrip) setLoading(true);
    setError(null);
    try {
      const data = isAppTripRoute
        ? await getTrip(resolvedIdentifier)
        : (operatorSlug && (tripSlug || slug))
          ? await getPublicTripSummary(operatorSlug, tripSlug || slug)
          : await getPublicTripSummary(resolvedIdentifier);

      setSummary(data);

      // Public summaries may expose the slug as trip_id. Mutations require db_trip_id.
      const resolvedTripId = data?.db_trip_id || data?.trip_id || data?.id || tripId;
      const isCommunity = isCommunityTrip(data);

      // Canonical URL auto-upgrade for public routes
      if (isPublicRoute && data) {
        if (isCommunity && data.slug) {
          const canonicalPath = `/community-trips/${data.slug}`;
          if (location.pathname !== canonicalPath && !location.pathname.startsWith(`/community-trips/${data.slug}`)) {
            navigate(`${canonicalPath}${location.search}`, { replace: true });
          }
        } else if (!isCommunity && data.operator_slug && (data.slug || data.trip_id || data.id || tripId)) {
          const targetSlug = data.slug || data.trip_id || data.id || tripId;
          const canonicalPath = `/${data.operator_slug}/${targetSlug}`;
          if (location.pathname !== canonicalPath && !location.pathname.startsWith(`/${data.operator_slug}/${targetSlug}`)) {
            navigate(`${canonicalPath}${location.search}`, { replace: true });
          }
        }
      } else if (!isPublicRoute && data) {
        // Keep internal app routes cleanly on the 16-digit trip ID (e.g. /user/trips/trip_0000000000000010/overview)
        const canonicalId = data.public_trip_id || data.slug;
        if (canonicalId && tripId && tripId !== canonicalId) {
          const canonicalAppPath = location.pathname.includes('/overview')
            ? `/user/trips/${canonicalId}/overview`
            : `/user/trips/${canonicalId}`;
          if (location.pathname !== canonicalAppPath) {
            navigate(`${canonicalAppPath}${location.search}`, { replace: true });
          }
        }
      }

      const isHost = user?.user_id && (data?.leader_id === user.user_id || data?.creator_id === user.user_id);
      if (isHost && resolvedTripId) {
        setLoadingRequests(true);
        try {
          const reqs = await getTripRequests(resolvedTripId);
          setJoinRequests(Array.isArray(reqs) ? reqs.filter((r) => r.request_status === "pending") : []);
        } catch (_) { }
        setLoadingRequests(false);
      }
    } catch (err) {
      if (!initialTrip) setError(formatApiError(err?.response?.data?.detail) || "Trip overview not found.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialTrip) return;
    if (resolvedIdentifier || (operatorSlug && (tripSlug || slug))) {
      fetchSummary();
    }
  }, [resolvedIdentifier, operatorSlug, tripSlug, slug, user?.user_id, initialTrip]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B1220] flex flex-col">
        <main className="flex-1">
          <TripOverviewSkeleton />
        </main>
      </div>
    );
  }

  if (error || !summary) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B1220] flex flex-col justify-between">
        <div className="p-6 md:p-12 max-w-3xl mx-auto space-y-4 my-auto">
          <Button variant="ghost" onClick={() => navigate(user ? "/user/trips" : "/trips")} className="rounded-xl">
            <ArrowLeft className="w-4 h-4 mr-2" /> Back to trips
          </Button>
          <Card className="p-8 rounded-3xl border-border text-center space-y-4 bg-card shadow-sm">
            <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 flex items-center justify-center mx-auto">
              <Compass className="w-6 h-6" />
            </div>
            <h2 className="font-display text-2xl font-bold text-foreground">{error || "Trip not found"}</h2>
            <p className="text-xs text-muted-foreground max-w-sm mx-auto">
              This trip departure may have concluded or is no longer publicly listed.
            </p>
            <Button onClick={() => navigate(user ? "/user/trips" : "/trips")} className="rounded-xl font-bold">
              Explore Active Trips
            </Button>
          </Card>
        </div>
      </div>
    );
  }

  const isAgencyTrip = isCommercialTrip(summary);
  const isPrivateTrip = summary?.visibility === "private" || !isPublicRoute;

  const tripMeta = generateTripMetadata(summary);

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B1220] flex flex-col">
      {withSEO && (
        <SEOHead
          title={tripMeta.title}
          description={tripMeta.description}
          canonical={tripMeta.canonical}
          ogType={tripMeta.ogType}
          ogImage={tripMeta.ogImage}
          noindex={isPrivateTrip || tripMeta.noindex}
          schema={tripMeta.schema}
        />
      )}
      <main className="flex-1 min-h-0">
        {isAgencyTrip ? (
          <TourOperatorTripDetails
            initialTrip={summary}
          />
        ) : (
          <IndividualTripOverview
            summary={summary}
            tripId={summary?.db_trip_id || summary?.trip_id || summary?.id || tripId}
            user={user}
            joinRequests={joinRequests}
            loadingRequests={loadingRequests}
            onRefresh={fetchSummary}
          />
        )}
      </main>
    </div>
  );
}
