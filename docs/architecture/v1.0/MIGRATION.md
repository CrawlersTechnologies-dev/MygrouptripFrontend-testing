# MYGROUPTRIP MIGRATION STRATEGY (Legacy $\rightarrow$ Canonical Architecture v1.0)

---

## 1. Migration Overview

The objective is to migrate from the overloaded legacy schema (`HostProfile`, `user.role = 'host'`, `TRAVEL_AGENCY`) to the canonical architecture (`Business`, `BusinessMember`, `TOUR_OPERATOR`, `Tour`, `Departure`) **incrementally without downtime or service disruption**.

```
[ PHASE 1: LOGICAL FIXES ]          [ PHASE 2: SCHEMA EXTENSION ]       [ PHASE 3: DOMAIN REFACTOR ]        [ PHASE 4: PURGE & FREEZE ]
• Fix backend /auth/me              • Add BusinessMember table          • Separate Tour vs Departure        • Drop legacy HostProfile
• Remove user.role === 'host'       • Populate initial OWNER rows       • Migrate commercial Trips          • Drop unused legacy columns
• Strict status enforcement         • Add GuideProfile schema           • Migrate bookings to BookingItem   • Finalize Architecture v1.0
```

---

## 2. Phase-by-Phase Execution Plan

### Phase 1: Authority Decoupling & Server-Side Security (Immediate / Current State)
1. **Backend `/auth/me`**:
   - `is_approved_agency` and `account_type` are computed strictly from `HostProfile.status === 'approved'`.
   - Never derive approval or commercial workspace permission from `User.role === 'host'`.
2. **Backend API Route Guards**:
   - Protect commercial endpoints (`/api/agency/trips`, `/api/agency/dashboard`, `/api/agency/settlements/*`) with strict `status === 'approved'` checks.
3. **Frontend Landing & Protection**:
   - `AgencyProtectedRoute` redirects unapproved / draft applicants to `/user/trips` (Traveler Workspace).

---

### Phase 2: Database Schema Expansion (Additive & Non-Breaking)
1. **Prisma Migrations**:
   - Create `business_members` table linking `host_id` (Business) to `user_id` (User) with `role: 'OWNER'`, `status: 'ACTIVE'`.
   - Execute data backfill script:
     ```sql
     INSERT INTO business_members (id, host_id, user_id, role, status, created_at, updated_at)
     SELECT concat('bm_', substr(md5(random()::text), 1, 16)), host_id, user_id, 'OWNER', 'ACTIVE', now(), now()
     FROM host_profiles
     ON CONFLICT (host_id, user_id) DO NOTHING;
     ```
   - Introduce `GuideProfile`, `GuideAvailability`, and `GuideAssignment` models.
2. **Backend Team Services**:
   - Add `/api/business/team` endpoints (Invite member, list members, remove member).

---

### Phase 3: Tour & Event Domain Separation
1. **Model Deployment**:
   - Deploy `Tour`, `Departure`, `SeatHold`, `EventTicketType`, `BookingItem`.
2. **Data Migration**:
   - Migrate commercial trips (`creator_type = 'PROFESSIONAL'`) into `Tour` and `Departure` records.
   - Retain community trips (`creator_type = 'INDIVIDUAL'`) inside `Trip` with `visibility: 'PRIVATE' | 'PUBLIC'`.
3. **Atomic Concurrency**:
   - Implement `SeatHold` with `SELECT FOR UPDATE` in checkout transactions.

---

### Phase 4: Final Table Renaming & Deprecation
1. Rename `host_profiles` table to `businesses` using Prisma `@map("businesses")`.
2. Rename `host_kyc` to `business_kyc` and `host_bank_accounts` to `business_bank_accounts`.
3. Update frontend navigation paths to `/operator/manage/*`.
4. Remove legacy compatibility shims and freeze **MyGroupTrip Architecture v1.0**.
