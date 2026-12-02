/**
 * Centralized Trip Domain Classifier for MyGroupTrip v1.0-CANONICAL
 * 
 * Strict Domain Separation:
 *  - Commercial Tour / Departure:
 *      creator_type === 'PROFESSIONAL' OR
 *      professional_type === 'TOUR_OPERATOR' OR
 *      host_profile_id != null OR
 *      is_agency_trip === true OR
 *      trip_type === 'COMMERCIAL'
 *
 *  - Community Peer Trip:
 *      creator_type === 'INDIVIDUAL' AND host_profile_id === null
 *
 * (Heuristics like price_per_person > 0, agency_name, or host_display_name are strictly forbidden as type determiners)
 */

import { isActiveDeparture } from "./tripLifecycle.js";

export function isCommercialTrip(trip) {
  if (!trip) return false;
  return Boolean(
    trip.creator_type === 'PROFESSIONAL' ||
    trip.professional_type === 'TOUR_OPERATOR' ||
    Boolean(trip.host_profile_id) ||
    Boolean(trip.host_id) ||
    Boolean(trip.tour_id) ||
    trip.is_agency_trip === true ||
    trip.trip_type === 'COMMERCIAL'
  );
}

export function isCommunityTrip(trip) {
  if (!trip) return true;
  return !isCommercialTrip(trip);
}

/**
 * Shared "live" departure listing predicates used by every marketplace surface
 * (home page, /trips explore, /app trips tab, service-level fetches). They
 * combine the domain classifier with the lifecycle visibility gate
 * (isActiveDeparture) so all listings apply one consistent rule set.
 */
export function isActiveCommercialTrip(trip) {
  return isCommercialTrip(trip) && isActiveDeparture(trip);
}

export function isActiveCommunityTrip(trip) {
  return isCommunityTrip(trip) && isActiveDeparture(trip);
}
