# Currency Hardcoding Audit

**Status:** Review only — no code changed.
**Scope:** `partner/`, `mygrouptrip_web/`, `mygrouptrip_backend/`
**Context:** Product is India-only for now. This document exists to record *where* currency is hardcoded so the cost of changing it later is known. Nothing here is a bug report against current behaviour except the items marked **P0**.

---

## Summary

| Workspace | Hardcoded `₹` sites | Files | Shared formatter? |
|---|---|---|---|
| `partner/src` | 17 | 8 | Yes — `formatCurrency` |
| `mygrouptrip_web/src` | 103 | 30 | **No** |
| `mygrouptrip_backend/src` | 15 | 9 | No |
| **Total** | **~135** | **47** | |

Plus **16** hardcoded `currency: 'INR'` literals in the backend (see §5).

The two frontends are not consistent with each other: `partner` has a real `Intl.NumberFormat`-based formatter and uses it in ~11 files, while `mygrouptrip_web` has none and hand-rolls the symbol in all 30 files.

---

## Existing abstraction (partial)

| What | Where | Status |
|---|---|---|
| `formatCurrency(amount, currency = "INR")` | `partner/src/lib/utils.ts:8` | Real formatter, uses `Intl.NumberFormat("en-IN", …)`. Used in `PartnerDashboard`, `CustomerCRM`, `PartnerAnalytics`, `EventSettlements`, `EventsList`, `TravelBookings`, `TravelDepartures`, `TravelTrips`, `PayoutsLedger`. |
| `SEO_CONFIG.defaultMarket.defaultCurrency: "INR"` | `mygrouptrip_web/src/lib/seo/seoConfig.ts:56` | Used by `schemaGenerators.ts:105,203`. |
| `SEO_CONFIG.defaultMarket.currencySymbol: "₹"` | `mygrouptrip_web/src/lib/seo/seoConfig.ts:57` | **Declared but never read anywhere.** Dead config. |
| `formatINR(value)` | `mygrouptrip_web/src/components/cart/CartDrawer.jsx:20` | Local to one file. Not shared. |

---

## P0 — Genuine display bug today

### 1. `ExpensesTab` settlement panel ignores the selected currency

`mygrouptrip_web/src/components/trip/ExpensesTab.jsx`

The add-expense form offers seven currencies (`:211-217` — INR, USD, EUR, GBP, AED, THB, SGD) and the expense list renders the real currency correctly (`:404` — `{e.currency} {e.amount.toFixed(2)}`).

But the **entire settlement / balance / history section below it hardcodes `₹`**:

| Line | Rendered |
|---|---|
| `:288` | `You are owed ₹{myRow.balance.toFixed(2)}` |
| `:290` | `You owe ₹{Math.abs(myRow.balance).toFixed(2)}` |
| `:296` | `Paid: ₹{myRow.paid.toFixed(2)} · Owes: ₹{myRow.owes.toFixed(2)}` |
| `:311` | `paid ₹{r.paid.toFixed(2)} · owes ₹{r.owes.toFixed(2)}` |
| `:314` | `+₹{r.balance.toFixed(2)}` / `₹{r.balance.toFixed(2)}` |
| `:337` | `₹{h.amount.toFixed(2)}` |
| `:348` | `Pay ₹{h.amount.toFixed(2)}` |
| `:369` | `Settle ₹{h.amount.toFixed(2)}` |

**Impact:** a trip with a EUR or AED expense shows `You are owed ₹45.00` in the settlement panel while the list above it correctly says `EUR 45.00`. This is reachable today — the currency dropdown is not gated to INR. The backend also stores per-expense currency (`expenses.service.ts:107` uppercases and truncates the incoming code), so multi-currency data already persists.

This is the one finding worth fixing regardless of the India-only roadmap, because it is a self-contradicting screen rather than a country-readiness gap.

---

## P2 — Hardcoded in non-UI layers (highest migration cost)

`mygrouptrip_backend/src` — 15 `₹` occurrences in strings that get **persisted or transmitted**. These cannot be corrected retroactively once written.

| File:line | Context | Destination |
|---|---|---|
| `modules/agency/agency-booking.service.ts:554` | refund-pending notice | notification |
| `modules/agency/agency-booking.service.ts:613, 646, 657` | refund initiated / processed / pending | notification |
| `modules/agency/agency-booking.service.ts:1827` | `Received: ₹X/₹Y` | admin audit log (DB) |
| `modules/trips/services/tripLifecycle.service.ts:144` | full-refund notice on cancellation | notification |
| `modules/expenses/expenses.service.ts:210` | `💸 X paid Y ₹Z` | activity feed (DB) |
| `modules/events/events.service.ts:241` | `Ticket price must be greater than ₹0` | API error  user-visible |
| `modules/events/events.repository.ts:174` | `price_label: \`₹${minPrice}\`` | API field  consumed by frontend cards |
| `modules/admin/routes/admin-trips.routes.ts:267` | `Set Ticket Price: ₹X` | admin audit log (DB) |
| `modules/admin/routes/admin-finance.routes.ts:518` | `Net: ₹X` | admin audit log (DB) |
| `modules/notifications/email.templates.ts:57` | `Total Paid: ₹X` | transactional email |
| `services/emailService.ts:288` | `₹X` / `FREE` | transactional email |
| `modules/agency/agency-settlement-finalizer.service.ts:103`, `modules/admin/routes/admin-finance.routes.ts:472` | `// ₹47,500.00 = 4,750,000 paise` | code comment only |

The `events.repository.ts:174` `price_label` case is notable: the backend formats the symbol and the frontend renders it verbatim, so that string is unreachable by frontend-side currency config.

---

## P3 — Frontend display sites (mechanical, low risk)

### `mygrouptrip_web/src` — 103 sites, 30 files

No shared formatter exists. Highest-density files:

| File | `₹` count |
|---|---|
| `pages/admin/AdminSettings.jsx` | 21 |
| `pages/admin/AdminPayments.jsx` | 18 |
| `components/trip/ExpensesTab.jsx` | 9 (see P0) |
| `pages/admin/AdminDashboard.jsx` | 8 |
| `pages/settings/PaymentHistoryPage.jsx` | 6 |
| `components/agency/AgencyBookingModal.jsx` | 5 |
| `components/trip/TripCompareModal.jsx` | 4 |
| `components/trip/features/AnalyticsFeature.jsx` | 3 |
| `pages/landingpage/CommunityTripsSection.jsx` | 3 |
| `components/events/EventBookingModal.jsx` | 3 |

Remaining single-site files: `utils/activityFormatter.js` (2), `pages/agency/PublicAgencyProfile.jsx` (2), `components/marketplace/trip-details/TripBookingBottomBar.tsx` (2), `components/common/MarketplaceTripCard.tsx` (2), and 1 each in `types/departure.ts` (comment), `pages/public/PaymentBookingPolicy.jsx` (legal copy), `pages/events/MyTickets.jsx`, `pages/events/EventsExplore.jsx`, `pages/events/EventDetail.jsx`, `pages/agency/TravelerAgencyBookings.jsx`, `pages/admin/AdminTickets.jsx`, `pages/admin/AdminEvents.jsx`, `lib/seo/seoConfig.ts`, `lib/seo/metadataGenerators.ts`, `components/trip/PublicAgencyTripCard.jsx`, `components/modals/TripOrganizerModal.jsx`, `components/cart/CartDrawer.jsx`, `components/agency/TravelerBookingStatusModal.jsx`, `components/agency/AgencyChatDrawer.jsx`.

### `partner/src` — 17 sites, 8 files

| File:line | Nature |
|---|---|
| `lib/utils.ts:9` | `formatCurrency` fallback string `"₹0"` — the intended home, just hardcodes the default |
| `components/agency/AgencyInquiriesInbox.tsx:581` | `₹{…toLocaleString()} / seat` — bypasses the local `formatCurrency` |
| `pages/manage/travel/TravelTripBuilder.tsx:2832, 2836` | price summary `₹{…toLocaleString("en-IN")}` |
| `pages/manage/travel/TravelDepartures.tsx:568` | `Base: ₹{…toLocaleString("en-IN")}` |
| `pages/manage/travel/TravelBookings.tsx:1157` | `Remaining: ₹0` static string |
| `pages/manage/travel/TravelBookings.tsx:1110`, `TravelDepartures.tsx:628`, `EventBuilder.tsx:339` | input labels / placeholders `Price (₹)`, `Amount Received (₹)` |
| `TravelTripBuilder.tsx:1536, 1674, 1696` + prefix spans `1539, 1677, 1699` | price input labels and `₹` prefix glyphs |
| `pages/manage/PartnerSettings.tsx:126` | policy input default `"100% refund less ₹1,000 processing fee"` |
| `pages/auth/PartnerLogin.tsx:933` | marketing stat `"₹15 Cr+"` |

---

## P1 — Inconsistency that will survive any symbol swap

These are separate from the `₹` literal but are the same "hardcoded per-country" problem, and they will still produce wrong output if only the symbol is centralised.

1. **Decimal handling is inconsistent.** `partner/src/lib/utils.ts:13` sets `maximumFractionDigits: 0`, so `formatCurrency` renders `₹1,500`. The `ExpensesTab` hardcoded sites use `.toFixed(2)`  `₹1,500.00`, and bare `toLocaleString()` also defaults to 0 decimals. The same amount renders three different ways across screens.

2. **Digit grouping is inconsistent and hardcoded to India.** Some sites pass `"en-IN"` explicitly (`TravelTripBuilder.tsx:2832,2836`, `TravelDepartures.tsx:568`, `MarketplaceTripCard.tsx:463,473`, `TripBookingBottomBar.tsx:41,46`, `TripOrganizerModal.jsx:297`, `AnalyticsFeature.jsx:252,271,294`, `PaymentHistoryPage.jsx:201,348,449,464,474`, `AdminDashboard.jsx` and `AdminPayments.jsx` throughout), which yields Indian grouping (`1,49,999`). Others pass nothing (`AgencyInquiriesInbox.tsx:581`, `AgencyBookingModal.jsx:323,324,333,368`, `PublicAgencyTripCard.jsx:452`, `TripCompareModal.jsx:158,162,312,316`, `TravelerBookingStatusModal.jsx:142`, `AgencyChatDrawer.jsx:730`, `CartDrawer.jsx:20`) and inherit the browser's locale grouping (`149,999`). Indian digit grouping is a *locale* convention independent of the currency symbol — centralising `₹` alone leaves this split in place.

3. **`formatCurrency` is not used on the paths that matter most.** In `partner`, settlement and payout screens use it, but the trip builder, departures list, and the inquiries inbox do not.

---

## SEO / structured data

- `lib/seo/seoConfig.ts:57` declares `currencySymbol: "₹"` but nothing reads it (confirmed: only `defaultCurrency` is consumed, by `schemaGenerators.ts:105,203`).
- `lib/seo/metadataGenerators.ts:178` hardcodes `₹` directly inside the meta-description template (`` ` Book your place from ₹${price.toLocaleString()}.` ``) rather than using the config value. Also note the bare `toLocaleString()` with no locale.
- `pages/events/EventDetail.jsx:288` hardcodes `"priceCurrency": "INR"` in JSON-LD, duplicating what `schemaGenerators.ts` already centralises.

---

## Backend `currency: 'INR'` literals

16 hardcoded literals, plus 6 `|| 'INR'` fallbacks that at least permit an override:

| File | Count |
|---|---|
| `modules/tours/tour-booking.service.ts` | 4 |
| `modules/payments/payments.controller.ts` | 4 |
| `modules/agency/agency-booking.service.ts` | 4 |
| `modules/events/events.service.ts` | 2 |
| `modules/payments/providers/razorpay.provider.ts` | 1 |
| `modules/expenses/expenses.service.ts` | 1 |

Providers already thread a currency parameter with an `'INR'` default: `razorpay.provider.ts:52`, `cashfree.provider.ts:71,108`, `mock.provider.ts:10`, `payments.repository.ts:149`, `expenses.service.ts:107`. The gateway layer is therefore not the blocker; the call sites that pass the literal are.

---

## Intentionally India-specific — leave alone

- `mygrouptrip_web/src/pages/public/PaymentBookingPolicy.jsx:109` — legal copy stating all transactions are in INR via Razorpay/Cashfree. Must match the actual settlement arrangement.
- `mygrouptrip_web/src/lib/seo/seoConfig.ts:56` `defaultCurrency` — the India-only default, correct as-is.
- `partner/src/pages/auth/PartnerLogin.tsx:933` `"₹15 Cr+"` — marketing figure.
- `partner/src/types` and `mygrouptrip_web/src/types/departure.ts:11` — code comments about paise.

---

## If/when multi-country is on the roadmap

Ordered by cost, cheapest first. None of this is required while India-only is the plan.

1. **Fix the `ExpensesTab` P0** — it is wrong now, and it is a 1-file change.
2. **Add `formatCurrency` to `mygrouptrip_web/src/lib/utils.js`**, mirroring `partner/src/lib/utils.ts:8`, and take an explicit `currency` argument with `"INR"` default. Then sweep the 30 web files. Mechanical, and no behaviour change while the default is INR.
3. **Route `partner`'s 6 remaining stragglers** through the `formatCurrency` it already has.
4. **Decide the decimals policy** (0 vs 2) and apply it once, centrally, rather than per-site.
5. **Decide the grouping-locale policy** and pass it explicitly everywhere instead of relying on the browser default.
6. **Thread currency through the backend** call sites that hardcode `'INR'`, so the existing provider parameterisation is actually used.
7. **Handle the non-UI strings last** (§2) — email templates, notifications, and audit-log details are the only items that are genuinely expensive to change later, because already-written rows and already-sent messages cannot be re-rendered.
