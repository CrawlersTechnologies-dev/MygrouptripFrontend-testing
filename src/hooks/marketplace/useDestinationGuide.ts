import { useState, useEffect, useCallback } from "react";
import { DestinationInfo, MarketplaceTrip } from "@/types/marketplace";
import { destinationsService } from "@/services/marketplace/destinations.service";

export function useDestinationGuide(slug?: string) {
  const [destination, setDestination] = useState<DestinationInfo | null>(null);
  const [linkedTrips, setLinkedTrips] = useState<MarketplaceTrip[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  const loadGuide = useCallback(async () => {
    if (!slug) {
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const res = await destinationsService.getDestinationGuide(slug);
      setDestination(res.destination);
      setLinkedTrips(res.linkedTrips);
    } catch {
      setDestination(null);
      setLinkedTrips([]);
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    loadGuide();
  }, [loadGuide]);

  return {
    destination,
    linkedTrips,
    loading,
    refetch: loadGuide,
  };
}
