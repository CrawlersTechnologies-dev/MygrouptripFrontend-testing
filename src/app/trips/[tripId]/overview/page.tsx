import { redirect } from "next/navigation";
import { tripsService } from "@/services/marketplace/trips.service";
import TripOverviewClient from "@/app/(app)/user/trips/[tripId]/overview/overview-client";

export const dynamic = "force-dynamic";

export default async function TripPublicOverviewPage({
  params,
}: {
  params: Promise<{ tripId: string }>;
}) {
  const { tripId } = await params;

  try {
    const trip = await tripsService.fetchTripDetails(tripId);
    if (trip?.operator_slug) {
      const targetSlug = trip.slug || trip.trip_id || trip.id || tripId;
      redirect(`/${trip.operator_slug}/${targetSlug}`);
    }
    if (trip && trip.visibility === "community" && trip.slug) {
      redirect(`/community-trips/${trip.slug}`);
    }
  } catch (err: any) {
    if (err?.message === "NEXT_REDIRECT" || err?.digest?.startsWith("NEXT_REDIRECT")) {
      throw err;
    }
  }

  return <TripOverviewClient />;
}
