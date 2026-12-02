import { cache } from "react";
import { tripsService } from "@/services/marketplace/trips.service";
import { operatorsService } from "@/services/marketplace/operators.service";
import { getEventDetail, getExploreEvents } from "@/lib/api";
import { MarketplaceTrip, TourOperatorProfile } from "@/types/marketplace";

/**
 * Request-memoized data fetchers for Next.js App Router Server Components.
 *
 * Uses React `cache()` so that calls in `generateMetadata()` and page rendering
 * within the same HTTP request share the exact same underlying promise and result,
 * preventing duplicate API requests.
 */

export const getCachedTrip = cache(
  async (operatorSlug: string, tripSlug: string): Promise<MarketplaceTrip | null> => {
    try {
      return await tripsService.fetchTripDetails(operatorSlug, tripSlug);
    } catch {
      return null;
    }
  }
);

export const getCachedCommunityTrip = cache(
  async (slug: string): Promise<MarketplaceTrip | null> => {
    try {
      return await tripsService.fetchTripDetails(slug);
    } catch {
      return null;
    }
  }
);

export const getCachedOperator = cache(
  async (slug: string): Promise<TourOperatorProfile | null> => {
    try {
      return await operatorsService.fetchOperatorProfile(slug);
    } catch {
      return null;
    }
  }
);

export const getCachedEvent = cache(
  async (eventId: string): Promise<any | null> => {
    try {
      return await getEventDetail(eventId);
    } catch {
      return null;
    }
  }
);

export const getCachedExploreTrips = cache(
  async (params?: any): Promise<MarketplaceTrip[]> => {
    try {
      return await tripsService.fetchExploreTrips(params);
    } catch {
      return [];
    }
  }
);

export const getCachedTourOperatorTrips = cache(
  async (params?: any): Promise<MarketplaceTrip[]> => {
    try {
      return await tripsService.fetchTourOperatorTrips(params);
    } catch {
      return [];
    }
  }
);

export const getCachedCommunityTrips = cache(
  async (params?: any): Promise<MarketplaceTrip[]> => {
    try {
      return await tripsService.fetchCommunityTrips(params);
    } catch {
      return [];
    }
  }
);

export const getCachedExploreEvents = cache(
  async (params?: any): Promise<any[]> => {
    try {
      const data = await getExploreEvents(params);
      return Array.isArray(data) ? data : (data?.events || data?.items || []);
    } catch {
      return [];
    }
  }
);
