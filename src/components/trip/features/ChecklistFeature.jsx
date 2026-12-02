import ChecklistTab from "@/components/trip/ChecklistTab";

export default function ChecklistFeature({ trip, members, currentUserId }) {
  return <ChecklistTab trip={trip} members={members} currentUserId={currentUserId} />;
}
