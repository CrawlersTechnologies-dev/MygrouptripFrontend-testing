import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import SEOHead from "@/components/SEOHead";
import { Users2, MessageCircle, MapPinned, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import HomeTripCard from "@/components/home/HomeTripCard";
import { usePlanTrip } from "@/components/home/HomeHeader";
import { ListingHeader, ListingSearch, FilterPanel, ActiveChips, SortSelect, MONTH_OPTIONS, DURATION_OPTIONS } from "@/components/listing/ListingKit";
import { getSeatCapacity, getSeatsLeft } from "@/lib/agencyTrip";
import MarketplaceCardSkeleton from "@/components/common/MarketplaceCardSkeleton";
import TripOrganizerModal from "@/components/modals/TripOrganizerModal";
import { useMarketplaceTrips } from "@/hooks/marketplace/useMarketplaceTrips";
import { isActiveDeparture } from "@/lib/tripLifecycle";
import { matchesDepartureSearch } from "@/lib/marketplaceSearch";
import { MarketplaceTrip, OrganizerModalData } from "@/types/marketplace";
import TripsEmptyState from "@/components/common/TripsEmptyState";

/**
 * `withSEO={false}` is used by the converted App Router route
 * (`src/app/community-trips/page.tsx`), which emits the head itself via
 * `generateMetadata` + JSON-LD in the server component. Leaving `<SEOHead>` on
 * would make react-helmet-async write a second, competing set of tags after
 * hydration.
 */
export const PublicCommunityTrips: React.FC<{ withSEO?: boolean; isAppView?: boolean }> = ({
  withSEO = true,
  isAppView = false,
}) => {

  const { trips, loading, error, refetch } = useMarketplaceTrips("community");
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedModalOrganizer, setSelectedModalOrganizer] = useState<OrganizerModalData | null>(null);
  const [searchQuery, setSearchQuery] = useState(searchParams.get("destination") || "");
  useEffect(() => {
    setSearchQuery(searchParams.get("destination") || "");
  }, [searchParams]);
  const clearSearch = () => {
    setSearchQuery("");
    setSearchParams({}, { replace: true });
  };
  const planTrip = usePlanTrip();
  const [sort, setSort] = useState("soonest");
  const setParam = (key: string, val: string) => {
    const next = new URLSearchParams(searchParams);
    if (val) next.set(key, val);
    else next.delete(key);
    setSearchParams(next, { replace: true });
  };
  const onSearch = (val: string) => {
    setSearchQuery(val);
    setParam("destination", val);
  };

  const filteredTrips = trips.filter((t: MarketplaceTrip) => {
    // Exclude completed / started / past departures - only show active upcoming trips
    if (!isActiveDeparture(t)) {
      return false;
    }
    if (!matchesDepartureSearch(t, searchParams)) return false;

    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const nameMatch = (t.title || t.name || "").toLowerCase().includes(q);
    const destMatch = (t.destination || t.location || "").toLowerCase().includes(q);
    const startMatch = (t.start_location || "").toLowerCase().includes(q);
    const hostMatch = (t.host_name || t.host_display_name || t.agency_name || "").toLowerCase().includes(q);
    return nameMatch || destMatch || startMatch || hostMatch;
  }).filter((t: MarketplaceTrip) => {
    if (searchParams.get("open") !== "1") return true;
    const left = getSeatsLeft(t);
    return left == null || left > 0;
  });

  const timeOf = (t: MarketplaceTrip) => {
    const v = new Date(String(t.travel_date || t.start_date || "")).getTime();
    return Number.isFinite(v) ? v : Number.MAX_SAFE_INTEGER;
  };
  const fillOf = (t: MarketplaceTrip) => {
    const cap = getSeatCapacity(t);
    const left = getSeatsLeft(t);
    return cap && left != null ? (cap - left) / cap : 0;
  };
  const sortedTrips = [...filteredTrips].sort(
    sort === "filling" ? (a, b) => fillOf(b) - fillOf(a) : sort === "spots" ? (a, b) => (getSeatsLeft(b) ?? 0) - (getSeatsLeft(a) ?? 0) : (a, b) => timeOf(a) - timeOf(b)
  );
  const labelOf = (opts: { value: string; label: string }[], v: string) => opts.find((o) => o.value === v)?.label || v;
  const chips = [
    searchQuery && { key: "q", label: `“${searchQuery}”`, onRemove: () => onSearch("") },
    searchParams.get("month") && { key: "m", label: labelOf(MONTH_OPTIONS, searchParams.get("month") || ""), onRemove: () => setParam("month", "") },
    searchParams.get("duration") && { key: "d", label: labelOf(DURATION_OPTIONS, searchParams.get("duration") || ""), onRemove: () => setParam("duration", "") },
    searchParams.get("open") === "1" && { key: "o", label: "Spots available", onRemove: () => setParam("open", "") },
    searchParams.get("travellers") && { key: "t", label: `${searchParams.get("travellers")} travellers`, onRemove: () => setParam("travellers", "") },
  ].filter(Boolean) as { key: string; label: string; onRemove: () => void }[];
  const groups = [
    { id: "month", label: "Month", options: MONTH_OPTIONS, value: searchParams.get("month") || "", onChange: (v: string) => setParam("month", v) },
    { id: "duration", label: "Trip length", options: DURATION_OPTIONS, value: searchParams.get("duration") || "", onChange: (v: string) => setParam("duration", v) },
    { id: "open", type: "toggle", label: "Availability", text: "Only trips with spots left", value: searchParams.get("open") === "1", onChange: (v: boolean) => setParam("open", v ? "1" : "") },
  ];

  return (
    <div className={isAppView ? "mx-auto w-full max-w-7xl space-y-6 p-6 font-sans md:p-12" : "min-h-screen bg-white font-sans text-slate-900"}>
      {withSEO && (
        <SEOHead
          title="Community Trips & Group Travel | Join Trips | MyGroupTrip"
          description="Discover and join community-hosted group trips. Connect with travel companions, coordinate itineraries, and explore destinations together on MyGroupTrip."
          canonical="https://www.mygrouptrip.in/community-trips"
          schema={{
            "@context": "https://schema.org",
            "@graph": [
              {
                "@type": "WebPage",
                "@id": "https://www.mygrouptrip.in/community-trips#webpage",
                url: "https://www.mygrouptrip.in/community-trips",
                name: "Community Trips & Group Travel | Join Trips | MyGroupTrip",
                description: "Discover and join community-hosted group trips. Connect with travel companions, coordinate itineraries, and explore destinations together on MyGroupTrip.",
                isPartOf: { "@id": "https://www.mygrouptrip.in/#website" }
              },
              {
                "@type": "BreadcrumbList",
                "@id": "https://www.mygrouptrip.in/community-trips#breadcrumb",
                itemListElement: [
                  { "@type": "ListItem", position: 1, name: "Home", item: "https://www.mygrouptrip.in/" },
                  { "@type": "ListItem", position: 2, name: "Community Trips & Group Travel", item: "https://www.mygrouptrip.in/community-trips" }
                ]
              }
            ]
          }}
        />
      )}

      {!isAppView && (
        <ListingHeader
          crumbs={[{ label: "Home", to: "/" }, { label: "Community trips" }]}
          title="Community trips"
          subtitle="Trips planned by travellers, open for anyone to join. Free to join: pick a trip, meet the group, travel together."
          accent="#4F46E5"
        >
          <ListingSearch
            value={searchQuery}
            onChange={onSearch}
            placeholder="Search by destination, route or host"
            extra={
              <button type="button" onClick={planTrip} className="flex h-12 shrink-0 items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-5 text-sm font-extrabold text-white hover:bg-indigo-700">
                <Plus className="h-4 w-4" aria-hidden="true" /> Plan a trip
              </button>
            }
          />
          <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold text-slate-700">
            <li className="flex items-center gap-2"><Users2 className="h-4 w-4 text-indigo-600" aria-hidden="true" />Free to join</li>
            <li className="flex items-center gap-2"><MessageCircle className="h-4 w-4 text-indigo-600" aria-hidden="true" />Group chat before you go</li>
            <li className="flex items-center gap-2"><MapPinned className="h-4 w-4 text-indigo-600" aria-hidden="true" />Live location on the trip</li>
          </ul>
        </ListingHeader>
      )}

      <main className={isAppView ? "w-full space-y-6" : "mx-auto flex w-full max-w-7xl gap-8 px-4 py-6 sm:px-6 sm:py-8 lg:px-8"}>
        {!isAppView && <FilterPanel mode="sidebar" groups={groups} activeCount={chips.length} resultCount={sortedTrips.length} onReset={clearSearch} />}
        <section className="min-w-0 flex-1" aria-label="Community trips">
          {isAppView && (
            <div className="mb-4"><ListingSearch value={searchQuery} onChange={onSearch} placeholder="Search by destination, route or host" /></div>
          )}
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-semibold text-slate-600" aria-live="polite">
              {loading ? "Loading trips…" : <><strong className="text-slate-900">{sortedTrips.length}</strong> open {sortedTrips.length === 1 ? "trip" : "trips"}</>}
            </p>
            <div className="flex items-center gap-2">
              <div className="lg:hidden"><FilterPanel mode="button" groups={groups} activeCount={chips.length} resultCount={sortedTrips.length} onReset={clearSearch} /></div>
              <SortSelect value={sort} onChange={setSort} options={[{ value: "soonest", label: "Departing soonest" }, { value: "filling", label: "Filling fast" }, { value: "spots", label: "Most spots left" }]} />
            </div>
          </div>
          <div className="mb-5"><ActiveChips items={chips} onReset={clearSearch} /></div>

          {loading ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {[...Array(6)].map((_, i) => <MarketplaceCardSkeleton key={i} />)}
            </div>
          ) : error ? (
            <div role="alert" className="space-y-3 rounded-3xl border border-slate-200 bg-white p-8 text-center">
              <h2 className="text-lg font-extrabold">Trips could not be loaded</h2>
              <p className="text-slate-600">Please try again. This does not mean there are no departures.</p>
              <Button onClick={() => refetch()}>Try again</Button>
            </div>
          ) : sortedTrips.length === 0 ? (
            <TripsEmptyState
              variant="community"
              title="No community trips found"
              subtitle={chips.length ? "Try a different destination or clear the filters." : "No community trips listed right now. Be the first to plan one!"}
              primaryAction={
                chips.length
                  ? { label: "Clear filters", onClick: clearSearch, className: "btn btn-outline btn-sm rounded-xl text-xs font-semibold mt-2 cursor-pointer" }
                  : { label: "Plan a trip", onClick: planTrip, className: "rounded-xl font-bold bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer px-4 py-2 text-xs inline-flex items-center justify-center transition-colors mt-2" }
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {sortedTrips.map((trip: MarketplaceTrip) => (
                <HomeTripCard key={trip.trip_id} trip={trip} isCommunity onOpenOrganizer={setSelectedModalOrganizer} />
              ))}
            </div>
          )}
        </section>
      </main>

      {/* Host Profile Modal */}
      <TripOrganizerModal
        isOpen={Boolean(selectedModalOrganizer)}
        onClose={() => setSelectedModalOrganizer(null)}
        organizer={selectedModalOrganizer}
        allTrips={trips}
      />
    </div>
  );
};

export default PublicCommunityTrips;
