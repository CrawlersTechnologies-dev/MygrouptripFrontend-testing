import React from "react";
import IndividualTripCard from "@/components/trip/IndividualTripCard";
import PublicAgencyTripCard from "@/components/trip/PublicAgencyTripCard";
import { isCommercialTrip } from "@/lib/tripClassification";

/**
 * TripCard - Smart Dispatcher Component
 *
 * Checks if the trip is an Agency Departure vs an Individual / Community Trip:
 * - Commercial Tour / Departure: Renders <PublicAgencyTripCard>
 * - Community Peer Trip: Renders <IndividualTripCard>
 */
export default function TripCard(props) {
  const { trip } = props;
  if (!trip) return null;

  if (isCommercialTrip(trip)) {
   
    return <PublicAgencyTripCard {...props} />;
  }

  return <IndividualTripCard {...props} />;
}


export { IndividualTripCard, PublicAgencyTripCard };
