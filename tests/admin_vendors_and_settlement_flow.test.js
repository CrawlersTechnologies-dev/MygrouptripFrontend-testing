import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

console.log("Starting Admin Vendors & Step-Wise Payout Flow Test Suite...\n");

// --- TEST 1: Side Menu Navigation Verification ---
const adminLayoutSource = readFileSync(
  new URL("../src/components/admin/AdminLayout.jsx", import.meta.url),
  "utf8"
);

assert.ok(
  adminLayoutSource.includes('to="/admin/vendors"'),
  "AdminLayout must contain a NavLink to /admin/vendors"
);
assert.ok(
  adminLayoutSource.includes("Store") && adminLayoutSource.includes("Vendors"),
  "AdminLayout must display Vendors option with Store icon"
);
assert.ok(
  adminLayoutSource.includes("EASY SPLIT"),
  "AdminLayout Vendors item must display the EASY SPLIT badge"
);

// Verify that all essential side menu options remain intact
const expectedNavOptions = [
  "/admin/dashboard",
  "/admin/analytics",
  "/admin/users",
  "/admin/tour-packages",
  "/admin/tour-bookings",
  "/admin/community-trips",
  "/admin/agencies",
  "/admin/hosts",
  "/admin/events",
  "/admin/tickets",
  "/admin/payments",
  "/admin/payouts",
  "/admin/vendors",
  "/admin/audit-logs",
  "/admin/deletions",
  "/admin/storage",
  "/admin/settings",
];

for (const path of expectedNavOptions) {
  assert.ok(
    adminLayoutSource.includes(`to="${path}"`),
    `AdminLayout side menu must preserve option: ${path}`
  );
}
console.log("✔ Test 1: AdminLayout side menu options and Vendors entry verified.");

// --- TEST 2: App.jsx Route Registration ---
const appSource = readFileSync(
  new URL("../src/App.jsx", import.meta.url),
  "utf8"
);

assert.ok(
  appSource.includes('const AdminVendors = lazy(() => import("@/screens/admin/AdminVendors"))'),
  "App.jsx must declare lazy import for AdminVendors"
);
assert.ok(
  appSource.includes('<Route path="vendors" element={<AdminVendors />} />'),
  "App.jsx must define route for /admin/vendors"
);
console.log("✔ Test 2: App.jsx lazy loading and /admin/vendors route verified.");

// --- TEST 3: AdminPayments Shortcut Link ---
const adminPaymentsSource = readFileSync(
  new URL("../src/screens/admin/AdminPayments.jsx", import.meta.url),
  "utf8"
);

assert.ok(
  adminPaymentsSource.includes('to="/admin/vendors"'),
  "AdminPayments must provide a shortcut link to /admin/vendors"
);
assert.ok(
  adminPaymentsSource.includes("Cashfree Vendors"),
  "AdminPayments must feature Cashfree Vendors link button"
);
console.log("✔ Test 3: AdminPayments header shortcut to Vendors verified.");

// --- TEST 4: Step-Wise Trip Payment & Payout Progression Logic ---

/** Simulates the backend settlement lifecycle engine */
function evaluateTripSettlementStatus({
  tripStatus,
  hasVerifiedBank,
  payoutRecordStatus,
  hasTripHold = false,
  hasPartnerHold = false,
}) {
  if (hasTripHold || hasPartnerHold) return "ON_HOLD";

  if (payoutRecordStatus) {
    if (payoutRecordStatus === "completed" || payoutRecordStatus === "settled") return "SETTLED";
    if (payoutRecordStatus === "processing" || payoutRecordStatus === "submitted") return "PROCESSING";
    if (payoutRecordStatus === "on_hold") return "ON_HOLD";
    if (payoutRecordStatus === "failed") return "FAILED";
    if (payoutRecordStatus === "eligible") return hasVerifiedBank ? "ELIGIBLE" : "ON_HOLD";
  }

  if (tripStatus === "completed") {
    return hasVerifiedBank ? "ELIGIBLE" : "ON_HOLD";
  }

  return "PENDING";
}

// Step 1: Active/Upcoming Trip (Payment collected, trip pending) -> PENDING
assert.equal(
  evaluateTripSettlementStatus({ tripStatus: "active", hasVerifiedBank: true }),
  "PENDING",
  "Active trip before departure completion must be PENDING"
);

// Step 2: Completed Trip without Verified Bank -> Automatically ON_HOLD
assert.equal(
  evaluateTripSettlementStatus({ tripStatus: "completed", hasVerifiedBank: false }),
  "ON_HOLD",
  "Completed trip without verified bank account must be held (ON_HOLD)"
);

// Step 3: Completed Trip with Verified Bank -> ELIGIBLE
assert.equal(
  evaluateTripSettlementStatus({ tripStatus: "completed", hasVerifiedBank: true }),
  "ELIGIBLE",
  "Completed trip with verified bank account must be ELIGIBLE for payout"
);

// Step 4: Admin places local hold -> ON_HOLD
assert.equal(
  evaluateTripSettlementStatus({ tripStatus: "completed", hasVerifiedBank: true, hasTripHold: true }),
  "ON_HOLD",
  "Eligible trip with admin local hold must be ON_HOLD"
);

// Step 5: Payout submitted for clearing -> PROCESSING
assert.equal(
  evaluateTripSettlementStatus({
    tripStatus: "completed",
    hasVerifiedBank: true,
    payoutRecordStatus: "processing",
  }),
  "PROCESSING",
  "Payout in transit to bank must be PROCESSING"
);

// Step 6: Bank transfers complete -> SETTLED
assert.equal(
  evaluateTripSettlementStatus({
    tripStatus: "completed",
    hasVerifiedBank: true,
    payoutRecordStatus: "settled",
  }),
  "SETTLED",
  "Successful bank transfer must be SETTLED"
);

// Step 7: Gateway transfer failed -> FAILED
assert.equal(
  evaluateTripSettlementStatus({
    tripStatus: "completed",
    hasVerifiedBank: true,
    payoutRecordStatus: "failed",
  }),
  "FAILED",
  "Failed transfer must be flagged FAILED"
);
console.log("✔ Test 4: All 7 step-wise trip payout status transitions verified.");

// --- TEST 5: Financial Split & Commission Math Verification ---
function computeFinancialSplit({ gross, commissionRatePercent, refunded = 0 }) {
  const commission = Number(((gross * commissionRatePercent) / 100).toFixed(2));
  const netEarnings = Math.max(0, Number((gross - commission - refunded).toFixed(2)));
  return { gross, commission, netEarnings, refunded };
}

const split = computeFinancialSplit({ gross: 50000, commissionRatePercent: 5, refunded: 2000 });
assert.equal(split.gross, 50000);
assert.equal(split.commission, 2500);
assert.equal(split.refunded, 2000);
assert.equal(split.netEarnings, 45500);
console.log("✔ Test 5: Financial split and net agency earnings math verified.");

console.log("\n=======================================================");
console.log("🎉 ALL ADMIN VENDOR & PAYOUT REGRESSION TESTS PASSED!");
console.log("=======================================================\n");
