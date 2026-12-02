# MyGroupTrip — Product & Architecture Documentation

## Brand styles

Start with [Brand style rules](BRAND_STYLE_RULES.md) for reusable buttons, semantic colors, typography, spacing, inputs, icons and consistent traveler wording. Detailed guides: [Buttons](BUTTONS.md), [Typography](TYPOGRAPHY.md), [Spacing and radius](SPACING_RADIUS.md), [Inputs](INPUTS.md), [Icons](ICONS.md).

## Local development

Run `npm run dev` to start Next.js on port 3000 with Webpack, matching the
production build bundler. Turbopack's development hot-reload client was observed
dispatching a refresh before the App Router initialized, leaving new tabs on the
server-rendered skeleton until a reload. Keep the client-only route boundary;
changing the skeleton does not address that development runtime failure.

The home loading shell reuses `MarketplaceHeroView` from the live hero. Keep
its destinations, controls and dimensions shared rather than maintaining a
second hero design. The loading instance is inert until the client page mounts.

Verify first-load behavior with `npx playwright test e2e/30-first-load.spec.ts`.
The tests open fresh tabs with normal and delayed JavaScript on desktop and
mobile, exercise the search input, and reject startup errors or automatic reloads.

## Current Version: `v1.1` (Development)

This directory maintains the canonical architecture specifications, version milestones, and historical release notes for MyGroupTrip across Web, Mobile, and Backend platforms.

---

### 📂 Documentation Structure

```text
/docs
├── version.txt                     # Semantic version pointer and concise release summary
├── README.md                       # Documentation hub & major architecture overview
├── CHANGELOG.md                    # Detailed chronological changelog across releases
├── notes/                          # Granular release notes per version
│   ├── v1.0.txt                    # v1.0 Foundation release notes
│   ├── v1.1.txt                    # v1.1 Auth improvements & global architecture mandate
│   └── v1.2.txt                    # v1.2 Planned global localization execution
├── architecture/                   # Canonical domain & system architecture specs
│   ├── ADR-001-GLOBAL-FIRST-ARCHITECTURE.md
│   └── v1.0/                       # v1.0 frozen domain models & permissions
└── current/
    └── VERSION.md                  # Active system specification status
```

---

### 🏛️ Major Architecture Decisions

#### 1. Global-First Architecture (ADR-001)
> **"India is our initial launch market, but India is a configuration profile—not the system architecture."**
- Stored amounts in minor units (integer cents/paise) with explicit ISO-4217 `currency`.
- Decoupled phone inputs (`react-phone-number-input` / E.164 standard).
- Payment provider abstraction (`PaymentGateway` adapter for Razorpay/Stripe/Cashfree).
- Country-specific tax, address, KYC, and bank models driven by a centralized registry.
- *Status*: Specification recorded in v1.1; implementation scheduled for v1.2.

#### 2. Domain & Identity Tripartite Boundary (v1.0)
- Strict role isolation: `User.role = USER | ADMIN` only.
- `Trip.leader_id` governs community trips; `Business` entity governs commercial tour operators and event organizers.
- Commercial Tours & Scheduled Departures are strictly decoupled from peer-to-peer Community Trips.

---

### 🏷️ Semantic Versioning Rules

- **PATCH (`v1.1.1`)**: Non-breaking bug fixes, minor UI adjustments, copy tweaks.
- **MINOR (`v1.2`)**: Additive features, new provider adapters, or modules without breaking existing schemas or APIs.
- **MAJOR (`v2.0`)**: Large structural shifts, breaking database schema migrations, or fundamental auth redesigns.
