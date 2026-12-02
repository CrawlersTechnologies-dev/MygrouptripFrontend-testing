# MyGroupTrip — Master Architecture Specification (v1.0-CANONICAL)

---

## The 21 Core Architectural Commandments

1. **`User.role = USER | ADMIN` only.**
2. **NEVER use `HOST` as a global role.**
3. **`Trip.leader_id` defines community leadership.**
4. **`Business` is the commercial entity (`TOUR_OPERATOR` | `EVENT_ORGANIZER`).**
5. **`BusinessMember` defines business membership.**
6. **`BusinessMember.role` defines business permissions (`OWNER`, `ADMIN`, `MANAGER`, `STAFF`, `FINANCE`).**
7. **`Business.status` defines business approval (`DRAFT`, `SUBMITTED`, `UNDER_REVIEW`, `APPROVED`, etc.).**
8. **`Tour` = commercial product/catalog.**
9. **`Departure` = scheduled commercial inventory.**
10. **`Booking` = commercial transaction.**
11. **`BookingItem` connects commercial purchases to departures (`departure_id`) or event ticket types (`event_ticket_type_id`) with strict database integrity.**
12. **`Event` is a separate commercial domain.**
13. **`GuideProfile` is a capability/profile, NOT a global role.**
14. **Visibility (`PRIVATE` / `PUBLIC`) belongs to the Community Trip domain; commercial Tour/Event visibility has its own publication/status model (`DRAFT` / `PUBLISHED` / `ARCHIVED`).**
15. **Backend is the final authorization authority.**
16. **Frontend permissions are UX only.**
17. **Every business query must be scoped by verified `business_id`.**
18. **Don't merge Community Trip and Commercial Tour.**
19. **Keep React 19 + Vite for the current application.**
20. **Plan dedicated SSR/SSG/prerendering for public marketplace SEO.**
21. **Active Business Context must be explicit and verified server-side on every request.**
22. **Global-first architecture: India is the initial market configuration, NOT a hardcoded platform assumption (see [ADR-001](../ADR-001-GLOBAL-FIRST-ARCHITECTURE.md)).**

---

## 1. Product Vision & Domain Architecture

MyGroupTrip is the **Operating System for Group Travel**, unifying two primary domains:

```
                                  MYGROUPTRIP
                                       │
                      ┌────────────────┴────────────────┐
                      ▼                                 ▼
             COMMUNITY GROUP TRAVEL            COMMERCIAL MARKETPLACE
                      │                                 │
              • Private/Public Trips            • Tour Operators (Tours & Departures)
              • Non-commercial Leaders          • Event Organizers (Festivals & Passes)
              • Expense Splitting & Convoys     • Independent & Assigned Guides
              • Real-time SOS & Live Tracking   • Automated Payouts & Passenger Rosters
```

---

## 2. Global Identity & Role Principles

### The Canonical Domain Axiom:
$$\text{User (Identity)} \ne \text{Trip Leader (Context)} \ne \text{Business (Entity)} \ne \text{Business Member (Team)} \ne \text{Platform Role (Tier)}$$

```prisma
enum PlatformRole {
  USER
  ADMIN
}
```

1. **`User.role`** represents **ONLY global platform authority** (`USER` or `ADMIN`).
2. **`HOST`** is permanently removed as a global platform role.
3. A user leading a community road trip is contextually evaluated as **`Trip Leader`** on that trip (`Trip.leader_id`), without changing their global account.
4. A user owning or working for a tour company holds a scoped **`BusinessMember`** relationship (`role: 'OWNER'`, `'STAFF'`, etc.) linked to that specific `Business`.

---

## 3. Commercial Business Architecture

```
                          Business Entity (Wander Trails LLP)
                                         │
       ┌───────────────┬─────────────────┼─────────────────┬───────────────┐
       ▼               ▼                 ▼                 ▼               ▼
     OWNER           ADMIN            MANAGER            STAFF          FINANCE
```

- **Business Categories**: `TOUR_OPERATOR`, `EVENT_ORGANIZER`.
- **Legal Structures**: `PROPRIETORSHIP`, `PARTNERSHIP`, `LLP`, `PVT_LTD`.
- **Lifecycle Status**: `DRAFT` $\rightarrow$ `SUBMITTED` $\rightarrow$ `UNDER_REVIEW` $\rightarrow$ `APPROVED` (or `NEEDS_CHANGES`, `SUSPENDED`, `BLOCKED`, `REJECTED`).
- **Commercial Operations**: Publishing tours, scheduling departures, accepting bookings, and receiving payouts require **`Business.status === 'APPROVED'`**.

---

## 4. Tour & Event Marketplace Architecture

### A. Tours & Departures (Concurrency-Safe Inventory)
- **`Tour`**: The static package template (Itinerary, inclusions, difficulty, media).
- **`Departure`**: The concrete scheduled run (Start/end dates, total seats, price in **`price_paise`**).
- **`SeatHold`**: Concurrency lock (10-minute TTL) with atomic `SELECT ... FOR UPDATE` checkout protection.

### B. Events & Ticketing
- **`Event`**: Commercial gathering, festival, or workshop.
- **`EventTicketType`**: Tiered passes (VIP, General, Early Bird) with capacity caps.
- **`AttendeeTicket`**: Secure cryptographic `qr_code_hash` for mobile/web check-in scanning.

---

## 5. Technology Stack & Boundaries

| Layer | Technology | Architectural Role |
| :--- | :--- | :--- |
| **Web Frontend** | **React 19 + Vite** | High-performance SPA for authenticated workspaces. |
| **Frontend Language** | **JavaScript / Gradual TypeScript** | Domain-driven type safety. |
| **State Management** | **Redux Toolkit** | In-memory session state (Zero sensitive localStorage caching). |
| **Backend Server** | **Fastify + Node.js (TypeScript)** | Modular, low-overhead REST APIs & WebSocket gateway. |
| **Database & ORM** | **PostgreSQL (Supabase) + Prisma** | Strict referential integrity, enums, BigInt paise money fields. |
| **Payment Gateway** | **Razorpay** | Orders, webhook signatures, Route/X merchant settlements. |
| **Public SEO** | **Prerender / Dedicated Rendering** | Targeted indexation for public `/tours/:slug` and `/events/:slug`. |

---

## 6. Identity & Identifier Standard

All primary database entity identifiers MUST use opaque, non-sequential UUIDs. Sequential numeric IDs, predictable IDs, email addresses, phone numbers, timestamps, or user-generated values MUST NOT be used as primary identifiers.

Database IDs are internal system identifiers and may be exposed through APIs only when necessary. Customer-facing references MUST use separate, unique, human-friendly public reference codes such as `MGT-8K4P2X7Q`.

### Entity-Specific Identifier Rules:
* `User.user_id`  UUID
* `Business.business_id`  UUID
* `Trip.trip_id`  UUID
* `Tour.tour_id`  UUID
* `Departure.departure_id`  UUID
* `Booking.booking_id`  UUID
* `BookingItem.booking_item_id`  UUID
* `Event.event_id`  UUID
* `SeatHold.hold_id`  UUID
* `PaymentTransaction.transaction_id`  UUID
* `Payout.payout_id`  UUID

### Critical Identifier Policies:
1. **Public Booking Reference**: Commercial bookings MUST additionally have a unique public `booking_reference` formatted as `MGT-XXXXXXXX`.
2. **Third-Party Payment IDs**: Third-party payment identifiers such as Razorpay Order IDs (`razorpay_order_id`) and Payment IDs (`razorpay_payment_id`) MUST be stored separately and MUST NOT replace MyGroupTrip's internal entity identifiers.
3. **SEO Resource Slugs**: SEO-friendly resources use independent `slug` fields; slugs are not primary identifiers.
4. **Migration & Policy Scope**: All new models MUST follow this identifier policy. Legacy identifiers may remain temporarily during migration but MUST NOT be introduced into new domains.

---

## 7. Authoritative Reference Documents

- [`DOMAIN_TERMINOLOGY.md`](./DOMAIN_TERMINOLOGY.md) — Canonical naming dictionary and domain rule.
- [`ROLE_PERMISSIONS.md`](./ROLE_PERMISSIONS.md) — Platform, community, and business authorization matrix.
- [`DATA_MODEL.md`](./DATA_MODEL.md) — Canonical Prisma schema specification.
- [`MIGRATION.md`](./MIGRATION.md) — Phased rollout and table transition plan.

