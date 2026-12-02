# Frontend Issues Ledger (MyGroupTrip)

Tracked from the frontend review of `mygrouptrip_web` (traveler) and `partner` (operator portal).
Severity: 🔴 high / 🟠 medium / 🟡 low.

Rules:
- Backend errors return `{ detail: string }` — frontends must extract and show `detail` via `formatApiError`, never swallow or drop it.
- Fix statuses: `OPEN` -> `FIXED`. Run project build + tests after each batch.

## mygrouptrip_web (traveler)

| ID | Sev | Area | Location | Issue | Status |
| --- | --- | --- | --- | --- | --- |
| WEB-01 | 🔴 | OTP | `src/pages/ForgotPassword.jsx:46` | Posts to `/auth/verify-reset-otp` — route does not exist (backend exposes `/auth/verify-otp`). Password-recovery OTP step 404s. | FIXED |
| WEB-02 | 🔴 | OTP | `src/pages/ForgotPassword.jsx:65` | Sends `{ reset_token, password }` but backend `ResetIn` expects `token` — reset step fails. | FIXED |
| WEB-03 | 🔴 | Error surface | `src/components/auth/AuthModal.tsx:273` | Empty `catch {}` swallows `/auth/lookup` failures; silently falls back to PASSWORD state. | FIXED |
| WEB-04 | 🔴 | Payments | `src/components/events/EventBookingModal.jsx:217-218` | `rzp.open(); onClose()` unmounts dialog while Razorpay open; handler races unmount; "cancelled" can fire after success. | FIXED |
| WEB-05 | 🟠 | Error surface | `src/pages/admin/AdminTrips.jsx:133` | Reads `err.response.data.message`; backend uses `detail` -> real reason dropped. | FIXED |
| WEB-06 | 🟠 | Error surface | `src/pages/admin/AdminTrips.jsx:148` | Same `detail` vs `message` mismatch in delete-trip catch. | FIXED |
| WEB-07 | 🟠 | Error surface | `src/pages/admin/AdminAuditLogs.jsx:17-18` | `console.error` only; renders misleading "No audit logs" empty state on failure. | FIXED |
| WEB-08 | 🟠 | Error surface | `src/pages/events/EventDetail.jsx:72,123,216` | Raw `detail` passed to toast -> `[object Object]` if array/object; bypasses `formatApiError`. | FIXED |
| WEB-09 | 🟠 | OTP | `src/pages/ForgotPassword.jsx:192`, `src/pages/VerifyOtp.jsx` | Resend has no cooldown; repeat taps spam endpoint. | FIXED |
| WEB-10 | 🟠 | Auth | `src/contexts/AuthContext.jsx:114-125` | Bails to logged-out when no `mgt_token`, never probes `/auth/me`; cookie-only sessions unusable. | FIXED |
| WEB-11 | 🟠 | Auth | `src/lib/api.js:45-54` | 401 interceptor hard-redirects on login POST itself; wrong-password yanks user to /login mid-typing. | FIXED |
| WEB-12 | 🟠 | Auth | `src/contexts/WorkspaceContext.tsx:103` | Reads `localStorage.getItem("token")` instead of `mgt_token`; Bearer never attached. | FIXED |
| WEB-13 | 🟠 | Security | `useLiveTrackingSocket.js:22`, `useEventInventorySocket.js:22`, `useNotificationsSocket.js:22`, `useTripInventorySocket.js:43`, `TripChat.jsx:217`, `api.js:612` | Full JWT exposed in WebSocket URL query params (logs/history leak). | FIXED |
| WEB-14 | 🟠 | Payments | `EventBookingModal.jsx:238-340` | `paymentState` waiting/failed branches dead for paid events (dialog closed during Razorpay). | FIXED |
| WEB-15 | 🟡 | Error surface | `src/pages/admin/AdminSettings.jsx:120-122` | Load/save failures `console.error` only; settings silently keep defaults. | FIXED |
| WEB-16 | 🟡 | Error surface | `src/pages/admin/AdminDashboard.jsx:109-110` | Stats failure `console.error` only; dashboard shows zeros. | FIXED |
| WEB-17 | 🟡 | Error surface | `src/pages/admin/AdminAnalytics.jsx:79-80` | Generic "Couldn't load analytics" drops `detail`. | FIXED |
| WEB-18 | 🟡 | Error surface | `src/pages/admin/AdminEvents.jsx:22` | Generic "Failed to load events" drops `detail`. | FIXED |
| WEB-19 | 🟡 | Error surface | `src/pages/events/EventDetail.jsx:200` | Generic "Failed to post announcement" hides server reason. | FIXED |
| WEB-20 | 🟡 | OTP | `src/components/auth/AuthModal.tsx:263-268` | Success toast even when OTP send response has no ack. | FIXED |
| WEB-21 | 🟡 | Security | `src/pages/VerifyOtp.jsx:31` | Reset token placed in URL query string (history/log leak). | FIXED |
| WEB-22 | 🟡 | Roles | `src/contexts/AuthContext.jsx:88` | Permissions only map ADMIN; other backend roles not mirrored. | FIXED |
| WEB-23 | 🟡 | Roles | `src/` | `is_verified_host` from `/auth/me` has zero usages (host status ignored in UI). | FIXED |
| WEB-24 | 🟡 | API | `src/lib/api.js:443-454` (`getDepartures`) | First endpoint failure silently swallowed; fallback errors surface without context. | FIXED |
| WEB-25 | 🟡 | Build | `vite build` | `index` chunk 2.8MB (gzip 722kB) over budget; no code splitting. | FIXED |

## partner (operator portal)

| ID | Sev | Area | Location | Issue | Status |
| --- | --- | --- | --- | --- | --- |
| PTR-01 | 🔴 | Auth | `src/lib/api.ts:67-69` | 401 interceptor purges `mgt_token`/`mgt_active_mode`/session but not `mgt_active_business_id`. | FIXED |
| PTR-02 | 🔴 | Auth | `src/contexts/AuthContext.tsx:49-51,98-100`, `PartnerProtectedRoute.tsx:28` | Logout/revoked/route purge leave `mgt_active_mode`/`mgt_active_business_id` behind. | FIXED |
| PTR-03 | 🔴 | OTP | `src/pages/onboarding/PartnerOnboarding.tsx:292` | Fabricates `"req_id"` fallback string; OTP verify then fails confusingly. | FIXED |
| PTR-04 | 🔴 | Check-in | `src/pages/manage/events/EventAttendees.tsx:79,98` | `verifyQrCheckIn(...).catch(() => {})` swallows rejection then marks checked-in + success toast (false-success bypass). | FIXED |
| PTR-05 | 🔴 | RBAC | `src/**` | No business role capability gating; team RBAC APIs never called; all nav shown to every role. | FIXED |
| PTR-06 | 🟠 | OTP | `PartnerOnboarding.tsx:293-295` | Claims "OTP sent" on any 2xx without server ack. | FIXED |
| PTR-07 | 🟠 | OTP | `PartnerOnboarding.tsx:320-328` | Inner catch swallows `/operator/verify-mobile` failure and silently retries `/otp/verify`. | FIXED |
| PTR-08 | 🟠 | OTP | `PartnerOnboarding.tsx:339-344` | Autosave/`refreshProfile` `.catch(() => {})`; "verified" claimed even if phone never persisted. | FIXED |
| PTR-09 | 🟠 | Auth | `PartnerLogin.tsx:588-592` | Auto-login failure shows success toast; bounces to password step. | FIXED |
| PTR-10 | 🟠 | OTP | `PartnerLogin.tsx:681-689` | Resend failure silently re-invokes OTP send (duplicate sends). | FIXED |
| PTR-11 | 🟠 | Error surface | `EventAttendees.tsx:46`, `EventsList.tsx:45` | `.catch(() => ({ data: [] }))` hides detail, renders empty/errorless list. | FIXED |
| PTR-12 | 🟠 | Error surface | `EventBuilder.tsx:87` | Edit-mode load failure `console.warn`; save can clobber existing event. | FIXED |
| PTR-13 | 🟠 | Runtime | `QRScannerModal.tsx:38` | `/events/${eventId}/checkin` can interpolate `undefined`. | FIXED |
| PTR-14 | 🟠 | Fake save | `PartnerSettings.tsx:17-19` | `handleSave` only toasts success — no API call. | FIXED |
| PTR-15 | 🟠 | Error surface | `BusinessProfile.tsx:205-210` | Blind fallback to `/agency/draft` swallows primary validation detail. | FIXED |
| PTR-16 | 🟠 | Fake save | `BankAccounts.tsx:31-60` | Add-account is local-state fake; never calls backend. | FIXED |
| PTR-17 | 🟠 | Error surface | `PayoutsLedger.tsx:30`, `EventSettlements.tsx:29`, `PartnerAnalytics.tsx:19` | `.catch(() => ({ data: [] }))` hides errors, shows empty treasury/analytics. | FIXED |
| PTR-18 | 🟠 | Fake save | `TravelLiveChat.tsx:303-309` | Departure-room broadcast never calls API; marks "sent" + success toast; disappears on refresh. | FIXED |
| PTR-19 | 🟠 | Error surface | `TravelLiveChat.tsx:181` | Uses `err?.message` instead of `formatApiError`; hides `detail`. | FIXED |
| PTR-20 | 🟠 | Error surface | `AgencyInquiriesInbox.tsx:205-249` | Reply/delete failures toast generic strings, drop `detail`. | FIXED |
| PTR-21 | 🟡 | Roles | `PartnerDashboard.tsx:319-323` | Case-sensitive status compare (lowercase stored value false-negative). | FIXED |
| PTR-22 | 🟡 | Security | `.env`, `.env.production` git-tracked; `.gitignore` doesn't ignore `.env` | Committed env files; unused `VITE_API_URL`. | FIXED |
| PTR-23 | 🟡 | Security | `GoogleSignInButton.tsx:14-16` | Hardcoded `GOOGLE_CLIENT_ID` fallback literal in source. | FIXED |
| PTR-24 | 🟡 | Cleanup | `src/store/agencySlice.ts`, `tripsSlice.ts`, `eventsSlice.ts` | Dead Redux slices — thunks defined, no components use store. | FIXED |
| PTR-25 | 🟡 | Build | `vite build` | Vendor bundle 917kB (gzip 245kB) over budget; no code splitting. | FIXED |
| PTR-26 | 🔴 | Create trip | `TravelTripBuilder.tsx` stepper | Steps 1–3 show a green check after you jump ahead, even when those steps are empty. Review still says "Not set" and **Publish Trip** stays enabled. | FIXED |
| PTR-27 | 🟠 | Create trip | `TravelTripBuilder.tsx` step label | Step 3 label is misspelled **Iteniary**. | FIXED |
| PTR-28 | 🟠 | Create trip | `tourBuilderTypes.ts` validation copy | Broken copy: "Please enter a Overview", "Enter a Dates and time", "Enter a end date and time.", "A cover photo URL is required…". Errors also appear as soon as you open step 2 or 3. | FIXED |
| PTR-29 | 🟡 | Create trip | `TravelTripBasicsStep.tsx` | Title field is 50 characters and the placeholder is clipped. Start-location placeholder clips to "KCF". Date label says "and time" but the inputs are date-only. Empty form shows "1 days / 0 nights". Trip-stop placeholder is the trip-title example. Tagline placeholder is pickup/drop-off text. | FIXED |
| PTR-30 | 🟡 | Create trip | Pricing step | "Adventures only" and placeholders ending in "..etc". Sticky Continue covers the bottom of step 3. | FIXED |
| PTR-31 | 🟠 | Bookings | `TravelBookings.tsx` | Confirmed list loads (7 rows, all "Testing 23-20-2026", 31 Oct 2026, 1 seat) but every recorded amount is **₹1** and Payment is "—". Pending and Cancelled are empty. Payment and Status columns sit outside the first viewport. Trip filter includes junk titles (`#ff6038`, a Figma prompt, "Mountain Claimber's"). | FIXED |

## traveler feature track

| ID | Sev | Area | Location | Issue | Status |
| --- | --- | --- | --- | --- | --- |
| WEB-26 | 🟠 | Feature track | `src/config/tripFeatures.js` | Mobile trip features include Memories, Timeline, and SOS. Web had Timeline imported but not registered. Timeline is now registered. Memories, SOS, and Recap stay commented and are still missing from the traveler menu. | OPEN |
| WEB-27 | 🟠 | Create trip | `src/screens/CreateTrip.jsx` | Signed-in approved agency opening `/user/trips/new` is sent to the partner builder. This account never sees the community create form. | OPEN |

### Payments track (2026-10-29)
Full list with file/line references: `docs/audits/PAYMENTS_AUDIT_2026-10-29.md` (PAY-01 to PAY-28, all OPEN). Top items:

| ID | Sev | Side | Issue | Status |
|----|-----|------|-------|--------|
| PAY-01 | 🔴 | Partner | `/agency/me` returns a full bank account number in `draft_data` (confirmed live). | OPEN |
| PAY-02 | 🔴 | Partner | `/agency/manifest/current?trip_id=` exposes other operators' passengers. | OPEN |
| PAY-03 | 🔴 | Admin | Admin refund of Cashfree event tickets is routed to Razorpay. | OPEN |
| PAY-07 | 🔴 | Traveler | Payment after hold expiry is taken but never confirmed or refunded. | OPEN |
| PAY-08 | 🔴 | Traveler | Payment history shows expired/cancelled orders as PAID. | OPEN |
| PAY-09 | 🔴 | Traveler | Cashfree return URL `/user/bookings` is a 404. | OPEN |
| PAY-10 | 🔴 | Partner/Admin | Offline cash counted in settlements and payouts, with commission charged on it. | OPEN |
| PAY-11 | 🟠 | Partner | Bookings "Payment" column always "—". | FIXED |
| PAY-17 | 🟠 | Partner | Payouts Ledger reachable while `AGENCY_PAYOUTS_ENABLED=false`. | OPEN |
| PAY-21 | 🟠 | Traveler | No cancel/refund screen; cancelled bookings hidden. | OPEN |

## Verification
- mygrouptrip_web: `npm run build` — PASSED at review; re-run after fixes.
- partner: `npm run build` (tsc + vite) — PASSED at review; `npm test` (vitest) — 26/26 at review; re-run after fixes.