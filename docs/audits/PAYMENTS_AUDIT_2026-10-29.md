# Payments audit — traveler, partner and admin

Date: 2026-10-29
Scope: every money flow on the traveler website, partner portal, admin screens and backend.
Method: code review of all three sides, backend payment test suite, and live checks on the partner portal as `mgtagency@mygrouptrip.in`.
No payment was made, no refund or payout was triggered, and no Cashfree command was run.

## What was and wasn't tested

| Side | Live in browser | Code review |
| --- | --- | --- |
| Partner | Bookings, Payouts Ledger, bank/settlement APIs | Full |
| Traveler | Not yet. Needs a non-agency traveler account. | Full |
| Admin | Not yet. Needs the admin password. | Full |

Backend payment tests: **240 pass, 1 fails.** The failure (`cashfree_workflow_controls.test.ts`, "partner ledger exposes only owned stages") is an out-of-date test. The code now also filters `amount_paise > 0`, and the test's expected query wasn't updated.

## Safe today

- No admin or partner action can send a live Cashfree payout. Transfers need four `CASHFREE_PAYOUTS_*` env flags, AUTOMATIC mode, unpaused controls and non-zero limits; the defaults are OFF, paused and 0.
- Manual "initiate" and "mark paid" settlement routes always return 409.
- Traveler price is set by the server, and payment success comes only from a server-side Cashfree order lookup or a signed webhook.
- Bank verification really calls Cashfree Secure ID, with separate credentials, and `/agency/bank-accounts` masks account numbers.
- PG, Payouts and Secure ID clients are separate. Razorpay lives under `integrations/legacy`, apart from the exceptions listed below.

## Fix first (High)

| ID | Side | Issue | Where |
| --- | --- | --- | --- |
| PAY-01 | Partner | **Full bank account number returned by `/agency/me`.** Confirmed live: one unmasked account number inside `draft_data`. | `bank.service.ts` 213-224, 259-269, 673-683 write it; `agency-profile.service.ts` 319-364 returns it |
| PAY-02 | Partner | **Any logged-in user can read another operator's passenger manifest.** Passing `trip_id` replaces the ownership filter. | `agency-booking.service.ts` 984-988; route has no capability check `agency.routes.ts` 577-582 |
| PAY-03 | Admin | **Admin refunds of Cashfree-paid event tickets go to Razorpay.** Event bookings are saved without `payment_provider`, which defaults to `razorpay`. | `payments.service.ts` 247-290; `schema.prisma` 905; `admin-finance.routes.ts` 78-87; also `bookings.service.ts` 70-82 |
| PAY-04 | Admin | **Event refund approval can repeat.** No state check or lock. Each approval puts seats back on sale again, a retried Cashfree refund reports "failed" although it exists, and pending refunds never update. | `admin-finance.routes.ts` 37-121 |
| PAY-05 | Admin | **Manual booking status change ignores seats.** Cancel doesn't free seats; reverting doesn't recheck capacity; cancelled tickets can still check in. | `admin-trips.routes.ts` 955-1043 |
| PAY-06 | Admin | **Deleting a tour or agency hides paid bookings.** Departures cascade-delete, paid bookings lose their link, no refund is raised, and bank accounts are hard-deleted. | `admin-trips.routes.ts` 400-438; `admin-agencies.routes.ts` 313-421 |
| PAY-07 | Traveler | **Late payments are lost.** Cashfree orders have no expiry, while seat holds expire after 10 minutes and pending bookings after 15. A late payment is taken but never confirmed or refunded, and it is hidden from My Bookings and payment history. | Cashfree order creation; booking sweeper |
| PAY-08 | Traveler | **Payment history shows expired and cancelled orders as PAID** and counts them in Total Paid. | Payment history status mapping (default branch) |
| PAY-09 | Traveler | **Cashfree `return_url` is `/user/bookings`, which doesn't exist**, and no return page calls verify. A redirected traveler lands on a 404 after paying. | Cashfree order `return_url` |
| PAY-10 | Partner/Admin | **Offline cash counted as platform-owed money.** Settlement and payout math include manual cash/UPI orders, charge commission on them, and subtract refunds twice. | `agency-settlement.service.ts` 115-150; `agency-settlement-finalizer.service.ts` 70-118; admin `/finance/settlements` 410-445 |

## Medium

| ID | Side | Issue |
| --- | --- | --- |
| PAY-11 | Partner | Bookings table **Payment column always "—"**. Manifest rows win the dedupe and carry no payment fields, so "Due" never shows either (`TravelBookings.tsx` 205-243, 264-270). |
| PAY-12 | Partner | **₹1 amounts are real stored data, not a display bug** (departure priced ₹1, i.e. `price_paise = 100`). `formatCurrency` rounds to whole rupees, so ₹0.50–₹1.49 all show "₹1". |
| PAY-13 | Partner | Manifest emits one row per ticket at the **full booking total**. A 3-seat booking shows 3 rows × full price, and CRM spend triples. |
| PAY-14 | Partner | **Settlement summary disagrees with the Bookings page.** Live: summary says 0 gross and 0 confirmed bookings while Bookings shows 7 confirmed. Several ₹0 payout rows have sat in `processing` since 26 Oct. |
| PAY-15 | Partner | Manual booking trusts client `unit_price`/`total_amount`, accepts amount received above the total, and accepts "partially paid" with ₹0 or the full amount. `PaymentOrder`/`Refund` amounts are rupee floats, not paise. |
| PAY-16 | Partner | Reusing a UTR/transaction ref on two manual bookings returns a raw 500 (`payment_id` is unique). |
| PAY-17 | Partner | Payouts Ledger is reachable and in the menu although `AGENCY_PAYOUTS_ENABLED=false` (confirmed live). Backend `/agency/payouts` and `/agency/settlements/summary` have no flag check. |
| PAY-18 | Partner | Penny-drop can mark an account `verified` with no registered name or provider ref, and the UI says "verified successfully" without checking the response. Bank delete skips OTP on one route. |
| PAY-19 | Partner | New bookings can take up to 5 minutes to appear (cache key mismatch), which invites duplicate manual entries. Pending bookings get the toast "Manual booking confirmed!". |
| PAY-20 | Traveler | Checkout can invite a second payment. Event modal's waiting/failed screens never show; agency and tour modals re-enable Pay after an unconfirmed payment; seat holds aren't released on cancel. |
| PAY-21 | Traveler | **No traveler cancel or refund screen.** The APIs exist but nothing calls them. Agency cancel marks the order `refunded` before the gateway refund succeeds. My Bookings hides cancelled bookings and refund status. |
| PAY-22 | Host | Event publish fee creates a Cashfree order and opens Razorpay checkout with it, so publish payments can't succeed. |
| PAY-23 | Admin | Settlements dashboard: five queries `.catch(() => [])`, so a DB error shows ₹0 totals as success. Partial refunds ignored, multi-item bookings double-counted, departures already paid by two-stage payouts still show "Eligible". |
| PAY-24 | Admin | Tour bookings screen recomputes commission at today's rate, mixes totals across pages, labels manual confirmations "Paid & verified", and says "Disbursed to agencies" for money never paid out. |
| PAY-25 | Admin | Cashfree Easy Split vendor sync creates an ACTIVE vendor with `verify_account: false`, can use an unverified bank account, and needs no confirmation. |
| PAY-26 | Admin | One admin can switch on AUTOMATIC payouts with auto-approve in one save. There is no second approver. |
| PAY-27 | Admin | Refund button has no confirmation or amount, hides the backend error, and says "approved successfully" for pending refunds. |
| PAY-28 | Admin | CSV export: current page only, includes email and phone, no quoting or formula-injection guard, and `#` truncates the file. |

## Low

- Some role checks compare lowercase `'admin'` while the role is stored uppercase. This fails closed (`bookings.service.ts` 55, `events.service.ts` 333/485/569/603).
- Missing provider defaults to "Razorpay" in admin ledgers, so manual bookings show as Razorpay. Admin bookings list calls Razorpay directly outside the legacy client.
- Commission falls back to 5% silently on a DB error. Out-of-range commission (e.g. 150) is clamped instead of rejected.
- "Preview" payout automation writes plans and calls the live Payouts status API.
- Admin dashboard revenue excludes tour bookings. Event-booking sums include refunded/cancelled rows.
- Partner: invented payout IDs when none exist, delete OTP in the query string, and flag comments that say "disabled" for flags set to `true`.

## Check with the team

- **Commission rate is 0.2%.** This operator's live settlement summary returns `commission_rate_percentage: 0.2`. The field is a percentage, so this is 0.2%, not 20%. Confirm the platform setting or override is what you intended.

## Still to test live

1. Traveler: My Bookings, payment history, Cashfree sandbox checkout (success, failure, cancel, late payment), receipt. Needs a non-agency traveler login and Cashfree **sandbox** keys.
2. Admin: tour bookings, ledger, settlements, refunds, settlement controls, commission settings. Needs the admin password.

## Fixed on 29 October 2026 (backend, no data changed)

- **PAY-07, partly.** An event or agency-trip payment that Cashfree confirms after the hold expired is now accepted if tickets or seats remain. Agency trips re-check seats under the trip lock first. If they are gone, it is still refused (409) and needs a manual refund. Tour departures are unchanged. Cashfree's order expiry is a dashboard setting (Settings > Preferences); it was left in the account, not code.
- **PAY-08.** Payment history marks expired and cancelled orders FAILED, unpaid manual reservations PENDING, and cancelled orders awaiting or failing their refund REFUND_PENDING. Only paid orders count as PAID.
- **PAY-21, partly.** Two simultaneous agency cancels can no longer both refund: only the request that moves the order out of `paid` continues.
- **New: event refunds went to Razorpay.** Event tickets now record the provider that took the payment, so new Cashfree tickets refund through Cashfree. Tickets sold before this still say `razorpay`.
- **New: My Tickets showed unpaid and non-event orders.** It lists only paid event orders and no longer counts orders merged into a ticket twice.

## Fixed on 29 October 2026 (website checkout)

- **PAY-09.** New Cashfree orders return to `/user/my-bookings`. `/user/bookings` now permanently redirects there, so orders created before the change no longer land on a 404.
- **PAY-20.** Closing Cashfree checkout is no longer shown as a failure. The website asks the backend, which confirms only after Cashfree reports the order paid. If it isn't paid, the traveller sees a neutral message with **Resume payment**, which reopens the same Cashfree order, and **Check payment status**. Pay does not create a second order while the hold lasts. Seat count and traveller details are locked during that time. When the hold ends, the traveller is told to check My Bookings before paying again. This applies to agency trips, tour departures and events. The event modal's waiting and unconfirmed screens now actually render.
- **New: sandbox and production could disagree.** Order responses report the same Cashfree environment the backend uses to create the order. The website opens checkout only for a known environment and no longer falls back to sandbox. Event and tour order responses also include the hold expiry.
- **Removed:** an unused second checkout path (`BookingPaymentService`, `useBookingFlow`, `marketplace/bookings.service`) that called Cashfree without an environment and verified with the wrong arguments.
- **Booking dialogs** now scroll on small phones instead of hiding their buttons below the screen.

## Fixed on 29 October 2026 (bank account numbers)

- **PAY-01.** `/agency/me` now masks every account-number key in `draft_data` (last four digits only). The same leak existed in `/host/profile`, the event-host draft save and submit responses, and `/host/dashboard`, which also returned raw bank account rows. All are now masked.
- **New: partners could write the payout fallback bank.** Payouts and Cashfree vendor sync fall back to `draft_data.bank_account_number` when no bank account row exists, and both draft endpoints stored whatever the client sent. Client drafts can no longer set bank fields, and existing server-written bank details are kept when a host draft is replaced. Only the bank account service writes them.
- Stored rows are unchanged; masking happens when the response is built. Admin screens still show full numbers from `draft_data` for review.

Still open: PAY-22 (publish fee opens Razorpay), the traveller cancel screen, the merged-ticket refund amount, automatic refunds when a late payment can't be honoured, and seat holds that aren't released when checkout is abandoned (they expire after 10 minutes).

## Fixed on 29 October 2026 (event refund approval)

- **PAY-04.** Admin and host approvals now share `EventRefundService`. An approval first claims the booking (`refund_status` moves to `processing` only if it is still an open request on a confirmed ticket), so a double click or a second admin gets "already being processed". Seats go back on sale only when that claim moves to `pending` or `refunded`, which happens once. A pending refund's ticket is cancelled at the same time.
- Approving a `pending` refund again re-checks Cashfree instead of refunding again. The Cashfree refund webhook now does the same for event tickets, so pending refunds update on their own.
- A retried Cashfree refund that Cashfree rejects as a duplicate `refund_id` now returns the existing refund instead of "failed". Cashfree `FAILED` and `CANCELLED` refunds are reported as failed rather than pending.
- A gateway failure returns the request to its earlier state with seats untouched. A claim left behind by a crash is retried with the same `refund_id` after two minutes; `refunded_at` holds the claim time while `processing`.
- **New: hosts could refund another host's booking.** The host route checked the event but not that the booking belonged to it. It now returns 404.
- Reject only works on open requests; it can no longer reopen a refund already sent to Cashfree.
- The admin refund queue shows Processing, Pending and Failed states, offers Check Status for pending refunds, disables buttons while a request runs, and shows the server's reason on errors. Payment history shows pending event refunds as Refund pending.

Still open from this area: a refund that fails at the bank after the ticket was cancelled needs a manual payout to the traveller (it shows as Refund Failed with no actions). PAY-05 (manual status changes ignore seats; the older `/events/.../check-in` route doesn't check ticket status).
