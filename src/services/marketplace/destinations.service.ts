import { DestinationInfo } from "@/types/marketplace";
import { allIndiaDestinations, getDestinationBySlug, getAllDestinationsList } from "@/data/destinations.data";
import { tripsService } from "./trips.service";
import { MarketplaceTrip } from "@/types/marketplace";

export const destinationsService = {
  /**
   * Returns all curated destinations in India
   */
  getAllDestinations(): DestinationInfo[] {
    return getAllDestinationsList();
  },

  /**
   * Returns destination details by slug with linked departures
   */
  async getDestinationGuide(slug: string): Promise<{
    destination: DestinationInfo | null;
    linkedTrips: MarketplaceTrip[];
  }> {
    const dest = getDestinationBySlug(slug);
    if (!dest) {
      return { destination: null, linkedTrips: [] };
    }

    // Fetch active departures for this destination
    const linkedTrips = await tripsService.fetchExploreTrips({ search: dest.name });

    return {
      destination: dest,
      linkedTrips,
    };
  },
};
