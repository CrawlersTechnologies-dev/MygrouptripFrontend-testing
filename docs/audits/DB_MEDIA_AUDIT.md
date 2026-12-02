# DB & Media Audit — MyGroupTrip Backend

Audit date: 2026-09-22 | Scope: media persistence (images / audio / video), table
name conventions, and follow-up fixes.

---

## 1. Media upload flow per module — does it go to Cloudflare R2?

Rule: images/audio/video are object storage (Cloudflare R2) only. Inline base64
data URLs may be persisted **only** when object storage is not configured
(dev/test). When storage IS configured, an upload failure must fail the request
(502 / error), never silently store bytes in Postgres.

| Module | Media type | Storage target | Status |
|---|---|---|---|
| Trip cover / images (`tripMedia.ts`  `Trip.cover_url`, `Trip.images[]`) | image | R2 (`trip-covers/`) | ✅ FIXED (fail-closed on R2 failure) |
| Agency media library (`agency-media.service.ts`  `AgencyMedia.url`) | image | R2 (`agency-media/`) | ✅ FIXED (fail-closed on R2 failure) |
| Event cover / banner (`events.service.ts`  `cover_thumbnail`, `banner_url`) | image | R2 (`events/`) | ✅ FIXED (new sanitize+upload pipeline) |
| Trip gallery (`gallery.service.ts`  `GalleryImage`) | image | R2 (`gallery/`) | ✅ OK (R2-only, no data-URL fallback) |
| Trip chat images (`chat.service.ts`) | image | R2 (`chat/`) | ✅ OK (fail-closed) |
| Trip chat voice notes (`chat.service.ts`) | audio | R2 (`chat/`) | ✅ OK (fail-closed) |
| Trip voice clips (`voiceService.ts`  `VoiceClip.storage_key`) | audio | R2 (`voice/`) | ✅ OK (no DB audio) |
| Stories / trip posts (`mediaService.ts`  `TripPostMedia`) | image+video | R2 (`stories/`) | ✅ OK (fail-closed, video container-sniffed) |
| Profile avatar (`profile.service.ts`  `User.picture`) | image | R2 (`avatars/`) | ✅ OK (fail-closed when configured; data URL only when unconfigured) |
| Host KYC docs (`agency-profile.service.ts`  `HostKyc.*_url`) | image/pdf | R2 (`kyc/`) | ✅ OK (data URL only when unconfigured) |

### Data-URL-in-DB issues found (before fixes)

1. **`tripMedia.ts processCoverImagesUpload`** — on R2 upload failure with
   storage configured it persisted `data:image/...;base64,...` into
   `Trip.cover_url` / `Trip.images[]`. **FIXED**  throws 502.
2. **`agency-media.service.ts uploadAgencyMedia`** — same pattern, stored the
   sanitized data URL into `AgencyMedia.url` on R2 failure. **FIXED**  throws 502.
3. **`events.service.ts createNewEvent` / `updateEvent`** — `cover_thumbnail` /
   `banner_url` were persisted verbatim (including clint-supplied data URLs)
   with no media pipeline. **FIXED**  decoded, sanitized (`sanitizeImageUpload`),
   uploaded to R2 under `events/{hostId}/`.

Verified **not** affected (already R2 or fail-closed): chat image/audio, trip
voice clips, stories media, trip gallery, profile avatar, KYC docs, agency
media in non-configured mode.

### Pending / follow-up on media

See section 3  "Remaining (data cleanup, not code)" — these are one-time data
migration items, not code paths.

---

## 2. Table / model name conventions (single source of truth)

Backend: Prisma model names are `PascalCase` singular, mapped to
`snake_case` plural physical tables via `@@map`. Wire payloads use the model
column casing (snake_case fields).

| Category | Column(s) | Used by |
|---|---|---|
| Person/identity | `name` | `users`, `trip_members`, `waitlist`, `meeting_points` |
| Snapshot (denormalized) | `user_name`, `created_by_name`, `uploaded_by_name`, `attendee_name`, `participant_name`, `admin_name` | chat, polls, checklist, gallery, tickets, audit |
| Display + legal split | `display_name` + `legal_business_name` | `host_profiles` (brand vs KYC entity) |
| Account identity | `account_holder_name` | `host_bank_accounts` |
| Content entities | `title` (+ `venue_name`, `event_name`) | `community_events`, `tours`, announce- ments |
| Trip domain | `name` (+ `trip_name`, `start_location`, `destination`) | `trips`, `trip_stops`, trips posts |

Verified all frontend write paths match backend columns (see audit notes:
`AuthModal`  `users.name`, `IndividualCreateTrip`  `trips.name`,
`EventBuilder`  `events.title/venue_name`, `BankAccounts` 
`account_holder_name`, chat  `user_name`, booking  `participant_name`).

Todo: enforce column casing centrally (Zod schema) so a typo like
`participantName` can never reach Prisma. `src/validators/schemas.ts` is the
single validation entry — add allowed-key checks on the JSON body for
`/agency/draft`, `/events`, `/trips` mutations.

---

## 3. Other fixes needed

Ordered by priority. Status as of 2026-09-22 second pass.

1. **PAN format validation is inconsistent** — ✅ **FIXED**. `PAN_REGEX` +
   `PAN_VALIDATION_MESSAGE` hoisted to `src/utils/kycValidation.ts` and enforced
   in `submitAgencyApplication` (was length-only) and reused by
   `KycService.verifyPan`. All PAN/GST normalization now goes through
   `normalizePan` (trim + uppercase).
2. **`HostDocument` is never populated** — ✅ **FIXED**.
   `submitAgencyApplication` now creates/refreshes one `host_documents` row per
   submitted doc (`pan_card`/`gst_certificate`/`business_proof`) with
   `status: 'pending'`, giving the admin review a real audit trail that
   approve/reject then flips.
3. **KYC status columns are never set** — ✅ **FIXED**. Submit increments
   `verification_attempts`; admin approve sets `pan_status='verified'` +
   `verified_at` (and `failed` on reject) via `hostKyc.updateMany`.
4. **Presigned-URL TTL divergence** — ✅ **FIXED**. All KYC document reads
   (owner profile, agency detail, admin list) now sign for `900`s instead of
   `86400*7`.
5. **`attendee_name` only set for first ticket** — ✅ **FIXED**. Booking accepts
   optional `attendee_names` / `attendee_emails` arrays
   (`EventBookingIn`, `payments.controller.ts`); each attendee ticket now gets
   its own resolved name/email with first-ticket fallback. Web
   `EventBookingModal` now collects per-ticket attendee name + email when
   `ticket_count > 1`.
6. **KYC media allowlist** — ✅ **FIXED**. `uploadMediaIfDataUrl` now rejects
   non-allowlisted MIME types before upload (images: jpeg/png/webp; KYC docs
   additionally pdf). SVG/HTML/executable payloads are rejected with 400.
7. **Delete cleanup for outsourced objects** — ✅ **FIXED (verified)**.
   Trip delete now also purges `chat` image/audio keys and `voice` clip keys
   (previously only trip-covers + gallery). Event delete now purges
   cover/banner/gallery R2 objects. Chat delete, voice clip delete, gallery
   delete, and stories media delete already cleaned up their keys.

### Remaining (data cleanup, not code)

- **P1 — Migrate legacy inline rows**: a one-time script to backfill any
  existing `Trip.cover_url`/`Trip.images[]`, `CommunityEvent.cover_thumbnail`/
  `banner_url`/`gallery_urls`, `User.picture`, `HostKyc`/`draft_data` values that
  are still `data:` URLs  upload to R2 and rewrite the column. Web renders
  `data:video` event covers today (`EventDetail.jsx:327`) — legacy data only.
- **P2 — `gallery_urls`** is a `Json` column on `CommunityEvent` that nothing in
  `events.service.ts` writes yet (delete cleanup handles it if present). If it
  will be used, run it through the same `uploadEventImage` pipeline.

- P2 — **`gallery_urls` orphan** — already cleaned on event delete.

---

## 4. Verification after changes (second pass)

- `npx tsc -p tsconfig.json --noEmit` — PASS
- `npm run lint` — 0 errors (modified files linted)
- `npm test` — 576/576 pass (1 test updated: stricter PAN contract in
  `tests/agency.test.ts`)
- `npx vite build` (mygrouptrip_web) — PASS (attendee-details UI in
  EventBookingModal)