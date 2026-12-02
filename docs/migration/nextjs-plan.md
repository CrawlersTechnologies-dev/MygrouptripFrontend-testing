# Migration Plan: `mygrouptrip_web` Vite  Next.js

- **Status**: PROPOSED — **v2, revised after review**
- **Date**: 2026-09-26
- **Applies to**: Web (`mygrouptrip_web`)
- **Reference**: [Next.js Vite migration guide](https://nextjs.org/docs/user/guides/migrating/from-vite)
- **Method**: static source review. No migration work has been started.

---

## 0. What changed in v2

| # | Review point | Disposition |
|---|---|---|
| 1 | Don't make hosting vendor part of app architecture; use a **Node runtime** and stay portable | **Accepted** — my v1 "pick one vendor" was the wrong framing and would have foreclosed ISR, per-request rendering and server-side locale handling |
| 2 | Don't reproduce the SEO system route-for-route; adopt native App Router structure | **Accepted**, with one hard constraint — see §4.1 |
| 3 | Don't `generateStaticParams` the whole marketplace; use dynamic rendering / caching / revalidation | **Accepted** — v1 was unsafe at global scale |
| 4 | React 19 first, on Vite, independently | Already in v1 |
| 5 | Don't migrate all 117 routes | Already in v1 |
| 6 | Add a globalization foundation to Phase 0 | **Accepted in principle, scoped down** — see §5.2 |
| 7 | Add an explicit old-vs-new parity comparison phase | **Accepted** — v1 had verification scattered; now it is a gate |
| 8 | Do not retire Vite production until parity + regression pass | Already in v1 |

### Where I diverge from the review

- **§4.1 — URL preservation outranks structural cleanliness.** The proposed tree moves
  `/privacy-policy`, `/terms-and-conditions` and `/cancellation-and-refund-policy` under
  `app/policies/`. That is a public URL change and will cost rankings. The internal structure
  should be clean; the **public URLs must not move** without a redirect map. A cleaner
  codebase is not worth organic traffic.
- **§5.2 — "globalization foundation" must not become a fourth parallel migration.** The
  review correctly warns against debugging React + Next + router + SEO + deployment at once,
  then adds a full i18n workstream to Phase 0. That contradiction is real. v2 defines the
  **seams and the strategy** in Phase 0 and implements incrementally during Phase 3 — it does
  not block the migration on shipping a locale system.

---

## 1. Summary

Migrate the public web app from Vite + React Router 6 to Next.js App Router, on a **Node
runtime**, as a **global, dynamic marketplace** — not as a transliteration of today's
India-focused Vite app.

The official guide assumes a straightforward SPA. **This app is not one.** It runs a
1387-line build-time HTML post-processor that rewrites Vite's `dist/index.html`, and
`vercel.json` routes ~30 patterns to a stripped SPA shell. Following the guide literally —
`output: 'export'` with an `app/[[...slug]]` catch-all — would silently destroy the SEO
system while still producing a working, green build.

**Treat this as a quarter, not a sprint.** Phases 0–2 are mechanical. Phase 3 (SEO) is the
project. Phase 4 (parity) is the gate that must pass before anything is retired.

---

## 2. Current state (measured)

| Property | Value |
|---|---|
| Routes in `App.jsx` | **117** |
| Dynamic route patterns | **27** |
| Files in repo (excl. `node_modules`, `dist`) | 394 |
| `src/` files | 317 — 197 `.jsx`, 52 `.js`, 37 `.tsx`, 25 `.ts`, 6 `.css` |
| Hand-written source files | ~311 |
| `@/` aliased imports | **1050** across 238 files |
| `react-router-dom` importers | 82 files |
| Files touching `window`/`localStorage`/`document` | 79 files |
| `VITE_` env vars in use | **6** across 9 files |
| `import.meta.glob` | **0** |
| Module-scope `localStorage` / `window` / `document` | **0** |
| `react-helmet-async` | 2 files, 4 references |
| Existing `React.lazy` / `Suspense` | 13 / 2 |
| React / React DOM | **18.3.1** |
| Build output | `dist/`  nginx; also deployed to Vercel |

### 2.1 The SEO pipeline

`scripts/prerender-seo-routes.js` (1387 lines) runs as the second half of the `build` script
and:

- reads `dist/index.html`
- writes `dist/app.html` — a generic SPA shell with canonical, hreflang, `og:url`,
  `twitter:url`, JSON-LD and `<noscript>` all **stripped**
- prerenders ~19 SEO routes as standalone static HTML, injecting route-specific head tags and
  Schema.org JSON-LD via the `<!-- ROUTE_SEO_HEAD_INJECTION -->` and
  `<!-- ROUTE_SCHEMA_INJECTION -->` placeholders

`vercel.json` rewrites ~30 patterns (`/app`, `/admin`, `/login`, `/trips/:path+`,
`/:operatorSlug/:tripSlug`, …) to `/app.html`. `nginx.conf` separately does
`try_files $uri $uri/ /index.html` plus 6 redirects; `Dockerfile` copies `dist/` into
`nginx:1.25-alpine`.

**None of this survives a naive migration.** Next.js owns HTML generation, so the approach is
invalid on arrival and must be replaced, not ported.

### 2.2 Must not be lost from `index.html`

- **Anti-flash dark mode** — blocking inline script reading `localStorage.theme` and
  `matchMedia('(prefers-color-scheme: dark)')`, adding `.dark` before React mounts
- **Staging anti-indexing guard** — strips robots/canonical/og:url for `staging.mygrouptrip.in`
- Fonts (Google + Fontshare, with preconnects), manifest, 5 favicon sizes, Apple touch icon,
  PWA meta, `noscript`, `PerformanceServerTiming` suppressor

### 2.3 Known India-specific coupling

`CURRENCY_AUDIT.md` (deferred, 1 P0) documents hardcoded `en-IN`, `₹` and `INR` across all
three workspaces, with inconsistent digit-grouping. **Do not migrate these assumptions into
the new architecture** — see §5.2.

---

## 3. Target architecture

```
Next.js (App Router, Node runtime)
   │
   ├── Vercel
   └── Docker  Node  nginx / CDN
```

Node runtime, not `output: 'export'`. Required for ISR, on-demand revalidation, per-request
rendering, middleware and server-side locale resolution.

### 3.1 Intended route shape

```
app/
├── layout.tsx                  # metadata base, fonts, providers
├── page.tsx                    # home
│
├── about-us/
├── policies/                   # see §4.1 — public URLs must not move
│
├── destinations/
│   └── [slug]/
├── community-trips/
│   └── [slug]/
├── events/
│   └── [slug]/
├── agency/
│   └── [agencySlug]/
├── trips/
│   └── [operatorSlug]/[tripSlug]/
│
├── app/                        # authenticated traveler app — client-heavy
├── login/
└── admin/
```

> **Naming note:** `app/user/page.tsx` is valid (it yields `/app`) but collides visually with
> the App Router root. Consider a route group — e.g. `(app)/user/` — to keep it legible.

Public marketplace routes are server components with `generateMetadata`. Authenticated
surfaces (dashboard, trip management, chat, expenses, convoy, SOS, settings, admin) stay
client-heavy; there is no SEO value in server-rendering an expense dashboard.

---

## 4. Rendering strategy per surface

| Surface | Strategy |
|---|---|
| Policies, about, terms | **Static** — bounded, `generateStaticParams` unnecessary |
| Home, destination index | **Static + revalidate** |
| Destination / community-trip / event detail | **ISR with `revalidate`** |
| Trip detail, agency storefront | **ISR with on-demand revalidation** (`revalidatePath`) on trip/agency write |
| Authenticated app, admin | **Client components**, no SEO requirement |
| `sitemap.xml`, `robots.txt` | Generated App Router routes |

### 4.1 URL preservation is a hard constraint

`@@unique` on internal structure, **but the following public URLs must not change** without a
redirect map, because each carries accumulated ranking:

`/privacy-policy` · `/terms-and-conditions` · `/cancellation-and-refund-policy` ·
`/destinations/*` · `/community-trips/*` · `/trips/:operatorSlug/:tripSlug` ·
`/:operatorSlug/:tripSlug` · `/travel-agencies/:slug` · `/tour-operators/:slug` ·
`/events/*` · `/help`

Consolidating these under `app/policies/` is a **ranking regression** traded for tidier code.
Restructure internals; keep URLs.

### 4.2 Fetch waterfalls

`generateMetadata` and the page component must **share one cached fetch** (React `cache()` or
a request memoised data layer). Fetching the trip separately in each is the single most common
Next.js performance mistake and would reproduce the SPA waterfall problem this migration is
meant to fix.

---

## 5. Phase 0 — Architecture decisions

### 5.1 Node runtime and portability

Build standard Next.js on a Node runtime. Deployment stays an infrastructure choice
(Vercel or DockerNodenginx), not an application constraint. Remove `output: 'export'` from
consideration permanently.

### 5.2 Globalization foundation — seams, not a migration

Agree the strategy now; implement during Phase 3. Establish **where** global concerns resolve,
so India-specific assumptions are not baked in:

| Concern | Requirement |
|---|---|
| Locale | Route/locale strategy decided (`/en/...` prefixed vs header-negotiated) |
| Currency | Single resolution layer keyed on country; no hardcoded `₹`/`INR` in new code |
| Number/date formatting | Replace `en-IN` literals with locale-driven formatting |
| Timezone | Explicit per trip/event, never server-local |
| Canonical + hreflang | One strategy, driven by locale |
| Country | Derived from locale/region, single source |

**Scope guard:** this is a set of interfaces and a decision record, not a shipped i18n system.
Shipping full localisation inside Phase 0 would put React upgrade, framework swap, router
migration, SEO rebuild, deployment change *and* i18n into one debugging window — the exact
failure mode this plan is structured to avoid.

### 5.3 Also decide

- Confirm Node runtime is acceptable in the production environment
- Confirm target locales and launch sequencing
- Confirm who signs off SEO parity (§7)

---

## 6. Phase 1 — React 19 on Vite

Upgrade React 18.3.1  19 **while still on Vite**, then run the full Playwright suite.

Rationale: isolating the upgrade means a later failure has one cause, not five. Expect to touch
`react-redux`, `react-router-dom`, `framer-motion`, `@mui/material`, `react-leaflet` and
`@react-oauth/google`.

**Exit criteria:** `npm run build` clean; Playwright suite fully green on Vite. Do not proceed
on a red suite.

---

## 7. Phase 2 — Introduce Next.js, preserve the SPA

- `npm install next@latest`; `next.config.mjs` (**no** `output: 'export'`)
- `tsconfig.json`: drop the `tsconfig.node.json` reference; add
  `paths: { "@/*": ["./src/*"] }` (1050 imports depend on it), `allowJs: true`,
  `jsx: "react-jsx"`, `esModuleInterop: true`, `forceConsistentCasingInFileNames: true`,
  `incremental: true`, `plugins: [{ "name": "next" }]`; include `./next-env.d.ts`
- `src/app/layout.tsx` from `index.html`, preserving §2.2; convert head tags to `metadata`
- `src/app/[[...slug]]/page.tsx` + `client.tsx` via
  `dynamic(() => import('../../App'), { ssr: false })`, wrapping the existing
  `QueryClientProvider` / `ReduxProvider` / `HelmetProvider` / `GoogleOAuthProvider` /
  `ErrorBoundary` tree from `src/main.jsx`
- Rename the 6 `VITE_*` vars to `NEXT_PUBLIC_*`
- **Delete the `manualChunks` block** — Next auto-splits; the whole `rollupOptions` section is
  obsolete
- Scripts  `next dev` / `next build` / `next start`; add `.next`, `next-env.d.ts` to `.gitignore`

**No UX redesign in this phase.** Providers, auth and API compatibility only.

**Exit criteria:** `npm run build` succeeds; Playwright suite passes unchanged.

**Watch:** `registerSW()` in `src/lib/sw.js` caches aggressively and will fight the Next
client router. Expect to scope or defer it.

---

## 8. Phase 3 — Move public SEO surfaces to App Router

Public and SEO surfaces only, in value order:

```
Home  Destinations  Destination detail  Community trips  Trip detail
      Agency storefront  Events  Event detail  About  Policies
```

Per route: server component + `generateMetadata` + JSON-LD emitted from the component tree.
Add generated `sitemap.xml` and `robots.txt`. Move the staging noindex guard to middleware.
Apply the §5.2 global seams as these routes are touched.

**Exit criteria:** each converted route renders correct canonical, hreflang, OG, Twitter and
JSON-LD in Google's Rich Results Test.

---

## 9. Phase 4 — Parity verification (gate)

Nothing is retired before this passes. Compare **old vs new** explicitly:

- [ ] URLs — every legacy URL resolves, same status, same destination
- [ ] `<title>` and meta description — per route
- [ ] canonical and hreflang
- [ ] JSON-LD — schema type and required properties
- [ ] Open Graph / Twitter cards
- [ ] redirect map — no redirect chains, no loops, no 404s
- [ ] **Googlebot-visible HTML** — fetch as Googlebot and diff rendered head/body
- [ ] `sitemap.xml` and `robots.txt`
- [ ] Playwright functional regression, full suite
- [ ] Lighthouse / Core Web Vitals — no regression vs current production

Treat SEO parity as a **release blocker**. It is invisible to unit tests, which is precisely
why it is a separate, explicit gate.

---

## 10. Phase 5 — Further routes, only where Next adds value

Convert additional routes opportunistically. There is no benefit to converting all 117, and
authenticated surfaces should stay client-heavy.

---

## 11. Phase 6 — Removal

Only after Phase 4 passes:

- `react-router-dom` where unused
- `react-helmet-async`
- `scripts/prerender-seo-routes.js`
- the `app.html` dual-shell hack and its ~30 `vercel.json` rewrites
- obsolete Vite config, `index.html`, `main.jsx`, `manualChunks`
- `vercel.json` redirects — move to `next.config` `redirects()` with parity tests

---

## 12. Phase 7 — Production cutover

- nginx  proxy to `next start`, or standardise on Vercel
- reconcile `nginx.conf` and `vercel.json` redirect sets so nothing is applied twice
- **Keep the existing Vite production deployment live** until Phase 4 is green and observed in
  production

---

## 13. Risks

| Risk | Severity | Mitigation |
|---|---|---|
| Silent SEO regression (canonical/hreflang/JSON-LD dropped) | **High** | Phase 4 gate; Vite stays live. Invisible to unit tests |
| Public URL drift during restructuring | **High** | §4.1 URL lock-list + redirect parity tests |
| Build-time explosion if marketplace pages are statically generated | **High** | §4 rendering strategy — ISR/revalidate, not blanket `generateStaticParams` |
| `generateMetadata` + page double-fetch waterfalls | Medium | §4.2 shared cached fetch |
| React 19 breaks Redux / MUI / framer-motion / react-leaflet | Medium | Phase 1 isolates it on Vite |
| Service worker serves stale chunks across builds | Medium | Scope or defer SW registration |
| Locale/currency assumptions baked into new code | Medium | §5.2 seams; code review gate |
| Two deploy targets diverge | Medium | Node runtime keeps this an infra choice |
| 1050 `@/` imports break without `paths` | Low | Caught by tsc in seconds |
| 197 `.jsx` files and `allowJs` friction | Low | No conversion required |

---

## 14. Effort estimate

| Phase | Estimate |
|---|---|
| 0 — Decisions + global seams | 2–3 days |
| 1 — React 19 on Vite | 2–4 days |
| 2 — Next.js parity | 3–5 days |
| 3 — Public SEO surfaces | **3–5 weeks** |
| 4 — Parity verification | 3–5 days |
| 5–7 — Further routes, removal, cutover | 1–2 weeks |

Phase 3 dominates. Budget accordingly. Calendar-quarter, not sprint.

---

## 15. Open questions

1. Is a Node runtime acceptable in the production environment, or is static hosting forced?
2. Which locales at launch, and is the URL strategy `/en/...`-prefixed or header-negotiated?
3. Currency resolution keyed on country, or on operator/account setting?
4. Which of the 117 routes genuinely need App Router conversion versus staying client-rendered?
5. Who owns SEO parity sign-off in Phase 4, given the current pipeline is unverified at runtime?
6. What is the revalidation target for trip/agency pages — acceptable staleness in minutes?
