import React, { useState, useEffect, useCallback } from "react";
import { useRouter, usePathname, useSearchParams as useNextSearchParams } from "next/navigation";
import SEOHead from "@/components/SEOHead";
import { Button } from "@/components/ui/button";
import HomeTripCard from "@/components/home/HomeTripCard";
import {
  ListingHeader, ListingSearch, FilterPanel, ActiveChips, SortSelect,
  MONTH_OPTIONS, DURATION_OPTIONS, BUDGET_OPTIONS,
} from "@/components/listing/ListingKit";
import MarketplaceCardSkeleton from "@/components/common/MarketplaceCardSkeleton";
import TripOrganizerModal from "@/components/modals/TripOrganizerModal";
import { useMarketplaceTrips } from "@/hooks/marketplace/useMarketplaceTrips";
import { isActiveDeparture } from "@/lib/tripLifecycle";
import { isCommercialTrip } from "@/lib/tripClassification";
import { matchesDepartureSearch, tripPricePerPerson } from "@/lib/marketplaceSearch";
import { getSeatCapacity, getSeatsLeft } from "@/lib/agencyTrip";
import { MarketplaceTrip, OrganizerModalData } from "@/types/marketplace";

import { generateExploreMetadata } from "@/lib/seo/metadataGenerators";
import { generateCollectionSchema } from "@/lib/seo/schemaGenerators";
import TripsEmptyState from "@/components/common/TripsEmptyState";


const CATEGORY_OPTIONS = [
  { value: "", label: "All Categories" },
  { value: "weekend", label: "Weekend Getaway" },
  { value: "trek", label: "Mountain Trek" },
  { value: "roadtrip", label: "Road Trip / Expedition" },
  { value: "beach", label: "Beach & Coastal" },
];
const VEHICLE_OPTIONS = [
  { value: "", label: "All Vehicles" },
  { value: "Tempo", label: "Tempo Traveller" },
  { value: "SUV", label: "4x4 SUV" },
  { value: "Bus", label: "Luxury Volvo / Bus" },
  { value: "Bike", label: "Motorcycle Expedition" },
];

const CATEGORY_KEYWORDS: Record<string, string[]> = {
  weekend: ["weekend", "getaway", "short trip", "2-day", "2 day", "3-day", "3 day"],
  trek: ["trek", "trekking", "hike", "hiking", "mountain", "climb", "trail", "circuit", "peak", "pass", "annapurna"],
  roadtrip: ["roadtrip", "road trip", "expedition", "overland", "safari", "drive", "convoy", "highway"],
  beach: ["beach", "coastal", "coast", "sea", "ocean", "island", "goa", "gokarna", "andamans"],
};

export function matchesTripCategory(t: MarketplaceTrip, category: string): boolean {
  if (!category || category === "all") return true;

  const target = category.toLowerCase();
  const raw = t as any;
  const tripType = (t.type || "").toLowerCase();
  const tripCategory = (t.trip_category || raw.category || "").toLowerCase();
  const title = (t.title || t.name || "").toLowerCase();
  const summary = (raw.summary || "").toLowerCase();
  const description = (t.description || "").toLowerCase();
  const destination = (t.destination || raw.destination_city || "").toLowerCase();
  const startLocation = (t.start_location || raw.start_city || "").toLowerCase();

  // 1. Explicit type/category match
  if (tripType === target || tripType.includes(target)) return true;
  if (tripCategory === target || tripCategory.includes(target)) return true;

  // 2. Keyword matching across all trip metadata fields
  const keywords = CATEGORY_KEYWORDS[target] || [target];
  const combinedText = `${tripType} ${tripCategory} ${title} ${summary} ${description} ${destination} ${startLocation}`;
  if (keywords.some((kw) => combinedText.includes(kw))) {
    return true;
  }

  // 3. Fallback for weekend trips: duration <= 3 days
  if (target === "weekend") {
    const days = t.duration_days || 0;
    if (days > 0 && days <= 3) return true;
  }

  return false;
}

/**
 * `withSEO` is passed as `false` by the App Router route that now owns this
 * page's head. `SEOHead` writes through react-helmet-async *after* hydration,
 * which would overwrite the tags the server already emitted in the initial HTML
 * — so the server route has to switch it off. The default keeps the original
 * behaviour for any remaining SPA caller.
 */
export const PublicTripsExplore: React.FC<{ withSEO?: boolean; initialTrips?: MarketplaceTrip[] }> = ({
  withSEO = true,
  initialTrips,
}) => {
  const router = useRouter();
  const pathname = usePathname() || "/trips";
  const nextSearchParams = useNextSearchParams();

  const [searchParams, setSearchParamsState] = useState<URLSearchParams>(() => {
    if (typeof window !== "undefined") {
      return new URLSearchParams(window.location.search);
    }
    return new URLSearchParams(nextSearchParams?.toString() || "");
  });

  const setSearchParams = useCallback((
    nextInit: URLSearchParams | Record<string, string>,
    options?: { replace?: boolean }
  ) => {
    const next = nextInit instanceof URLSearchParams
      ? new URLSearchParams(nextInit.toString())
      : new URLSearchParams(nextInit);

    setSearchParamsState(next);

    if (typeof window !== "undefined") {
      const qs = next.toString();
      // Ensure path is locked to /trips, never letting it slip to root /
      const currentPath = window.location.pathname.startsWith("/trips")
        ? window.location.pathname
        : (pathname?.startsWith("/trips") ? pathname : "/trips");
      const nextUrl = qs ? `${currentPath}?${qs}` : currentPath;

      if (options?.replace) {
        window.history.replaceState(null, "", nextUrl);
      } else {
        window.history.pushState(null, "", nextUrl);
      }
      try {
        router.replace(nextUrl, { scroll: false });
      } catch {
        // Safe fallback in non-router transition
      }
    }
  }, [pathname, router]);

  useEffect(() => {
    const handlePopState = () => {
      setSearchParamsState(new URLSearchParams(window.location.search));
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setSearchParamsState(new URLSearchParams(window.location.search));
    }
  }, [nextSearchParams]);

  const [destinationQuery, setDestinationQuery] = useState(searchParams.get("destination") || "");
  const [selectedType, setSelectedType] = useState(searchParams.get("type") || "");
  const [selectedVehicle, setSelectedVehicle] = useState(searchParams.get("vehicle") || "");
  const [sort, setSort] = useState(searchParams.get("sort") || "soonest");

  const { trips, loading, error, refetch } = useMarketplaceTrips("operator", undefined, initialTrips);

  // Modal State
  const [selectedModalOrganizer, setSelectedModalOrganizer] = useState<OrganizerModalData | null>(null);

  // Sync state when URL search params change
  useEffect(() => {
    setDestinationQuery(searchParams.get("destination") || "");
    const type = searchParams.get("type") || "";
    const vehicle = searchParams.get("vehicle") || "";
    setSelectedType(type);
    setSelectedVehicle(vehicle);
  }, [searchParams]);

  const handleResetFilters = () => {
    setDestinationQuery("");
    setSelectedType("");
    setSelectedVehicle("");
    setSearchParams({}, { replace: true });
  };

  const handleDestinationChange = (val: string) => {
    setDestinationQuery(val);
    const next = new URLSearchParams(searchParams);
    if (val) {
      next.set("destination", val);
    } else {
      next.delete("destination");
    }
    setSearchParams(next, { replace: true });
  };

  const handleTypeChange = (val: string) => {
    setSelectedType(val);
    const next = new URLSearchParams(searchParams);
    if (val) {
      next.set("type", val);
    } else {
      next.delete("type");
    }
    setSearchParams(next, { replace: true });
  };

  const handleVehicleChange = (val: string) => {
    setSelectedVehicle(val);
    const next = new URLSearchParams(searchParams);
    if (val) {
      next.set("vehicle", val);
    } else {
      next.delete("vehicle");
    }
    setSearchParams(next, { replace: true });
  };

  const filterTrips = (type: string, vehicle: string) => trips.filter((t: MarketplaceTrip) => {
    // /trips is strictly for tour packages from verified commercial operators
    if (t.is_community || !isCommercialTrip(t)) {
      return false;
    }
    // Exclude completed / started / past departures - only show active upcoming trips
    if (!isActiveDeparture(t)) {
      return false;
    }
    if (!matchesDepartureSearch(t, searchParams)) return false;

    const q = destinationQuery.toLowerCase().trim();

    // 1. Comprehensive multi-keyword search (destination, title, operator, category, description, pickup)
    if (q) {
      const loc = (t.location || t.destination || "").toLowerCase();
      const title = (t.title || t.name || "").toLowerCase();
      const startLoc = (t.start_location || t.pickup_location || t.pickup_point || "").toLowerCase();
      const agency = (t.agency_name || t.host_display_name || t.host_name || "").toLowerCase();
      const cat = (t.trip_category || t.category || t.type || "").toLowerCase();
      const desc = (t.description || "").toLowerCase();
      const transport = (t.transport_type || t.vehicle_type || "").toLowerCase();

      const terms = q.split(/\s+/).filter(Boolean);
      const matchesAllTerms = terms.every((term) =>
        title.includes(term) ||
        loc.includes(term) ||
        startLoc.includes(term) ||
        agency.includes(term) ||
        cat.includes(term) ||
        desc.includes(term) ||
        transport.includes(term)
      );

      if (!matchesAllTerms) {
        return false;
      }
    }

    // 2. Trip Type
    if (type && !matchesTripCategory(t, type)) {
      return false;
    }

    // 3. Vehicle
    if (vehicle) {
      const v = vehicle.toLowerCase();
      const transport = (t.transport_type || t.vehicle_type || "").toLowerCase();
      const desc = (t.description || "").toLowerCase();
      const inc = Array.isArray(t.inclusions) ? t.inclusions.join(" ").toLowerCase() : "";
      if (!transport.includes(v) && !desc.includes(v) && !inc.includes(v)) {
        return false;
      }
    }

    return true;
  });

  /** Set or clear one URL filter (budget writes min_price / max_price). */
  const setParam = (key: string, val: string) => {
    const next = new URLSearchParams(searchParams);
    if (key === "budget") {
      const [min, max] = (val || "").split("-");
      if (min && Number(min) > 0) next.set("min_price", min); else next.delete("min_price");
      if (max) next.set("max_price", max); else next.delete("max_price");
    } else if (val) next.set(key, val);
    else next.delete(key);
    setSearchParams(next, { replace: true });
  };
  const budgetValue = (() => {
    const min = searchParams.get("min_price") || "";
    const max = searchParams.get("max_price") || "";
    if (!min && !max) return "";
    return `${min || "0"}-${max}`;
  })();
  const onSort = (val: string) => {
    setSort(val);
    setParam("sort", val === "soonest" ? "" : val);
  };

  const timeOf = (t: MarketplaceTrip) => {
    const v = new Date(String(t.travel_date || t.start_date || "")).getTime();
    return Number.isFinite(v) ? v : Number.MAX_SAFE_INTEGER;
  };
  const fillOf = (t: MarketplaceTrip) => {
    const cap = getSeatCapacity(t);
    const left = getSeatsLeft(t);
    return cap && left != null ? (cap - left) / cap : 0;
  };
  const sorters: Record<string, (a: MarketplaceTrip, b: MarketplaceTrip) => number> = {
    soonest: (a, b) => timeOf(a) - timeOf(b),
    price_low: (a, b) => (tripPricePerPerson(a) || Infinity) - (tripPricePerPerson(b) || Infinity),
    price_high: (a, b) => tripPricePerPerson(b) - tripPricePerPerson(a),
    filling: (a, b) => fillOf(b) - fillOf(a),
  };
  const filteredTrips = [...filterTrips(selectedType, selectedVehicle)].sort(sorters[sort] || sorters.soonest);

  const labelOf = (opts: { value: string; label: string }[], v: string) => opts.find((o) => o.value === v)?.label || v;
  const chips = [
    destinationQuery && { key: "q", label: `“${destinationQuery}”`, onRemove: () => handleDestinationChange("") },
    searchParams.get("month") && { key: "month", label: labelOf(MONTH_OPTIONS, searchParams.get("month") || ""), onRemove: () => setParam("month", "") },
    searchParams.get("duration") && { key: "duration", label: labelOf(DURATION_OPTIONS, searchParams.get("duration") || ""), onRemove: () => setParam("duration", "") },
    budgetValue && { key: "budget", label: labelOf(BUDGET_OPTIONS, budgetValue), onRemove: () => setParam("budget", "") },
    selectedType && { key: "type", label: labelOf(CATEGORY_OPTIONS, selectedType), onRemove: () => handleTypeChange("") },
    selectedVehicle && { key: "vehicle", label: labelOf(VEHICLE_OPTIONS, selectedVehicle), onRemove: () => handleVehicleChange("") },
    searchParams.get("verified") === "1" && { key: "verified", label: "Verified only", onRemove: () => setParam("verified", "") },
    searchParams.get("women_only") === "1" && { key: "women", label: "Women-only", onRemove: () => setParam("women_only", "") },
    searchParams.get("travellers") && { key: "trav", label: `${searchParams.get("travellers")} travellers`, onRemove: () => setParam("travellers", "") },
  ].filter(Boolean) as { key: string; label: string; onRemove: () => void }[];

  const filterGroups = [
    { id: "month", label: "Month", options: MONTH_OPTIONS, value: searchParams.get("month") || "", onChange: (v: string) => setParam("month", v) },
    { id: "duration", label: "Trip length", options: DURATION_OPTIONS, value: searchParams.get("duration") || "", onChange: (v: string) => setParam("duration", v) },
    { id: "budget", label: "Budget per person", options: BUDGET_OPTIONS, value: budgetValue, onChange: (v: string) => setParam("budget", v) },
    { id: "type", label: "Trip style", options: CATEGORY_OPTIONS.map((o) => ({ ...o, label: o.value ? o.label : "Any" })), value: selectedType, onChange: handleTypeChange },
    { id: "vehicle", label: "Transport", options: VEHICLE_OPTIONS.map((o) => ({ ...o, label: o.value ? o.label : "Any" })), value: selectedVehicle, onChange: handleVehicleChange },
    { id: "verified", type: "toggle", label: "Operator", text: "Verified operators only", value: searchParams.get("verified") === "1", onChange: (v: boolean) => setParam("verified", v ? "1" : "") },
  ];

  const exploreMeta = generateExploreMetadata(searchParams);

  const catalogSchema = generateCollectionSchema({
    title: exploreMeta.title,
    description: exploreMeta.description,
    canonicalPath: "/trips",
    breadcrumbItems: [
      { name: "Home", url: "/" },
      { name: "Trips", url: "/trips" },
    ],
    items: filteredTrips.slice(0, 15).map((t) => ({
      name: t.title || t.name || "Trip",
      url: t.operator_slug ? `/${t.operator_slug}/${t.slug}` : `/trips/${t.slug || t.id}`,
      price: t.price_per_person || t.price,
    })),
  });

  const heading = destinationQuery
    ? `Group trips to ${destinationQuery}`
    : selectedType
      ? `${CATEGORY_OPTIONS.find((c) => c.value === selectedType)?.label || selectedType} group tours`
      : "Tour packages";

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {withSEO && (
        <SEOHead
          title={exploreMeta.title}
          description={exploreMeta.description}
          canonical={exploreMeta.canonical}
          noindex={exploreMeta.noindex}
          schema={catalogSchema}
        />
      )}

      <ListingHeader
        crumbs={[{ label: "Home", to: "/" }, { label: "Tour packages" }]}
        title={heading}
        subtitle="Fixed group departures from verified tour operators. Compare dates, trip length, organiser and price."
      >
        <ListingSearch
          value={destinationQuery}
          onChange={handleDestinationChange}
          placeholder="Search destination, trip or operator (e.g. Manali, Spiti, Goa)"
        />
      </ListingHeader>

      <main className="mx-auto flex max-w-7xl gap-8 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <FilterPanel mode="sidebar" groups={filterGroups} activeCount={chips.length} resultCount={filteredTrips.length} onReset={handleResetFilters} />

        <section className="min-w-0 flex-1" aria-label="Results">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-semibold text-slate-600" aria-live="polite">
              {loading ? "Loading departures…" : <><strong className="text-slate-900">{filteredTrips.length}</strong> {filteredTrips.length === 1 ? "departure" : "departures"} found</>}
            </p>
            <div className="flex items-center gap-2">
              <div className="lg:hidden">
                <FilterPanel mode="button" groups={filterGroups} activeCount={chips.length} resultCount={filteredTrips.length} onReset={handleResetFilters} />
              </div>
              <SortSelect
                value={sort}
                onChange={onSort}
                options={[
                  { value: "soonest", label: "Departing soonest" },
                  { value: "price_low", label: "Price: low to high" },
                  { value: "price_high", label: "Price: high to low" },
                  { value: "filling", label: "Filling fast" },
                ]}
              />
            </div>
          </div>
          <div className="mb-5"><ActiveChips items={chips} onReset={handleResetFilters} /></div>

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
          ) : filteredTrips.length === 0 ? (
            <TripsEmptyState onResetFilters={handleResetFilters} />
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {filteredTrips.map((trip: MarketplaceTrip) => (
                <HomeTripCard key={trip.trip_id} trip={trip} onOpenOrganizer={setSelectedModalOrganizer} />
              ))}
            </div>
          )}
        </section>
      </main>

      <TripOrganizerModal
        isOpen={Boolean(selectedModalOrganizer)}
        onClose={() => setSelectedModalOrganizer(null)}
        organizer={selectedModalOrganizer}
        allTrips={trips}
      />
    </div>
  );
};

export default PublicTripsExplore;
