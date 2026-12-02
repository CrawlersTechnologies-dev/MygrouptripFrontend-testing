import { lazy } from "react";
import {
  MessageCircle,
  Wallet,
  ClipboardList,
  Vote,
  Siren,
  Car,
  Image,
  Users,
  Route as RouteIcon,
  MapPin,
  LineChart,
  Flag,
  Settings as SettingsIcon,
} from "lucide-react";
import { isCommercialTrip } from "@/lib/tripClassification";


// Every component here is only fetched/mounted the moment its menu item
// is clicked (see TripFeaturePanel), so feature-specific API calls
// (e.g. GET /trips/:id/expenses) never fire until that feature is opened.
//
// Voice Messages is intentionally NOT a separate feature here anymore —
// recording/playback moved directly into ChatFeature/TripChat, so voice
// notes appear inline in the chat timeline instead of a separate tab.
const ChatFeature = lazy(() => import("@/components/trip/features/ChatFeature"));
const ExpenseFeature = lazy(() => import("@/components/trip/features/ExpenseFeature"));
const ChecklistFeature = lazy(() => import("@/components/trip/features/ChecklistFeature"));
const PollFeature = lazy(() => import("@/components/trip/features/PollFeature"));
const SOSFeature = lazy(() => import("@/components/trip/features/SOSFeature"));
const ConvoyFeature = lazy(() => import("@/components/trip/features/ConvoyFeature"));
const MemoriesFeature = lazy(() => import("@/components/trip/features/MemoriesFeature"));
const MembersFeature = lazy(() => import("@/components/trip/features/MembersFeature"));
const TimelineFeature = lazy(() => import("@/components/trip/features/TimelineFeature"));
const MeetingPointsFeature = lazy(() => import("@/components/trip/features/MeetingPointsFeature"));
const AnalyticsFeature = lazy(() => import("@/components/trip/features/AnalyticsFeature"));
const RecapFeature = lazy(() => import("@/components/trip/features/RecapFeature"));
const SettingsFeature = lazy(() => import("@/components/trip/features/SettingsFeature"));

// Add a new feature by adding one entry here — nothing in TripDetail
// needs to change.
export const FEATURES = [
  { id: "chat", name: "Trip Chat", icon: MessageCircle, component: ChatFeature },
  { id: "expenses", name: "Expenses Split", icon: Wallet, component: ExpenseFeature },
  { id: "checklist", name: "Checklist", icon: ClipboardList, component: ChecklistFeature },
  { id: "polls", name: "Polls & Decisions", icon: Vote, component: PollFeature },
  { id: "convoy", name: "Convoy Mode", icon: Car, component: ConvoyFeature },
  // { id: "memories", name: "Memories Gallery", icon: Image, component: MemoriesFeature },
  { id: "members", name: "Members", icon: Users, component: MembersFeature },
  { id: "timeline", name: "Timeline / Itinerary", icon: RouteIcon, component: TimelineFeature },
  { id: "meeting-points", name: "Meeting Points", icon: MapPin, component: MeetingPointsFeature },
  { id: "analytics", name: "Trip Analytics", icon: LineChart, component: AnalyticsFeature },
  // Note: Trip Settings is no longer an in-page feature tab; it is opened via TripSettingsDialog popup modal
  // { id: "sos", name: "SOS Emergency", icon: Siren, component: SOSFeature, badge: "SOON" },
  // { id: "recap", name: "Trip Recap", icon: Flag, component: RecapFeature },
];

export const AGENCY_ALLOWED_FEATURES = ["chat", "polls", "members", "checklist"];

export const getFeatureById = (id) => {
  if (id === "settings") {
    return { id: "settings", name: "Trip Settings", icon: SettingsIcon, component: SettingsFeature };
  }
  return FEATURES.find((f) => f.id === id) || null;
};

/**
 * Deterministic Feature Resolution Pipeline:
 * TRIP -> Identify Trip Type (Normal vs Agency) -> Apply Trip Pool -> Apply Disabled IDs -> Apply User Role -> FINAL FEATURES
 */
export function calculateTripFeatures({ trip, user, visibleFeatures }) {
  if (!trip) return [];

  // 1. Identify Trip Type
  const isAgencyTrip = isCommercialTrip(trip);

  // 2. Base Features by Trip Type
  let baseList;
  if (isAgencyTrip) {
    // Agency Departures only support the 4 core collaborative passenger features
    baseList = FEATURES.filter((f) => AGENCY_ALLOWED_FEATURES.includes(f.id));
  } else {
    // Normal Trips support full peer features
    baseList = Array.isArray(visibleFeatures) && visibleFeatures.length > 0 ? visibleFeatures : FEATURES;
  }

  // 3. Apply Disabled IDs (trip.disabled_features)
  const disabledList = Array.isArray(trip.disabled_features) ? trip.disabled_features : [];
  let finalFeatures = baseList.filter((f) => !disabledList.includes(f.id));

  // 4. Trip Settings is managed as a popup modal, never rendered in the sidemenu navigation
  finalFeatures = finalFeatures.filter((f) => f.id !== "settings");

  return finalFeatures;
}