import ExpensesTab from "@/components/trip/ExpensesTab";

// ExpensesTab fetches GET /trips/:id/expenses itself on mount, so it only
// hits the API once this feature is actually opened (thanks to lazy loading).
export default function ExpenseFeature({ trip, members, currentUserId }) {
  return <ExpensesTab trip={trip} members={members} currentUserId={currentUserId} />;
}
