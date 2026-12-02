# Audit & Findings Index

Single tracking index for every audit, review, and verification report in this repo.
Each document owns its own detail; this file records **where it lives, what state it is
in, and what is still open**.

Last reviewed: 2026-09-25 (added `DEPARTURES_REVIEW.md`; DEP-001…015 all fixed)

---

## Status legend

| Status | Meaning |
|---|---|
| ✅ CLOSED | Every finding in the document is resolved and verified. Nothing outstanding. |
| 🟡 OPEN ITEMS | Document is a historical record, but it still lists unresolved work. See "Open" column. |
| 🔵 DEFERRED | Findings are real but consciously postponed. Not a bug against current requirements. |
| ⚪ POINT-IN-TIME | Snapshot report, not a live ledger. Re-run to refresh; do not read as current state. |

---

## Master tracker

| # | Document | Scope | Status | Open items | Last verified |
|---|---|---|---|---|---|
| 1 | [`SECURITY_REGRESSION.md`](./SECURITY_REGRESSION.md) | Backend + frontend security, S01–S12 | ✅ CLOSED | 0 | 12/12 findings `FIXED + VERIFIED` |
| 2 | [`FRONTEND_ISSUES.md`](./FRONTEND_ISSUES.md) | `mygrouptrip_web` (25) + `partner` (25) | ✅ CLOSED | 0 | 50/50 rows `FIXED` |
| 3 | [`DB_MEDIA_AUDIT.md`](./DB_MEDIA_AUDIT.md) | Media persistence / R2 storage | 🟡 OPEN ITEMS | 2 (data cleanup) | tsc + lint + 576/576 tests PASS |
| 4 | [`Partner_CRM_Audit.md`](./Partner_CRM_Audit.md) | Partner operator workflows | 🟡 OPEN ITEMS | 2 | — |
| 5 | [`CURRENCY_AUDIT.md`](./CURRENCY_AUDIT.md) | Hardcoded currency across all 3 workspaces | 🔵 DEFERRED | 1 P0 | Review only, no code changed |
| 6 | [`DEPARTURES_REVIEW.md`](./DEPARTURES_REVIEW.md) | Departures lifecycle, `partner` + backend | 🟢 FIXED | 0 | tsc + lint + 589/589 backend, 32/32 partner; no browser pass |
| 7 | [`runtime-verification.md`](./runtime-verification.md) | Live browser/runtime release readiness | ⚪ POINT-IN-TIME | 0 at time of run | 2026-09-16, all 10 domains PASS |

---

## Open items, consolidated

Everything currently unresolved across all seven documents.

### 1. Departures batch — DEP-001 … DEP-015 — ✅ RESOLVED

`docs/audits/DEPARTURES_REVIEW.md`

All 15 findings are fixed and covered by unit tests (backend 589/589, partner
32/32). This included the five P0s: **DEP-003** (a full departure showing
`SOLD_OUT` could be toggled back to `OPEN` — oversell risk), **DEP-004** (create
fell back to the legacy write on *any* error, including the `409` duplicate
guard), **DEP-001** (editing reset status to `OPEN`), **DEP-002** (Edit/Delete
offered on legacy rows), and **DEP-005** (no status whitelist).

Still outstanding, and deliberately **not** code fixes:

- **4 orphan duplicate rows** in the database, hidden client-side but still
  present. `@@unique([tour_id, start_date])` stays blocked until they are deleted.
- **No browser/runtime verification.** E2E was skipped — there are no
  approved-operator credentials, and the database is a shared remote Supabase
  instance. Unit tests only.

### 2. `ExpensesTab` settlement panel ignores selected currency — P0, real bug today

`mygrouptrip_web/src/components/trip/ExpensesTab.jsx`

The add-expense form offers 7 currencies (`:211-217` — INR, USD, EUR, GBP, AED, THB, SGD)
and the list renders the stored currency correctly (`:404`), but the settlement/balance/history
section hardcodes `₹` at `:288, :290, :296, :311, :314, :337, :348, :369`. A trip with a EUR
expense shows `You are owed ₹45.00` directly beneath a list reading `EUR 45.00`.

Self-contradicting screen, not a country-readiness gap — worth fixing even while India-only.
1 file, ~9 lines.

### 3. `PCRM-TRIP-002` — tour creation silently forces a departure

`docs/Partner_CRM_Audit.md` — Create Tour flow silently adds an `OPEN` departure 14 days out,
16 seats, at the entered base price. User cannot choose dates or capacity.

### 4. `PCRM-DASH-001` — departure status toggle route mismatch — ✅ RESOLVED

`docs/Partner_CRM_Audit.md` / `docs/audits/DEPARTURES_REVIEW.md` DEP-012, DEP-013

Correction after source review: the **primary** endpoint the UI calls,
`PATCH /tours/departures/:departureId/status`, **does exist** (`tours.routes.ts:411`).

A second correction: the *secondary* endpoint, `PATCH /departures/:id/status`, is
**also mounted** — in `app.ts`, not `tours.routes.ts`. The original claim that it was
unmounted was wrong. The real defect was the blind 3-tier retry across namespaces
(DEP-012/013), which **is now fixed**: the dashboard calls one route, chosen by `is_tour`,
and surfaces 4xx instead of retrying.

### 5. Duplicate departure rows already in the database — data cleanup, not code

`docs/audits/DEPARTURES_REVIEW.md` §"Fixed in this review cycle"

Four rows form two duplicate pairs sharing `tour_id` + `start_date` (Weekend Escape 09-24,
testing 09-26). The frontend collapses them so they are no longer visible, and the backend
no longer creates new ones, but the rows remain. This also **blocks** adding
`@@unique([tour_id, start_date])` to `schema.prisma` until they are removed.

### 6. Legacy `data:` URL migration to R2 — P1, data cleanup not code

`docs/audits/DB_MEDIA_AUDIT.md` §"Remaining (data cleanup, not code)" — one-time script to
backfill existing `Trip.cover_url` / `Trip.images[]`, `CommunityEvent.cover_thumbnail` /
`banner_url` / `gallery_urls`, `User.picture`, `HostKyc` values that are still `data:` URLs 
upload to R2 and rewrite the column. Legacy rows only; new writes are already fail-closed.

### 7. `CommunityEvent.gallery_urls` is a `Json` column nothing writes — P2

`docs/audits/DB_MEDIA_AUDIT.md` — delete cleanup handles it if present, but no service writes
it. If it will be used, it must go through the same `uploadEventImage` pipeline.

---

## Deferred (documented, consciously postponed)

### Currency localisation — 6 remaining steps

`docs/audits/CURRENCY_AUDIT.md` — ~135 hardcoded `₹` sites across 47 files, plus 16
`currency: 'INR'` literals in the backend. Decision recorded: **India-only for now, revisit
when multi-country ships.** The document contains a 7-step cost-ordered plan; only step 1
(the P0 above) is worth pulling forward. Steps 2-7 are all behaviour-neutral while the
default currency stays `INR`.

Highest migration cost is **not** the UI — it is `mygrouptrip_backend/src`, where 15 `₹`
appear in strings that get persisted to audit logs or sent as transactional email/SMS, and
cannot be corrected retroactively once written.

---

## Notes on file placement

- **This folder (`docs/audits/`)** holds cross-workspace audits. The repo root has no `.md` files.
- **Backend-local reports stay put.** `mygrouptrip_backend/` keeps its own
  `SECURITY_REGRESSION.md`, `runtime-verification.md`, and `docs/audit-private-r2-storage.md`,
  `docs/security-review-2026-09-22.md`, `docs/staging-production-separation-audit.md`. These
  are **not** duplicates of the copies here — they were diffed and the content differs, so
  the backend versions were left untouched rather than merged.
- `mygrouptrip_backend/docs/staging-production-separation-audit.md:88` cites
  `runtime-verification.md:336`; that reference points at the **backend's own** copy, so
  moving the root file did not break it.

---

## Maintaining this index

1. When a finding is fixed, update its row in the source document **and** the "Open items"
   section above. Do not delete the finding — the closed documents are the record of what
   was wrong and what test proves it stays fixed.
2. A document is ✅ CLOSED only when it has zero unresolved rows. `SECURITY_REGRESSION.md`
   and `FRONTEND_ISSUES.md` are the two currently closed ledgers.
3. Re-run `runtime-verification.md` before any release; it is a snapshot and goes stale.
4. `mygrouptrip_backend/SECURITY_REGRESSION.md` carries its own stricter rule: a finding may
   not be marked `FIXED + VERIFIED` without a passing negative regression test in the suite.
