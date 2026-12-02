import PollsTab from "@/components/trip/PollsTab";

export default function PollFeature({ trip, currentUserId }) {
  return <PollsTab trip={trip} currentUserId={currentUserId} />;
}
