import { useState, useEffect, useCallback, useRef } from "react";
import { MarketplaceTrip } from "@/types/marketplace";
import { tripsService, TripFilterParams } from "@/services/marketplace/trips.service";
import useTripInventorySocket from "@/hooks/useTripInventorySocket";
import { applyTripInventory } from "@/lib/tripInventory";
import { isCommercialTrip, isCommunityTrip } from "@/lib/tripClassification";

function filterTripsByVariant(
  list: MarketplaceTrip[],
  variant: "operator" | "community" | "all"
): MarketplaceTrip[] {
  if (variant === "operator") {
    return list.filter((t) => !t.is_community && isCommercialTrip(t));
  }
  if (variant === "community") {
    return list.filter((t) => t.is_community || isCommunityTrip(t));
  }
  return list;
}

export function useMarketplaceTrips(
  variant: "operator" | "community" | "all" = "all",
  initialFilters?: TripFilterParams,
  initialData?: MarketplaceTrip[]
) {
  const [trips, setTrips] = useState<MarketplaceTrip[]>(() =>
    initialData ? filterTripsByVariant(initialData, variant) : []
  );
  const requestSequence = useRef(0);
  const currentFilters = useRef(initialFilters);
  const [loading, setLoading] = useState<boolean>(!initialData || initialData.length === 0);
  const [error, setError] = useState<string | null>(null);


  const fetchTrips = useCallback(async (filters?: TripFilterParams) => {
    const sequence = ++requestSequence.current;
    currentFilters.current = filters;
    try {
      if (!initialData || initialData.length === 0) setLoading(true);
      setError(null);

      let data: MarketplaceTrip[] = [];
      const requestFilters = { ...filters, throwOnError: true };
      if (variant === "operator") {
        data = await tripsService.fetchTourOperatorTrips(requestFilters);
      } else if (variant === "community") {
        data = await tripsService.fetchCommunityTrips(requestFilters);
      } else {
        data = await tripsService.fetchExploreTrips(requestFilters);
      }

      if (sequence === requestSequence.current) setTrips(data);
    } catch (err: any) {
      if (sequence !== requestSequence.current) return;
      setError(err?.message || "Failed to load trips.");
      if (!initialData) setTrips([]);
    } finally {
      setLoading(false);
    }
  }, [variant, initialData]);

  useTripInventorySocket(null, (payload: any) => {
    if (payload.refresh_required) {
      const sequence = ++requestSequence.current;
      const request = { ...currentFilters.current, throwOnError: true };
      const load = variant === "operator" ? tripsService.fetchTourOperatorTrips : variant === "community" ? tripsService.fetchCommunityTrips : tripsService.fetchExploreTrips;
      load.call(tripsService, request).then(data => { if (sequence === requestSequence.current) setTrips(filterTripsByVariant(data, variant)); }).catch(() => {});
    } else {
      ++requestSequence.current;
      setTrips(previous => previous.map(trip => applyTripInventory(trip, payload)));
    }
  }, !loading);

  useEffect(() => {
    if (initialData && initialData.length > 0) {
      setTrips(filterTripsByVariant(initialData, variant));
    }
    // Keep the server-rendered list visible while refreshing live availability.
    // Cached directory data can be up to 15 minutes old.
    fetchTrips(initialFilters);
  }, [fetchTrips, initialFilters, initialData, variant]);

  return {
    trips,
    loading,
    error,
    refetch: fetchTrips,
  };
}
