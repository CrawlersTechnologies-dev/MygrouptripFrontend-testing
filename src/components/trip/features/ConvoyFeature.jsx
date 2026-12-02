import ConvoyTab from "@/components/trip/ConvoyTab";

export default function ConvoyFeature({ trip, currentUserId }) {
  return <ConvoyTab trip={trip} currentUserId={currentUserId} />;
}
