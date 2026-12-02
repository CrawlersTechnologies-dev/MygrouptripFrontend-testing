# Changelog

All notable changes to the MyGroupTrip platform will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [v1.2] - Planned / Roadmap
### Planned Additions
- **Global Localization Implementation**:
  - Centralized Country & Market Configuration Registry (`src/config/countries/`).
  - Universal money formatting & calculation engine using minor units (`formatMoney`).
  - International phone selector supporting E.164 standard formatting.
  - Destination-aware date & time formatting.
  - Payment Provider Abstraction layer (`StripeGateway` integration alongside `RazorpayGateway`).

---

## [v1.1] - 2026-09-05 (Current - In Development)
### Added
- **Global-First Architecture Decision (ADR-001)**:
  - Codified permanent architectural rule: "India is our initial launch market, not a hard-coded platform assumption."
  - Prohibited hardcoded `+91`, `₹`/`INR`, fixed 10-digit phone restrictions, or Razorpay-only designs.
- **In-Place Authentication Modal (`AuthModal`)**:
  - Modal-first login and registration without disruptive full-page URL redirects.
  - State machine supporting Phone input, OTP verification, Profile completion, and Account linking.
  - Integration with Twilio Verify service with mock fallbacks for development.
- **Google Identity Services Authentication**:
  - Direct, reliable Google Sign-In with official GIS button compliant with Google branding.
  - Native ID token verification via backend `/api/auth/google`.
  - Automatic session resolution and Redux store synchronization (`setUserBoth`).

### Fixed
- **Google Sign-In Click Obstruction**:
  - Resolved issue where invisible Google iframe overlay was placed underneath a custom `<button>` with active pointer events, preventing Google Sign-In from triggering.
  - Replaced with direct, Google-compliant `<GoogleLogin>` component.
- **TypeScript Prop Error**:
  - Removed obsolete `hideDeparturesGrid` prop on `<CommunityTripsSection>` in `PublicCommunityTrips.tsx`.

---

## [v1.0] - Initial Stable Platform Foundation
### Added
- **Commercial Travel Agency Marketplace**:
  - Verified travel agency workspaces, multi-day package builder, departure schedules, seat inventory hold locking, and passenger roster management.
  - Bank payouts and settlement ledgers.
- **Community Group Travel**:
  - Peer-to-peer trips, invite links, real-time GPS convoy tracking, expense splitting, and packing checklists.
- **Live Group Chat**:
  - WebSockets-based real-time communication, optimistic image delivery, voice notes, and contextual message replies.
- **Central Admin Control Center**:
  - Comprehensive dashboard for user moderation, agency KYC verification, payment tracking, and audit logging.
- **Canonical Architecture v1.0**:
  - Strict tripartite role and identity isolation (`User.role = USER | ADMIN`).
