# 📱 MyGroupTrip Mobile App - Product Requirements Document (PRD) & Feature Parity Backlog

> **Document Version**: 2.0  
> **Source of Truth**: MyGroupTrip Web Application (`mygrouptrip_web`)  
> **Target Platform**: MyGroupTrip React Native / Expo Mobile App (`mygrouptripapp`)  
> **Backend Reference**: Fastify + Prisma + Cloudflare R2 + PostgreSQL (`mygrouptrip_backend`)

---

## 1. Executive Summary & Objective

The **MyGroupTrip Mobile Application** is designed to provide travelers and convoy organizers with a native mobile experience for real-time group trip coordination, live GPS vehicle tracking, shared expense splitting, group chat, trip memories feed, packing checklists, group polls, and emergency safety tools.

This document serves as the **master product requirements specification and feature-parity backlog**, aligning the Mobile app with the production Web app while strictly preserving the existing backend APIs, authentication architecture, and database schemas.

---

## 2. Architecture & Design Principles

1. **Single Source of Truth**: The Web application (`mygrouptrip_web`) defines the product features, user permissions, and UX expectations.
2. **Zero Backend Duplication**: Mobile consumes existing Fastify REST endpoints and WebSocket protocols without requiring mobile-only endpoints.
3. **Optimistic UI & Cache Resilience**: Critical user actions (chat messaging, checklist completion, profile bio updates) use optimistic state updates backed by Redux and `AsyncStorage`.
4. **Native Mobile First**: Geolocation background services, push notifications, camera/gallery permissions, and QR scanning leverage native React Native modules.
5. **Unified Navigation Standard**: Navigation tabs, labels, icons, and hierarchy are strictly standardized between Website desktop, Web mobile PWA, and React Native Mobile.

---

## 3. Unified Navigation Architecture (Web & Mobile Standardization)

To maintain consistent user mental models across platforms, both Web and Mobile adhere to the exact same navigation structure:

### 3.1 Global Root Navigation (5 Main Tabs)

| Tab Index | Tab Name | Web Route | Mobile Screen / Navigator | Icon (Lucide / Material) | Behavior |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **1** | **Trips** | `/user/trips` | `TripsNavigator` (`TripsListScreen`) | `ListChecks` / `bag-suitcase` | My Trips list, Explore public trips, Search & Filter |
| **2** | **Stories** | `/user/stories` | `StoriesNavigator` (`StoriesFeedScreen`) | `Sparkles` / `play-box` | Community social feed, Reels/Shorts, Like & Comment |
| **3** | **Create** | `/user/trips/new` | `CreateTab` (Center Action Modal) | `Plus` / `add` (Center Button) | Quick action: Create Trip or Create Story post |
| **4** | **Gallery** | `/user/gallery` | `GalleryNavigator` (`GalleryScreen`) | `Images` / `image-multiple` | Global media gallery & trip photo albums |
| **5** | **Profile** | `/user/profile` | `ProfileNavigator` (`ProfileScreen`) | `User` / `account` | User profile, 5-box stats, bio, settings |

### 3.2 In-Trip Feature Navigation (Standardized Tab Hierarchy)

When navigating inside an active trip (`/user/trips/:tripId` on Web or `TripDetailScreen` on Mobile), the tab sequence is unified:

```
1. Overview ──> 2. Members ──> 3. Chat ──> 4. Expenses ──> 5. Gallery ──> 6. Convoy 
  ──> 7. Checklist ──> 8. Polls ──> 9. Analytics ──> 10. Timeline ──> 11. SOS ──> 12. Settings
```

- **Feature Visibility Enforcement**: If a trip has features listed in `Trip.disabled_features`, those tabs are dynamically omitted from both Web drawer/panel and Mobile tab bar.

---

## 4. Module-by-Module Feature Audit & Specification

```
┌────────────────────────────────────────────────────────────────────────────┐
│                       MYGROUPTRIP MODULE MATRIX                            │
├────────────────────────────┬──────────────────┬────────────────────────────┤
│ Module                     │ Status           │ Priority                   │
├────────────────────────────┼──────────────────┼────────────────────────────┤
│ 1. Auth & Onboarding       │ 🟡 Partial       │ P0                         │
│ 2. Profile & Account       │ 🟡 Partial       │ P0                         │
│ 3. Trips Dashboard         │ 🟡 Partial       │ P0                         │
│ 4. Trip Settings & Access  │ 🟡 Partial       │ P0                         │
│ 5. Members & Roles         │ 🟡 Partial       │ P1                         │
│ 6. Live Group Chat         │ 🟡 Partial       │ P1                         │
│ 7. Expenses & Splitting    │ 🟡 Partial       │ P0                         │
│ 8. Convoy & Live GPS       │ 🟢 Parity        │ Core Maintained            │
│ 9. Stories & Social Feed   │ 🟢 Parity        │ Core Maintained            │
│ 10. Gallery & Media        │ 🟢 Parity        │ Core Maintained            │
│ 11. Checklist & Packing    │ 🟢 Parity        │ Core Maintained            │
│ 12. Group Polls            │ 🟡 Partial       │ P1                         │
│ 13. Trip Analytics         │ 🔴 Missing       │ P1                         │
│ 14. Emergency SOS          │ 🟡 Partial       │ P0                         │
│ 15. Timeline & Milestones  │ 🟡 Partial       │ P1                         │
│ 16. Events & Ticket Passes │ 🔴 Missing       │ P2                         │
└────────────────────────────┴──────────────────┴────────────────────────────┘
```

---

### Module 1: Authentication & Account Lifecycle

#### 1.1 Existing Features
- Email & password login and registration with validation.
- OTP verification (`VerifyOtpScreen.js`).
- Google Sign-In with `@react-native-google-signin/google-signin`.
- Forgot password & reset password with OTP.

#### 1.2 Missing & Required Parity Features
- **30-Day Deactivation Recovery Dialog**:
  - **Endpoint**: `POST /api/auth/cancel-deletion`
  - **Trigger**: When `loginUser` returns `{ account_deactivation: true, recovery_until, recovery_token }`.
  - **UX**: Show a recovery modal detailing remaining days until permanent deletion and a one-tap "Recover My Account" button.
- **Attribution & Device Telemetry**:
  - **Endpoints**: `POST /api/auth/login`, `POST /api/auth/register`, `POST /api/auth/google`
  - **Payload**: Attach `{ platform: Platform.OS, device_type: 'mobile', os_version: Platform.Version, app_version: '1.0.0' }`.

---

### Module 2: User Profile & Verification

#### 2.1 Existing Features
- Profile header with avatar, name, and joined date.
- 5-box stats summary: Trips, Completed, Hosted, Joined, Total Distance (Km).
- Edit Profile screen (`EditProfileScreen.js`): Name, Bio, Location, Phone, Photo, Travel styles.

#### 2.2 Missing & Required Parity Features
- **Blue Verification Badge**:
  - **Condition**: Show blue checkmark icon next to user name only when `user.is_verified === true` (Admin/Company approved).
- **Verified Host Badge**:
  - **Condition**: Show "Verified Host" badge when `user.is_verified_host === true` or `user.role === 'host'`.
- **Bio Immediate Refresh & Caching**:
  - Update `PUT /api/profile` and `GET /api/auth/me` cache handling so saved bio is immediately visible and not overwritten by stale cache upon restart.

---

### Module 3: Trips Dashboard & Explore Feed

#### 3.1 Existing Features
- My Trips tab & Explore public trips tab.
- Search trips by keyword and location.
- Multi-step Create Trip wizard (`CreateTripScreen.js`) with Cloudflare R2 multi-photo upload.
- Join trip via invite code (`JoinTripScreen.js`) or QR Scanner.

#### 3.2 Missing & Required Parity Features
- **Distance-Based Nearest Sort**:
  - Calculate distance from current GPS position to trip starting point (`dest_lat`, `dest_lng`) and sort public trips by proximity.
- **Trip Card Multi-Cover Carousel**:
  - Add horizontal image swipe with indicator dots on `TripFeedCard.js`.
- **Unified "Hosted by" Row**:
  - Render organizer avatar, name, and verified shield badge across all trip cards.

---

### Module 4: Trip Settings & Access Control

#### 4.1 Existing Features
- Trip name, description, travel date/time, vehicle type, and cover image editing.
- Access control: Public vs Private visibility, Auto-accept vs Request-to-join.
- Join request approvals and rejections (`JoinRequestsModal.js`).

#### 4.2 Missing & Required Parity Features
- **Per-Trip Feature Visibility Toggles**:
  - **Field**: `Trip.disabled_features: string[]`
  - **UX**: Checkbox list in `TripSettingsModal.js` to enable/disable specific modules (`chat`, `expenses`, `checklist`, `polls`, `convoy`, `memories`, `analytics`, `sos`, `timeline`).
  - **Effect**: Dynamically filter visible tabs in `TripDetailScreen.js`.

---

### Module 5: Live Group Chat

#### 5.1 Existing Features
- Real-time WebSocket messaging (`/api/ws/trips/:tripId/chat`).
- Image upload to Cloudflare R2 with camera/gallery picker.
- Voice clip recording and playback (`VoiceTab.js`).

#### 5.2 Missing & Required Parity Features
- **Reply Scroll & Highlight**:
  - Tap on quoted reply to auto-scroll to original message with pulse highlight animation.
- **5-Minute Message Edit/Delete**:
  - **Endpoints**: `PUT /api/chat/messages/:id`, `DELETE /api/chat/messages/:id`
  - **Constraint**: Allowed only within 5 minutes of message creation.

---

### Module 6: Expenses & Splitwise-Style Wallet

#### 6.1 Existing Features
- Trip total spending summary.
- Net balances matrix ("You owe" / "You are owed").
- Add Expense with equal split among members.

#### 6.2 Missing & Required Parity Features
- **Exact Amounts & Percentage Splits**:
  - **Endpoint**: `POST /api/trips/:tripId/expenses`
  - **Split Types**: `exact` (custom INR amounts per person) and `percentage` (percentage breakdown with 100% total check).
- **Receipt Photo Attachment**:
  - Attach and preview receipt images in expense details.
- **Settle Up Modal**:
  - **Endpoint**: `POST /api/trips/:tripId/expenses/settle`
  - Record settlement transactions to clear balances between two members.

---

### Module 7: Trip Analytics (New Mobile Screen)

#### 7.1 Missing & Required Parity Features
- **Component**: `mygrouptripapp/src/components/trip/AnalyticsTab.js`
- **Endpoint**: `GET /api/trips/:tripId/analytics`
- **Features**:
  - Category breakdown donut chart (Food, Fuel, Stay, Toll, Activities).
  - Member spending comparison bar chart.
  - Daily spending curve over trip duration.
  - Member arrival progress telemetry.

---

### Module 8: Emergency SOS & Safety

#### 8.1 Existing Features
- `SOSTab.js` component exists in codebase.

#### 8.2 Missing & Required Parity Features
- **Enable SOS Tab**: Un-comment `sos` in `ALL_TABS` in `TripDetailScreen.js`.
- **1-Touch Emergency Speed Dial**:
  - Police: `tel:112`
  - Ambulance: `tel:108`
  - Fire: `tel:101`
  - National Highway Roadside: `tel:1033`
- **Active SOS Alert Banner**: Mount top-level emergency banner in `TripDetailScreen.js` when any member triggers an SOS.

---

### Module 9: Community Events & Ticketing (New Mobile Suite)

#### 9.1 Missing & Required Parity Features
- **Events Explore Feed**: `EventsFeedScreen.js` to discover upcoming community trips and paid events (`GET /api/events`).
- **Event Details & Ticket Tiers**: `EventDetailScreen.js` displaying Free/Paid ticket options, event schedule, and venue (`GET /api/events/:id`).
- **My Tickets with QR Code Passes**: `MyTicketsScreen.js` rendering offline-cached QR code passes (`GET /api/events/tickets/my`).
- **Payment & Receipt History**: `PaymentHistoryScreen.js` for transaction logs (`GET /api/payments/history`).

---

## 4. Implementation Backlog & Priority Roadmap

### 🔴 Phase 1: P0 - Critical Trip & Core Parity
1. **Bio & Verification Sync**: Align `ProfileScreen.js` with `user.is_verified` and backend bio persistence.
2. **Account Deactivation Recovery Dialog**: Add recovery modal in `LoginScreen.js`.
3. **Trip Settings Feature Toggles**: Add `disabled_features` checkboxes in `TripSettingsModal.js`.
4. **Enable SOS Emergency Module**: Un-comment and verify `SOSTab.js` with speed dial buttons.
5. **Exact & Percentage Expense Splitting**: Add custom split modes in `ExpensesTab.js`.

### 🟡 Phase 2: P1 - Key Engagement & Feature Parity
1. **Trip Analytics Tab**: Implement `AnalyticsTab.js` with SVG charts.
2. **Settle Up Flow in Expenses**: Add settlement modal in `ExpensesTab.js`.
3. **Chat Reply Scroll & Highlight**: Add smooth scroll to quoted message in `TripChatTab.js`.
4. **5-Minute Message Edit/Delete**: Add edit modal and delete option for chat messages.
5. **Role Management in Members Tab**: Add Leadership Transfer and Admin promotion modals.

### 🟢 Phase 3: P2 - Community Events & Ticketing Suite
1. **Events Explore & Details Screen**: Add Events feed and booking details.
2. **My Tickets Screen**: Add QR code ticket pass viewer.
3. **Payment History Screen**: Add billing receipts and payment breakdown.
