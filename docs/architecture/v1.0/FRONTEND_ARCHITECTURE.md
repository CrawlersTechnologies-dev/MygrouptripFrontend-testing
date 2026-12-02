# MYGROUPTRIP FRONTEND ARCHITECTURE & TYPESCRIPT SPECIFICATION (v1.0)

---

## 1. Hybrid JSX + TSX Language Standard

To balance rapid development with robust type safety, MyGroupTrip adopts a **gradual, non-destructive TypeScript migration strategy**:

| Area | Language | Extension | Policy |
| :--- | :--- | :--- | :--- |
| **Existing React UI** | JavaScript | `.jsx` | ✅ Retain without unnecessary rewrites |
| **New / Modified React UI** | TypeScript | `.tsx` | ✅ Standard for new commercial features |
| **Shared Domain Types** | TypeScript | `.ts` | ✅ **Canonical source of truth in `src/types/`** |
| **API Services & Contracts** | TypeScript | `.ts` | ✅ Standard for new endpoints |
| **Custom Hooks** | TypeScript | `.ts` / `.tsx` | ✅ Standard for state/data hooks |
| **Context Providers** | TypeScript | `.tsx` | ✅ Standard for workspace/auth contexts |
| **Redux Slices** | TypeScript | `.ts` | ✅ Migrate iteratively |
| **Marketplace & Checkout UI** | TypeScript | `.tsx` | ✅ **Mandatory for Tour, Departure, Booking** |

---

## 2. Directory Structure & Layering

```text
mygrouptrip_web/src/
├── types/                   <-- Canonical Domain Types
│   ├── user.ts              <-- PlatformRole ("USER" | "ADMIN"), User
│   ├── business.ts          <-- Business, BusinessMember, KYC, Bank
│   ├── trip.ts              <-- Community Trip (PRIVATE | PUBLIC)
│   ├── tour.ts              <-- Commercial Tour Template
│   ├── departure.ts         <-- Scheduled Runs & SeatHolds
│   ├── booking.ts           <-- Booking, BookingItem, Payouts (Paise)
│   ├── event.ts             <-- Commercial Event & Ticket Batches
│   ├── guide.ts             <-- GuideProfile & Assignments
│   └── index.ts             <-- Barrel Export
│
├── contexts/                <-- Scoped Application Contexts
│   ├── AuthContext.jsx      <-- Authentication & Session Lifecycle
│   └── WorkspaceContext.jsx <-- Active Workspace & Operator Scoping
│
├── components/              <-- Modular Components
│   ├── community/           <-- Peer travel UI (JSX)
│   ├── marketplace/         <-- Tours, departures, seat selectors (TSX)
│   ├── business/            <-- Operator onboarding & team management (TSX)
│   ├── events/              <-- Event booking & ticket pass components (TSX)
│   └── guides/              <-- Guide profile & availability calendars (TSX)
│
├── pages/                   <-- Routed Application Screens
│   ├── community/           <-- Traveler & community group trips
│   ├── tours/               <-- Public marketplace catalog & tour detail
│   ├── events/              <-- Public event directory & ticket checkout
│   ├── operator/            <-- Commercial Business Workspace
│   └── admin/               <-- Platform Administration Console
│
└── store/                   <-- In-Memory Redux State (Zero sensitive localStorage cache)
    ├── index.js             <-- Root Reducer with app/resetStore reset lifecycle
    ├── authSlice.js
    ├── agencySlice.js
    └── tripsSlice.js
```

---

## 3. Gradual Migration Order

```text
1. Shared Domain Types (src/types/*)           [ COMPLETED ]
        ↓
2. API Services & Client Contracts             [ PHASE 2 ]
        ↓
3. Auth & Business Authorization Contexts      [ PHASE 2 ]
        ↓
4. Tour & Departure Marketplace UI (TSX)       [ PHASE 3 ]
        ↓
5. Unified Booking Checkout Flow (TSX)         [ PHASE 3 ]
        ↓
6. Event & Ticketing Marketplace (TSX)         [ PHASE 3 ]
        ↓
7. Tour Guide UI & Rostering (TSX)             [ PHASE 4 ]
        ↓
8. Existing JSX Refactored Only When Touched   [ ONGOING ]
```

---

## 4. State Management & Data Isolation Invariant

1. **Redux Store Starts Clean**: Redux session state is in-memory only.
2. **Deterministic Purge on Logout**: Every `logout()` dispatch executes `app/resetStore`, flushing user, agency, active trips, and chat caches immediately.
3. **No Cross-User Leakage**: Business state is loaded freshly upon authorized navigation and cleared upon account transition.
