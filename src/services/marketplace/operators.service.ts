import { api, getPublicAgencies, getPublicAgencyProfile } from "@/lib/api";
import { TourOperatorProfile } from "@/types/marketplace";

export const operatorsService = {
  /**
   * Fetches all verified public tour operators
   */
  async fetchTourOperators(): Promise<TourOperatorProfile[]> {
    try {
      const agencies = await getPublicAgencies();
      if (!Array.isArray(agencies)) return [];

      return agencies.map((ag: any) => ({
        id: ag.agency_id || ag.id || ag.user_id || ag.host_id,
        user_id: ag.user_id,
        name: ag.display_name || ag.name || ag.business_name || "Tour Operator",
        display_name: ag.display_name || ag.business_name || ag.name || "Tour Operator",
        slug: ag.slug || (ag.business_name || ag.display_name || ag.name || "operator").toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        logo: ag.logo_url || ag.logo || ag.avatar_url || ag.picture || ag.user?.picture || "",
        logo_url: ag.logo_url || ag.logo || ag.avatar_url || ag.picture || ag.user?.picture || "",
        cover: ag.cover_url || ag.cover || ag.cover_image || "",
        cover_url: ag.cover_url || ag.cover || ag.cover_image || "",
        picture: ag.picture || ag.logo_url || ag.avatar_url || ag.logo || ag.user?.picture || "",
        bio: ag.bio || ag.description || "",
        location: ag.city ? `${ag.city}${ag.state ? `, ${ag.state}` : ""}` : (ag.location || ""),
        city: ag.city,
        state: ag.state,
        rating: Number(ag.average_rating || ag.rating) || null,
        reviews_count: ag.reviews_count || ag.total_reviews || 0,
        total_trips: ag.total_trips || ag.trips_count || 0,
        total_travelers: ag.total_travelers || ag.travelers_count || 0,
        is_verified: ag.is_verified === true || ag.status === "APPROVED" || ag.status === "approved",
        aadhaar_verified: Boolean(ag.aadhaar_verified),
        gst_verified: Boolean(ag.gst_verified),
        phone: ag.phone,
        email: ag.email,
        whatsapp: ag.whatsapp,
        website: ag.website,
        social_links: ag.social_links,
        created_at: ag.created_at || ag.createdAt || undefined,
        updated_at: ag.updated_at || ag.updatedAt || undefined,
      }));
    } catch {
      return [];
    }
  },

  /**
   * Fetches details for a single tour operator by slug or id
   */
  async fetchOperatorProfile(identifier: string): Promise<TourOperatorProfile | null> {
    try {
      const raw = await getPublicAgencyProfile(identifier);
      if (!raw) return null;

      return {
        id: raw.agency_id || raw.id || raw.user_id || identifier,
        user_id: raw.user_id,
        name: raw.display_name || raw.name || raw.business_name || "Tour Operator",
        display_name: raw.display_name || raw.business_name || raw.name,
        slug: raw.slug || identifier,
        logo: raw.logo_url || raw.logo || raw.avatar_url || raw.picture || "",
        cover: raw.cover_url || raw.cover || raw.cover_image || "",
        bio: raw.bio || raw.description || "",

        location: raw.city ? `${raw.city}, ${raw.state || "India"}` : (raw.location || "India"),
        city: raw.city,
        state: raw.state,
        rating: Number(raw.average_rating || raw.rating) || null,
        reviews_count: raw.reviews_count || raw.total_reviews || 0,
        total_trips: raw.total_trips || raw.total_trips_hosted || raw.trips_count || 0,
        total_travelers: raw.total_travelers || raw.travelers_count || 0,
        is_verified: true,
        aadhaar_verified: Boolean(raw.aadhaar_verified),
        gst_verified: Boolean(raw.gst_verified),
        phone: raw.phone,
        email: raw.email,
        whatsapp: raw.whatsapp,
        website: raw.website,
        social_links: raw.social_links,
      };
    } catch {
      return null;
    }
  },
};
