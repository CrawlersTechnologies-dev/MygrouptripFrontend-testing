# Departures — Code Review

Status: **🟢 ALL FINDINGS FIXED** — 15 findings, 5 at P0. All resolved; verified by
typecheck, lint, and unit tests.
Last reviewed: 2026-09-25

Scope: the full Departures lifecycle across `partner` and `mygrouptrip_backend`.
Method: static source review. **No browser/runtime pass was performed** — E2E was
skipped (no approved-operator credentials, and the database is a shared remote
Supabase instance). Correctness is covered by unit tests only.

---

## How Departures is meant to work

A **Tour** is the product. A **Departure** is one dated, priced, seat-limited *run* of it.

```
Tour  (title, itinerary, base_price, total_seats)
 └── Departure  (start_date, end_date, price_paise, total_seats, booked_seats, status)
      └── SeatHold / BookingItem
```

Business key: **`tour_id + start_date`**. A tour may have many departures, but only one
per start date. The tour holds the product; the departure holds this specific run.

Seats available = `total_seats − booked_seats − active (unexpired) seat holds`.

| Action | Endpoint | Service | Effect |
|---|---|---|---|
| List | `GET /tours/business/mine` | `ToursService` | Tours with nested departures |
| Create | `POST /business/mine/:tourId/departures` | `createDeparture` | Reuses row on same start date, else inserts |
| Update | `PATCH /business/mine/departures/:id` | `updateDeparture` | In-place by `departure_id` |
| Status | `PATCH /departures/:id/status` | `updateStatus` | Writes the `status` column |
| Delete | `DELETE /business/mine/departures/:id` | `deleteDeparture` | Refused if booked or actively held |

---

## Findings

| ID | Area | Issue | Severity | Status |
|---|---|---|---|---|
| DEP-001 | Edit | Editing a departure silently resets its status to `OPEN` | **P0** | Fixed |
| DEP-002 | Edit/Delete | Edit and Delete offered on legacy rows, then sent to the canonical API | **P0** | Fixed |
| DEP-003 | Dashboard | A full departure can be toggled back to `OPEN`  oversell | **P0** | Fixed |
| DEP-004 | Create | Create falls back to a second write system on *any* error | **P0** | Fixed |
| DEP-005 | Status | No status whitelist — arbitrary strings persisted to a `String` column | **P0** | Fixed |
| DEP-006 | Status | `updateStatus` can un-cancel / reopen a concluded departure | P1 | Fixed |
| DEP-007 | Status | Lowercase `'planning'` write violates the casing contract | P1 | Fixed |
| DEP-008 | Backend | N+1 query in `listTourDepartures` | P1 | Fixed |
| DEP-009 | Status | Departure/trip id-namespace guessing strips prefixes | P1 | Fixed |
| DEP-010 | Builder | Builder only ever edits the earliest departure | P1 | Fixed |
| DEP-011 | Builder | Builder overwrites tour `base_price` on every save | P1 | Fixed |
| DEP-012 | Dashboard | Blind retry across status endpoints masks the real failure | P2 | Fixed |
| DEP-013 | Dashboard | 3-tier fallback retries on 403/409/400, masking real errors | P2 | Fixed |
| DEP-014 | Create | New batch price defaults to the *cheapest* existing departure | P2 | Fixed |
| DEP-015 | Backend | `getDeparture` spread the full row and tour record publicly | P2 | Fixed |

> DEP-012 note: the `/departures/:id/status` alias **is** mounted, in `app.ts`
> (not `tours.routes.ts`). The real defect was retrying it blindly across
> namespaces, which is what DEP-012/013 now remove.

---

## P0 detail

> All five P0s below are **fixed**. Each section describes the defect as originally
> found, so the "before" code is preserved for reference.

### DEP-001 — Editing a departure silently resets its status to `OPEN` — ✅ Fixed

Now destructures `status` out of the payload on the edit path, so the stored status
is never touched by a field edit.

`partner/src/pages/manage/travel/TravelDepartures.tsx:377-386`

One payload is built and sent on **both** create and edit:

```ts
const payload = {
  start_date: …, end_date: …, total_seats: …,
  price_paise: Math.round(Number(newBatch.price_per_seat) * 100),
  status: "OPEN",              // :382  <-- always sent
};

if (editingDepartureId) {
  await api.patch(`/tours/business/mine/departures/${editingDepartureId}`, payload);
}
```

`mygrouptrip_backend/src/modules/tours/departures.service.ts:178-180` applies any supplied
`status` unconditionally. So editing a `SOLD_OUT`, `CANCELLED`, or `COMPLETED` departure
to change its price **reopens it**.

**Fix:** omit `status` from the PATCH payload; only send it on create.

---

### DEP-002 — Edit and Delete offered on legacy rows, then sent to the canonical API — ✅ Fixed

`partner/src/pages/manage/travel/TravelDepartures.tsx:636-658`

The Edit button is ungated. The Delete button is gated only on `booked_seats === 0` — never
on `is_legacy`. Both then call the canonical endpoint:

- Edit  `PATCH /tours/business/mine/departures/${dep.id}` (`:386`)
- Delete  `DELETE /tours/business/mine/departures/${dep.id}` (`:146`)

But a legacy row's id belongs to the agency tables, not `departures`. The backend proves the
ids are cross-namespace — `departures.service.ts:314` has to strip `dep_trip_` / `dep_`
prefixes and try three id shapes to resolve one. So these calls either 404 or, worse, write
against an unrelated record.

**Fix:** hide or disable both actions when `dep.is_legacy`; route legacy writes to the
agency endpoints or make them read-only.

---

### DEP-003 — A full departure can be toggled back to `OPEN`  oversell — ✅ Fixed

`partner/src/pages/manage/PartnerDashboard.tsx:118`, `:262-264`

Status is **synthesised** at load time when the backend sends none:

```ts
const depStatus = (d.status || (isFull ? "SOLD_OUT" : "OPEN")).toUpperCase();  // :118
```

The toggle then reads that synthesised value back as if it were real:

```ts
const currentStatus = (dep.status || "OPEN").toUpperCase();  // :262
const isCurrentlyOpen = currentStatus === "OPEN";            // :263  false for SOLD_OUT
const nextStatus = isCurrentlyOpen ? "CLOSED" : "OPEN";      // :264  -> "OPEN"
```

A full departure therefore displays `SOLD_OUT`, and toggling it PATCHes `status: "OPEN"`,
making it bookable again despite zero seats remaining. The existing guard at `:255` only
checks the **date**, so it does not catch this.

**Fix:** never toggle from a derived value. Base the decision on the stored status, and
refuse when `booked_seats >= total_seats` or active holds exist.

---

### DEP-004 — Create falls back to a second write system on *any* error — ✅ Fixed

`partner/src/pages/manage/travel/TravelDepartures.tsx:389-398`

```ts
try {
  await api.post(`/tours/business/mine/${newBatch.tour_id}/departures`, payload);
} catch (tourDepErr: any) {
  try {
    await api.post(`/agency/trips/${newBatch.tour_id}/departures`, payload);
  } catch { throw tourDepErr; }
}
```

The catch is unconditional. A `409` from the duplicate guard — or a `400` validation
failure — is not a routing problem, yet the code responds by writing to a **different
system**. This can recreate exactly the duplicate rows the guard exists to prevent.

**Fix:** fall back only on `404` (route genuinely absent). Re-throw `400`/`409` immediately.

---

### DEP-005 — No status whitelist; arbitrary strings persisted — ✅ Fixed

`mygrouptrip_backend/src/modules/tours/departures.service.ts:285-297`
`mygrouptrip_backend/src/modules/tours/tours.routes.ts:260`

```ts
const normStatus = (status || 'OPEN').toUpperCase();   // :285  no validation
…
data: { status: normStatus },                          // :297  written straight through
```

The route passes `request.body?.status` through untouched. `Departure.status` is a plain
`String` with only a comment (`schema.prisma:1531`), so `FOO`, `"CANCELLED "`, or a 10 KB
string all persist and are then rendered by the UI.

`mygrouptrip_backend/src/utils/roles.ts` contains **no** departure-status constants, which
also breaches that file's own "single source of truth for status names" rule.

**Fix:** add a canonical `DEPARTURE_STATUSES` set to `roles.ts` and reject anything outside
it with a `400`.

---

## P1 detail — resolved

**DEP-006** — `updateStatus` had no guard on start date or current status, so `CANCELLED  OPEN`
was a single request. **Fixed:** reopening is refused for a past start date, a `CANCELLED` or
`COMPLETED` row, or a fully-booked departure. Comparisons are case-insensitive and a missing
`start_date` no longer throws a 500.

**DEP-007** — wrote `status = 'planning'` in lowercase while every comparison uses `'PLANNING'` —
a direct `AGENTS.md` §1 breach. **Fixed:** now `'PLANNING'`.

**DEP-008** — one `seatHold.aggregate` per departure inside `Promise.all`; 20 departures = 21
queries. **Fixed:** replaced with a single `groupBy` on `departure_id`.

**DEP-009** — stripped `dep_trip_`/`dep_` and matched `trip_id` against three shapes, so a crafted
id could resolve to an arbitrary trip. Authorization *was* verified, so this was not an authz hole,
but it crossed namespaces. **Fixed:** `updateStatus` now takes an explicit
`source: 'departure' | 'trip'`; a canonical cuid can no longer fall through to the trip namespace,
while `dep_`-prefixed legacy ids still resolve.

**DEP-010** — the builder hydrated only `serverTour.departures[0]`, so editing a trip silently
updated just the earliest departure and the rest were unreachable. **Fixed:** new
`pickEditableDeparture()` selects the next upcoming departure, falling back to the latest when all
are past, and is used at both hydration sites. Multi-departure selection in the builder UI is still
not offered — that remains a feature gap, not a defect.

**DEP-011** — `payload.base_price = Number(formData.departure_price)` on every save, so the tour's
list price became whatever the last-edited departure cost. This is why `testing2` in the live data
carries `base_price: 2900`. **Fixed:** the overwrite is removed; `base_price` and
`departure_price` are independent.

---

## P2 detail — resolved

**DEP-012** — `PartnerDashboard.tsx` retried `PATCH /departures/:id/status` on every primary
failure. The original claim that no such route exists was **wrong**: it *is* mounted, in `app.ts`
(not `tours.routes.ts`). The real defect was the blind cross-namespace retry. **Fixed:** the
dashboard calls one route, chosen by `is_tour`.

**DEP-013** — the 3-tier fallback retried on 403/409/400, so a genuine authorization or validation
failure triggered two more requests and could end in an unintended
`PUT /trips/:id/settings`. **Fixed:** no retries; 4xx surfaces to the caller.

**DEP-014** — new-batch price seeded from `Math.min(...departurePrices)`, the cheapest existing
departure, which is arbitrary for a new date. **Fixed:** seeds from the most recently scheduled
departure instead, so drifted pricing does not carry forward.

**DEP-015** — `getDeparture` performed no auth check and returned the full row *and* the full tour
record via spread. Defensible for public marketplace availability, but the spread was the real
exposure. **Fixed:** returns an explicit public subset — no row spread, no tour record.
`booked_seats` and `held_seats` are retained deliberately as marketplace availability data, and two
existing tests pin them.

---

## Fixed in this review cycle

| What | Where | Note |
|---|---|---|
| Duplicate departures on create | `departures.service.ts:60-99` | Dedup key included `end_date`, so changing only the return date missed the check and INSERTed a second row. Now keyed on `tour_id + start_date`, reusing the row and updating `end_date` in place. |
| Overlap on update | `departures.service.ts:182-203` | `updateDeparture` could move a departure onto a sibling's start date. Now returns `409`. |
| Day-exact date matching | `departures.service.ts`, `:104-106`, `:205-216` | Dates normalized to UTC midnight so a stray time component cannot dodge the match. |
| Client-side duplicate cards | `partner/src/lib/utils.ts` `dedupeDepartures` | Keys on `id` **and** `trip_id + start_date`, so cross-source rows with disagreeing ids collapse while distinct dates survive. |
| Unordered list | `TravelDepartures.tsx:422` | Page rendered in raw API order, grouped by tour, with `DEPARTED` rows mid-list. Now `sortDeparturesByRelevance`. |
| `NaN` price seeding | `TravelDepartures.tsx:227`, `TravelTripBuilder.tsx:206` | Unguarded `Math.min` over `price_paise` yielded `NaN`/`0`; the `Number(NaN) <= 0` guard passed and posted `price_paise: null`. |
| `price_per_seat` `NaN` | `TravelDepartures.tsx:263` | Added the `|| 0` guard already present on the dashboard. |
| Legacy placeholder id | `TravelDepartures.tsx:300` | `trip_id: "TRIP"` would have collapsed unrelated legacy trips sharing a date; now `null`. |

**Outstanding data cleanup (not code):** two duplicate rows already exist in the database and
are hidden client-side but still present. The frontend no longer shows them; the backend will
not create more, but these need deleting.

| Tour | departure_id | start  end |
|---|---|---|
| Weekend Escape | `cmuf9ypz900r8s007tvdautfj` | 09-24  09-27 |
| Weekend Escape | `cmufa00ss00ris007j8ucf5v9` | 09-24  09-24 |
| testing | `cmugqc3e3002oq9071n5q7o08` | 09-26  09-26 |
| testing | `cmugqfy5i0032q9073tw581b0` | 09-26  09-30 |

Each pair shares `tour_id` and `start_date`; keep the row matching the tour's
`duration_days`, delete the other.

---

## Also outstanding

These are **not** code defects — both need a data or product decision.

- **`schema.prisma:1538`** has `@@index([tour_id, start_date])` — non-unique. The application
  now enforces the key, but the database still permits duplicates. A
  `@@unique([tour_id, start_date])` would make it structural. **Blocked** until the four rows
  above are cleaned up, or the migration will fail.
- **`getDepartureDisplayStatus`** derives `DEPARTED` for display only and never persists it,
  so the stored status of an elapsed departure remains `OPEN`. This is intentional. DEP-006 is
  no longer affected: `updateStatus` guards on `start_date` directly rather than relying on a
  persisted "departed" status.
- **No browser/runtime verification.** E2E was skipped — no approved-operator credentials are
  available, and the database is a shared remote Supabase instance. Verification is unit tests
  only. The four duplicate rows and the `₹18,500` `testing2` price also remain unconfirmed at
  runtime.

---

## Verification status

| Check | Result |
|---|---|
| `mygrouptrip_backend` `npx tsc -p tsconfig.json --noEmit` | PASS |
| `mygrouptrip_backend` `npm run lint` | PASS — 0 errors (1871 pre-existing warnings) |
| `mygrouptrip_backend` `npm test` | PASS — 589/589 (8 added for DEP-006/009/015) |
| `partner` `npx tsc --noEmit` | PASS |
| `partner` `npx vite build` | PASS |
| `partner` `npx vitest run` | PASS — 32/32 (6 added for DEP-010/011) |
| Browser / runtime pass for DEP-001…015 | **NOT DONE** — no approved-operator credentials; DB is shared remote Supabase |

## Regression tests added

- `mygrouptrip_backend/tests/audit_departure_ownership.test.ts` — reopening a
  past / `CANCELLED` / `COMPLETED` / full departure is refused; a missing
  `start_date` no longer 500s; a canonical cuid never falls through to the trip
  namespace while `dep_`-prefixed legacy ids still resolve; `getDeparture`
  returns an explicit subset without spreading the tour record.
- `partner/tests/tourBuilder.test.ts` — `pickEditableDeparture` chooses the next
  upcoming departure (not `departures[0]`), falls back to the latest when all are
  past, returns `null` for empty input, and does not mutate the caller's array;
  `base_price` survives a differing `departure_price`.

## Evidence

- `partner/src/pages/manage/travel/TravelDepartures.tsx`
- `partner/src/pages/manage/travel/TravelTripBuilder.tsx`
- `partner/src/pages/manage/travel/tourBuilderTypes.ts`
- `partner/src/pages/manage/PartnerDashboard.tsx`
- `partner/src/lib/utils.ts`
- `mygrouptrip_backend/src/modules/tours/departures.service.ts`
- `mygrouptrip_backend/src/modules/tours/tours.routes.ts`
- `mygrouptrip_backend/src/modules/tours/tours.service.ts`
- `mygrouptrip_backend/prisma/schema.prisma`
- `mygrouptrip_backend/AGENTS.md`
