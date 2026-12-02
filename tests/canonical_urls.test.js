import assert from "node:assert";
import { isCommercialTrip, isCommunityTrip } from "../src/lib/tripClassification.js";
import { getPublicTripUrl } from "../src/lib/utils.js";

console.log("Starting Canonical Classification & URL Test Suite...\n");

// --- TEST 1: Canonical Classification ---

// Case 1A: Standard Community Trip (INDIVIDUAL without host profile)
const communityTrip1 = {
  trip_id: "trip_comm_123",
  slug: "goa-beach-escape",
  creator_type: "INDIVIDUAL",
  host_profile_id: null,
};
assert.strictEqual(isCommunityTrip(communityTrip1), true, "Community trip 1 should be community");
assert.strictEqual(isCommercialTrip(communityTrip1), false, "Community trip 1 should NOT be commercial");

// Case 1B: Community Trip with heuristic names (should NOT make it commercial)
const communityTripWithNames = {
  trip_id: "trip_comm_456",
  slug: "manali-snow-trek",
  creator_type: "INDIVIDUAL",
  host_profile_id: null,
  agency_name: "Rahul Travel Guides", // heuristic name should not change classification
  host_display_name: "Rahul Sharma",
  type: "weekend",
};
assert.strictEqual(isCommunityTrip(communityTripWithNames), true, "Community trip with agency_name should still be community");
assert.strictEqual(isCommercialTrip(communityTripWithNames), false, "Community trip with agency_name should NOT be commercial");

// Case 1C: Tour Operator Trip (PROFESSIONAL creator)
const operatorTrip1 = {
  trip_id: "trip_op_123",
  slug: "kerala-backwaters-tour",
  operator_slug: "wander-trails",
  creator_type: "PROFESSIONAL",
  host_profile_id: "host_123",
};
assert.strictEqual(isCommercialTrip(operatorTrip1), true, "Operator trip 1 should be commercial");
assert.strictEqual(isCommunityTrip(operatorTrip1), false, "Operator trip 1 should NOT be community");

// Case 1D: Commercial trip via host_profile_id presence
const operatorTrip2 = {
  trip_id: "trip_op_456",
  slug: "leh-ladakh-circuit",
  operator_slug: "himalayan-riders",
  creator_type: "INDIVIDUAL", // even if creator_type says INDIVIDUAL, having a host_profile_id makes it an agency trip
  host_profile_id: "host_456",
};
assert.strictEqual(isCommercialTrip(operatorTrip2), true, "Trip with host_profile_id should be commercial");
assert.strictEqual(isCommunityTrip(operatorTrip2), false, "Trip with host_profile_id should NOT be community");

console.log("✔ Classification tests passed.");

// --- TEST 2: Canonical Public URL Generation ---

// Case 2A: Community Trip with slug
assert.strictEqual(
  getPublicTripUrl(communityTrip1),
  "/community-trips/goa-beach-escape",
  "Community trip URL must be /community-trips/:slug"
);

// Case 2B: Community Trip missing slug (fallback to trip_id)
const communityTripNoSlug = {
  trip_id: "trip_comm_789",
  slug: null,
  creator_type: "INDIVIDUAL",
  host_profile_id: null,
};
assert.strictEqual(
  getPublicTripUrl(communityTripNoSlug),
  "/community-trips/trip_comm_789",
  "Community trip without slug must fallback to /community-trips/:tripId"
);

// Case 2C: Operator Trip with operator_slug and trip slug
assert.strictEqual(
  getPublicTripUrl(operatorTrip1),
  "/wander-trails/kerala-backwaters-tour",
  "Operator trip URL must be /:operatorSlug/:tripSlug"
);

// Case 2D: Operator Trip with only slug (no operator_slug)
const operatorTripNoOpSlug = {
  trip_id: "trip_op_789",
  slug: "rajasthan-royal-forts",
  creator_type: "PROFESSIONAL",
  host_profile_id: "host_789",
};
assert.strictEqual(
  getPublicTripUrl(operatorTripNoOpSlug),
  "/tours/rajasthan-royal-forts",
  "Operator trip with only trip slug must be /tours/:slug"
);

// Case 2E: Operator Trip without slug (fallback to /trips/:id)
const operatorTripNoSlug = {
  trip_id: "trip_op_999",
  slug: null,
  creator_type: "PROFESSIONAL",
  host_profile_id: "host_999",
};
assert.strictEqual(
  getPublicTripUrl(operatorTripNoSlug),
  "/trips/trip_op_999",
  "Operator trip without slug must fallback to /trips/:tripId"
);

// Case 2F: Operator Trip with unique agency slug and 16-digit numeric trip ID
const operatorTrip16Digit = {
  trip_id: "trip_0000000000000001",
  slug: "trip_0000000000000001",
  operator_slug: "mgtagency",
  creator_type: "PROFESSIONAL",
  host_profile_id: "host_mgtagency",
};
assert.strictEqual(
  getPublicTripUrl(operatorTrip16Digit),
  "/mgtagency/trip_0000000000000001",
  "Operator trip URL must be /mgtagency/trip_0000000000000001"
);

console.log("✔ Canonical Public URL tests passed.");
console.log("\nALL CANONICAL TESTS PASSED SUCCESSFULLY! 🚀");

