# MYGROUPTRIP ROLE & PERMISSION SPECIFICATION (v1.0)

---

## 1. Global Platform Roles

```prisma
enum PlatformRole {
  USER
  ADMIN
}
```

- **`USER`**: All registered individuals. A user can simultaneously be a Traveler, a Trip Leader for 5 community trips, an `OWNER` of Tour Operator A, and a `STAFF` member of Tour Operator B.
- **`ADMIN`**: Platform administrators with access to the global administrative console (`/admin/*`), review queues, dispute resolution, and system audit logs.

---

## 2. Community Trip Contextual Roles

A Community Trip does not assign a global account role. It is evaluated strictly in the context of the trip:

```prisma
enum TripMemberRole {
  LEADER
  MEMBER
}

enum CommunityTripVisibility {
  PRIVATE    // Invitation / code / direct link only
  PUBLIC     // Discoverable in community search & join requests
}
```

### Community Permissions:
| Action | Trip Leader | Trip Member | Normal User |
| :--- | :---: | :---: | :---: |
| **Edit Trip Route & Schedule** | ✅ | ❌ | ❌ |
| **Manage Member Invites / Approvals** | ✅ | ❌ | ❌ |
| **Add Shared Expenses** | ✅ | ✅ | ❌ |
| **Post in Trip Chat / Convoy / Live SOS** | ✅ | ✅ | ❌ |
| **View Trip Details** | ✅ | ✅ | ✅ (If Public) |

---

## 3. Commercial Business Team Roles

```prisma
enum BusinessMemberRole {
  OWNER
  ADMIN
  MANAGER
  STAFF
  FINANCE
}

enum BusinessMemberStatus {
  ACTIVE
  INVITED
  SUSPENDED
}
```

### Business Team Permission Matrix:

| Operational Capability | `OWNER` | `ADMIN` | `MANAGER` | `STAFF` | `FINANCE` |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Edit Legal Name, Logo & Branding** | ✅ | ✅ | ❌ | ❌ | ❌ |
| **Manage Bank Accounts & KYC** | ✅ | ❌ | ❌ | ❌ | ✅ |
| **Invite / Remove Team Members** | ✅ | ❌ | ❌ | ❌ | ❌ |
| **Create & Edit Tour Catalog** | ✅ | ✅ | ❌ | ❌ | ❌ |
| **Schedule Departures & Set Pricing** | ✅ | ✅ | ✅ | ❌ | ❌ |
| **Manage Bookings & Passenger Manifest** | ✅ | ✅ | ✅ | ✅ (Read) | ❌ |
| **Respond to Customer Inquiries / Chat** | ✅ | ✅ | ✅ | ✅ | ❌ |
| **View Revenue, Settlements & Payouts** | ✅ | ✅ | ❌ | ❌ | ✅ |
| **Request Payout Disbursements** | ✅ | ❌ | ❌ | ❌ | ✅ |

---

## 4. Business Verification Lifecycle

```prisma
enum BusinessStatus {
  DRAFT
  SUBMITTED
  UNDER_REVIEW
  NEEDS_CHANGES
  APPROVED
  SUSPENDED
  BLOCKED
  REJECTED
}
```

### Capability by Lifecycle State:

| Business Status | Access Onboarding? | Access Operator Workspace? | Publish Tours/Departures? | Receive Bookings & Payments? | Payouts |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **`DRAFT`** | ✅ | ❌ | ❌ | ❌ | ❌ |
| **`SUBMITTED`** | ✅ (Read-only) | ❌ | ❌ | ❌ | ❌ |
| **`UNDER_REVIEW`** | ✅ (Read-only) | ❌ | ❌ | ❌ | ❌ |
| **`NEEDS_CHANGES`** | ✅ (Editable) | ❌ | ❌ | ❌ | ❌ |
| **`APPROVED`** | Redirect | ✅ **Full Workspace** | ✅ **Yes** | ✅ **Yes** | ✅ **Active** |
| **`SUSPENDED`** | ❌ | ⚠️ Read-only Banner | ❌ Delisted | ❌ Blocked | ⚠️ On Hold |
| **`BLOCKED`** | ❌ | ⚠️ Read-only Blocked | ❌ Delisted | ❌ Blocked | ❌ Frozen |
| **`REJECTED`** | ✅ (View reason) | ❌ | ❌ | ❌ | ❌ |
