# Architecture Decision Record (ADR-001)

## Title: Global-First Architecture (Configuration-Driven Localization)

- **Status**: ACCEPTED (Architectural Mandate / Implementation Deferred)
- **Date**: 2026-09-05
- **Applies to**: Web (`mygrouptrip_web`), Mobile (`mygrouptripapp`), Backend (`mygrouptrip_backend`), Database Schema

---

### 1. Context & Problem Statement

MyGroupTrip initially targeted the Indian travel market. As a result, early iterations developed several hardcoded assumptions across frontend components, validation routines, payment flows, and data representations:
- Hardcoded `+91` calling codes and 10-digit phone number validations.
- Hardcoded currency symbol (`₹`) and string templates (`₹${price}`).
- Implicit `INR` storage assumptions without explicitly paired ISO-4217 currency identifiers.
- Fixed `IST` (Indian Standard Time) timezone assumptions for trips and schedules.
- Indian-only taxation naming and assumptions (`GST`).
- India-only banking structures (`IFSC` codes, major Indian banks lists) and KYC identifiers (Aadhaar, PAN).
- Tight coupling to Razorpay/Cashfree as the sole payment gateway abstraction.

If these assumptions remain embedded in code, expanding to additional markets (e.g., Southeast Asia, UAE, Europe, Americas) would necessitate invasive and risky rewrites across all systems.

---

### 2. Decision: Global-First Architecture

**Core Principle:**
> **India is our initial launch market, but India must be a configuration profile—not the system architecture.**

#### Non-Negotiable Architectural Rules:
1. **No hard-coded `+91`**: Phone inputs and validation must support international country selectors and standard E.164 formatting (`+<country_code><number>`).
2. **No hard-coded `₹` or `INR`**: All monetary displays must be dynamically localized via standard `Intl.NumberFormat` or a centralized money formatter (`formatMoney`).
3. **Currency & Minor Units Storage**: Monetary amounts must be stored as minor units (integer cents/paise) alongside an explicit 3-letter ISO-4217 `currency` code (e.g. `amount = 50000, currency = 'INR'` for ₹500.00; `amount = 5000, currency = 'USD'` for $50.00).
4. **No hard-coded IST**: All timestamps must be handled in UTC with ISO-8601 formatting. User-facing trip itineraries and times must be localized according to the trip destination's timezone.
5. **No hard-coded GST/tax rules**: Taxes must be handled by a regional tax calculation configuration layer (`GST`, `VAT`, `Sales Tax`).
6. **No India-only address, bank, or KYC fields**:
   - Address schemas must adapt to country rules (PIN code vs. ZIP code vs. Postal code; States vs. Provinces vs. Emirates).
   - Bank payout details must be decoupled by country (`IFSC` in India, `IBAN`/`BIC` in Europe/UK, `Routing Number` in the US).
   - KYC identity verification must support regional providers and schemas.
7. **No fixed 10-digit phone validation**: Phone length and pattern validation must derive from standard telephone metadata or library schemas (e.g., `libphonenumber-js`).
8. **Payment Gateway Provider Abstraction**: Commercial and ticket checkout flows must interact through a unified `PaymentGateway` adapter interface (supporting Razorpay in India, Stripe/Adyen/others internationally).
9. **Configuration Over Conditionals**: Do not scatter `if (country === 'IN')` checks across the codebase. Implement a centralized Country/Market Configuration Registry:
   ```text
   Country Registry
    ├── countryCode (ISO 3166-1 alpha-2)
    ├── phoneCode & phoneLength
    ├── primaryCurrency & supportedCurrencies
    ├── timezone
    ├── defaultLocale
    ├── paymentGateways
    ├── taxRules
    ├── addressSchema
    ├── bankDetailsSchema
    └── kycProviders
   ```

---

### 3. Implementation Status: Deferred

- **Current Status**: **ACCEPTED ARCHITECTURAL MANDATE (Deferred Implementation)**
- This document serves as the binding architectural requirement for all future feature work and refactoring phases.
- Existing Indian market operations and active production flows remain unaffected during this stabilization phase. Phased migration will occur systematically without disrupting active users.

---

### 4. Phased Implementation Strategy (For Future Releases)

| Phase | Scope | Description |
| :--- | :--- | :--- |
| **Phase 1** | Configuration & Money Utilities | Implement `src/config/countries/` registry and centralized `formatMoney()` helper. Default profile: `IN`. |
| **Phase 2** | Database Normalization | Ensure `trips`, `events`, `bookings`, and `expenses` tables explicitly store `currency` (ISO-4217) and minor unit integers. |
| **Phase 3** | Gateway Abstraction | Implement backend `PaymentProvider` interface decoupling Razorpay from core checkout business logic. |
| **Phase 4** | Regional Inputs & Formats | Switch phone inputs to E.164 country selectors, dynamic bank payout forms, and timezone-aware schedule rendering. |
