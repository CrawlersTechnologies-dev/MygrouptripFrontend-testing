import TripOverviewSkeleton from "@/components/common/TripOverviewSkeleton";

/**
 * Without this boundary a tap on a trip card leaves the previous page on screen,
 * with no feedback, until the server has fetched the trip; on a phone network
 * that wait reads as a dead button.
 */
export default function TripLoading() {
  return <TripOverviewSkeleton />;
}
