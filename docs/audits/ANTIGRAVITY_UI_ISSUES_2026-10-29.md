# Antigravity handoff — booking and create-trip UI

Date: 2026-10-29
Account used: `mgtagency@mygrouptrip.in` (local)
Apps: partner `http://localhost:3001`, traveler `http://localhost:3000`, API `http://localhost:8001`

These rows are also on the feature track in `docs/audits/FRONTEND_ISSUES.md` as PTR-26–PTR-31 and WEB-26–WEB-27.

**Payments:** see `docs/audits/PAYMENTS_AUDIT_2026-10-29.md` (PAY-01 to PAY-28). Start with PAY-01 to PAY-10.

## Fix first

1. **Publish is allowed on an empty trip.** On `/manage/travel/trips/new`, jumping to Review marks Basic Details, Pricing, and Itinerary complete (green checks) while every field still says "Not set". Both Publish buttons stay active. Block publish until validation passes, and only check a step that actually passed.
2. **Partner bookings show ₹1 and no payment.** `/manage/travel/bookings` Confirmed tab: 7 bookings, all tour "Testing 23-20-2026", departure 31 Oct 2026, 1 seat, status CONFIRMED. Recorded amount is ₹1 on every row. Payment column is "—". Pending and Cancelled are empty. Confirm whether ₹1 is stored data or a paise/rupee display bug in `TravelBookings.tsx` (`amount` / `total_price_paise`).
3. **Bookings table is cut off.** Payment and Status are past the first screen. The table scrolls, but the default view looks like the row ends at Recorded Amount.

## Create-trip copy and layout (partner builder, all 4 steps)

Checked by opening each step. No trip was published.

| Step | What is wrong |
| --- | --- |
| 1 Basic Details | Step 3 label is **Iteniary**. Title limit is 50 and the placeholder is clipped. Cover counter reads `0/5` beside a single cover. Tagline placeholder is pickup/drop-off text. Start location placeholder clips to "KCF". Label says "Trip Dates and time" but the controls are dates only. Empty duration reads "1 days / 0 nights". Trip-stop placeholder repeats the trip-title example. |
| 1 validation | "Please enter a Overview". "Enter a Dates and time". "Enter a end date and time." "A cover photo URL is required for the tour listing banner." |
| 2 Pricing & Size | Errors show immediately on an untouched form ("at least 1" seats, price "greater than 0"). Chip label "Adventures only". Placeholder "Couples..etc". |
| 3 Itinerary & Policies | "Please add at least one day" shows before any click. Button says "Add another Day" when there are zero days. Sticky Continue covers "What's excluded". |
| 4 Review | Duration "1 days, 0 nights". Price "₹ 0". Publish still available. |

Create-trip entry points that open this same builder: partner Trips "Create Trip", dashboard, departures empty state, and traveler `/user/trips/new` for an approved agency.

## Traveler create trip

`/user/trips/new` for this approved agency account redirects to `http://localhost:3001/manage/travel/trips/new`. The community create form (`IndividualCreateTrip`) is not reachable on this account. A non-agency traveler still needs a pass.

## Feature track

Mobile (`mygrouptrip_app_cli/src/constants/tripFeatures.js`) has: chat, expenses, checklist, polls, convoy, memories, members, timeline, analytics, SOS.

Web (`mygrouptrip_web_next/src/config/tripFeatures.js`) was missing **timeline** even though `TimelineFeature` was already imported. That entry is now on the web feature list.

Still off on web, on purpose in code comments: Memories Gallery, SOS Emergency, Trip Recap. Agency trips only expose chat, polls, members, checklist. Meeting Points exists on web and is not in the mobile toggle list.

## Not a bug

- Partner login and the bookings page load for this account.
- Confirmed filter shows the 7 live rows. Pending and Cancelled correctly show the empty state for this data.

## Resolutions Applied (2026-10-29)

- **Fix 1 (PTR-26 / Stepper & Publish Validation):**
  - Updated `TravelTripBuilder.tsx` so `isPublishDisabled` checks `Object.keys(validationErrors).length > 0`. Both the header and footer Publish buttons are disabled with explanatory tooltips when validation fails.
  - Stepper completion check only marks a step as complete (`isComplete = true`) if the step actually has zero validation errors.
  - Form navigation (`handleNextStep`) evaluates step-specific validation so errors on Steps 2 and 3 do not prematurely trigger when proceeding from Step 1.
- **Fix 2 (PTR-31 / ₹1 & Payment Column):**
  - **₹1 investigation:** Confirmed against database schema and backend services (`tour-booking.service.ts`, `agency-booking.service.ts`) that `total_price_paise = 100n` stored in the test records represents ₹1 test charges (`100 paise / 100 = ₹1.00`). The calculation is correct; the ₹1 value is stored test data.
  - **Payment Column:** In `TravelBookings.tsx`, reordered queries so `commercialBookingsRes` loads first (preserving `payment_provider`, `is_online_payment`, and `payment_reference`). For confirmed or paid bookings without online gateway records, the fallback displays `"Manual entry"` instead of a blank `"—"`.
- **Fix 3 (PTR-31 / Table Layout & Cutoff):**
  - Updated table to compact spacing (`px-3 py-2.5`) with `min-w-[760px]`, truncated text columns with tooltips, and compact headers so all 8 columns fit without being pushed off-screen.
- **Trip Builder Copy & Layout (PTR-27 through PTR-30):**
  - **Step 1:** Fixed misspelled "Iteniary" -> "Itinerary & Policies". Increased title input `maxLength` from 50 to 80 with updated placeholder. Removed misleading `0/5` counter beside single cover drop zone. Updated tagline, start/destination location placeholders, and trip stops. Label updated to "Trip Dates" (date-only controls). Formatted duration text dynamically with singular/plural ("1 day / 0 nights").
  - **Step 1 Validation Copy:** Cleaned up grammar in `tourBuilderTypes.ts` ("Please enter an overview.", "Please select a start date.", "Please select an end date.", "Please upload or select a cover photo.").
  - **Step 2:** Fixed placeholder "..etc" and updated chip label to "Adventurers only".
  - **Step 3:** Replaced "..etc" with concrete examples for packing lists, inclusions, and exclusions. Added bottom padding (`pb-10`) so sticky Continue does not cover the bottom inputs. Add button dynamically toggles ("Add Day 1" vs "Add another Day").
  - **Step 4 Review:** Formats duration ("Not set" if 0), base price ("Not set" if 0), and dates cleanly.
- **Filter Cleanliness:**
  - Added `isJunkTripTitle` regex check to filter out hex values (e.g. `#ff6038`) and prompt strings from the trip dropdown.
  - Removed empty 0-departure draft tours from seeding the Bookings filter dropdown.
