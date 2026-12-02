# MyGroupTrip bug-fix release: deploy notes

Fixed: B1, B2, B4, B5, B9–B12, B15–B24 and Partner KYC K1–K13.
Still open (larger or design-level work, to scope separately): B3, B6, B7, B8, B13, B14.

## Applying

The patches are made against the zips shared on 16 Nov. Each repo has its own patch:

    git apply backend-bugfixes.patch
    git apply web-bugfixes.patch
    git apply partners-bugfixes.patch

The `*-bugfixed.zip` files are the same code with the patches already applied. They don't include node_modules.

## Before deploying the backend

1. Run `npx prisma generate` and then `npx prisma migrate deploy`.
   - This adds one new migration: `20261117000000_partner_kyc_corrections`.
   - It adds the PAN-check columns, the review actor and note fields, the correction fields, and `corrections_submitted_at`.
   - It also renames the stored status `changes_requested` to `needs_changes`.
2. Run `npm run typecheck` and `npm test`. These couldn't run in the review environment because the Prisma engines couldn't be downloaded there.
3. Optional (K4): the PAN check uses the existing `CASHFREE_VERIFICATION_*` credentials. Secure ID PAN verification must be enabled on that Cashfree account. Without it, submissions still go through and the admin sees "PAN not auto-checked".
4. Redis: security OTPs now live in Redis (B23). If `REDIS_URL` is set but Redis is down, account-deletion and bank-deletion OTP checks return 503. They don't silently fall back.

## Behaviour changes the team should know

- **Login:** only the httpOnly cookie is used now (B2).
  - Local development must serve the API on localhost or a same-site domain.
  - Cross-site tunnels (for example ngrok) break login unless `AUTH_COOKIE_SAME_SITE=none` is set.
- **Request size:** the default request body limit is now 1 MB (B5).
  - Media route groups (trips, stories, profile, events, gallery, admin, host, agency, tours, business, auth) keep 25 MB.
  - Payments, bookings, account and similar routes get 1 MB.
- **User deletion:** deleting a user anonymises the account and keeps financial records (B15). Users who still own an active business are refused.
- **Business deletion:** businesses with bookings or payouts can't be deleted; block them instead (B17).
- **Tour departures:** a departure can't be cancelled while it has paid bookings. Refund them first (B19).
- **Tour booking refunds:** admins refund from Tour Bookings → **Refund**.
  - It is a full refund through the gateway.
  - It is refused if a partner payout for that departure has already been sent.
- **Payment reconciliation:** Tour Bookings now shows a "needs payment reconciliation" banner with a "Re-check gateway" button (B21).
- **Partner KYC:**
  - KYC is locked while it's under review and after approval.
  - Rejected partners can correct and resubmit.
  - Admins tick which fields to correct.
  - There is an Unblock action.
  - Approving requires a PAN number and a PAN card.
- **KYC documents:** documents now upload one at a time as they're chosen (`POST /api/agency/documents/upload`) and are no longer sent inside one large form.

## Client decision still needed

- **Customer cancellation policy for tour packages:** customers still can't cancel paid bookings themselves. Only admins can refund.
