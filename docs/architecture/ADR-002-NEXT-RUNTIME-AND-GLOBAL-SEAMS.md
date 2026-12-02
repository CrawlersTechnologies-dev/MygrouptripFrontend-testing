# ADR-002: Next.js runtime and globalization seams

- **Status**: Accepted
- **Date**: 2026-09-26
- **Phase**: 0 (decisions) — implemented incrementally during Phase 3
- **Applies to**: `mygrouptrip_web_next`
- **Reference**: `docs/migration/nextjs-plan.md` §5.1, §5.2

## Context

The Vite app is India-specific by assumption, not by configuration. `CURRENCY_AUDIT.md`
(deferred, 1 P0) records hardcoded `en-IN`, `₹` and `INR` across all three workspaces with
inconsistent digit grouping. The target is a global, dynamic marketplace.

If that is left alone, the migration freezes the assumptions into a new architecture and the
globalization work becomes a second, later rewrite.

## Decision 1 — Node runtime, and deployment stays an infrastructure concern

Build standard Next.js on a Node runtime. `output: "export"` is removed from consideration
permanently.

Required for ISR, on-demand revalidation, per-request rendering, middleware, and server-side
locale resolution — all of which §5.2 depends on.

Deployment (Vercel vs Docker  Node  nginx) is deliberately **not** an application
constraint, so neither vendor is encoded in the app.

Consequence: `mygrouptrip_web` (Vite + nginx) stays live and deployable until the Phase 4
parity gate passes.

## Decision 2 — Globalization seams, not a globalization migration

Phase 0 defines **where** global concerns resolve. It does not ship a locale system.

Shipping full i18n inside Phase 0 would put a React upgrade, a framework swap, a router
migration, an SEO rebuild, a deployment change *and* i18n into one debugging window — the
exact failure mode the plan is structured to avoid.

| Concern | Requirement |
|---|---|
| Locale | Route/locale strategy decided (see Open) |
| Currency | Single resolution layer keyed on country; no hardcoded `₹`/`INR` in new code |
| Number/date formatting | Replace `en-IN` literals with locale-driven formatting |
| Timezone | Explicit per trip/event, never server-local |
| Canonical + hreflang | One strategy, driven by locale |
| Country | Derived from locale/region, single source |

Implemented during Phase 3, as each public surface is converted.

## Consequences

- New code written during Phases 2–3 must not introduce a new hardcoded locale, currency
  symbol or timezone. This is a code-review gate.
- Existing `en-IN` / `₹` / `INR` literals are **not** fixed in Phase 2. They are migrated
  route-by-route in Phase 3. Scope guard, not an omission.
- `metadataBase` is set once in the root layout so Phase 3 `generateMetadata` resolves
  canonical and OG URLs against a single origin.

## Open

Carried from plan §15. These block Phase 3 per-route work, not Phase 2.

1. Launch locales, and `/en/...`-prefixed vs header-negotiated.
2. Currency keyed on country, or on operator/account setting.
3. Revalidation target for trip/agency pages (acceptable staleness in minutes).
4. Owner of SEO parity sign-off at the Phase 4 gate.
