# mygrouptrip_web_next

Next.js (App Router) migration of the public web app. **Phase 2 complete.**

Source of truth for the migration: [`docs/migration/nextjs-plan.md`](docs/migration/nextjs-plan.md).
Architecture decisions: [`docs/architecture/ADR-002-NEXT-RUNTIME-AND-GLOBAL-SEAMS.md`](docs/architecture/ADR-002-NEXT-RUNTIME-AND-GLOBAL-SEAMS.md).

The Vite app in `../mygrouptrip_web` **remains the live production deployment** until the
Phase 4 parity gate passes. Nothing here is deployed yet.

## Status

| Phase | Scope | State |
|---|---|---|
| 0 | Decisions + global seams | Done (ADR-002) |
| 1 | React 19 on Vite | **Skipped as a separate step** — see Deviations |
| 2 | Next.js parity, SPA preserved | **Done** |
| 3 | Public SEO surfaces  server components | **In progress** — Home `/` done, 116 SPA routes to go |
| 4 | Parity verification gate | **Partially done** — `npm run verify:seo` gates Home; full sweep pending |

### Phase 3 exit criteria (Home — done)

- `npm run build` — green, `/` is `○ (Static)`, middleware registered
- `npx playwright test` — **74/74 passing** against `next start`
- `npm run verify:seo` — **18/18** head checks on `/`, plus 3/3 staging header checks
- `NEXT_PUBLIC_DEPLOY_ENV=staging npm run build` — emits `noindex, nofollow, nocache`

`verify:seo` asserts against the raw HTTP response rather than the hydrated DOM, because
"the tags are in the initial HTML" is the one property a Playwright test cannot prove and the
entire point of Phase 3.

### Phase 2 exit criteria

- `npm run build` — green (Turbopack, 2 routes)
- `npx playwright test` — **74/74 passing** (37 tests × chromium + mobile-chrome), unchanged
  from the Vite suite. Verified against both `next start` (production build) and `next dev`.

> **Cold-start caveat.** `next dev` compiles each route on first request. Against a freshly
> wiped `.next`, the first hit on each route can exceed the suite's 5s expect timeout and
> fail spuriously (observed once: 61/74, all failures in `mobile-chrome`, all passing on a
> warm server). Warm the server before running the suite, or run against `next start`.
> Left as-is rather than loosening timeouts — that would mask real regressions.

## Commands

```bash
npm run dev            # next dev, port 3000
npm run build          # next build
npm run start          # next start, port 3000
npm run lint           # tsc --noEmit
npm run test:e2e       # playwright (starts/reuses :3000)
npm run verify:seo     # SEO parity gate — needs a running server
```

## Architecture

```
src/app/
├── layout.tsx              # metadata, fonts, anti-flash dark mode
├── providers.tsx           # global client providers (Redux, Query, Helmet, GoogleOAuth)
├── page.tsx                # "/" Home — server component, generateMetadata + JSON-LD
├── home-gate.tsx           # client boundary; dynamic(..., { ssr: false })
├── home-content.tsx        # AppProviders > PublicGate > MyGroupTrip
├── public-gate.tsx         # auth redirect for server routes
└── [...slug]/
    ├── page.tsx            # server component; owns every URL the SPA owns
    ├── spa-shell.tsx       # "use client" — dynamic(() => import("@/App"), { ssr: false })
    └── initial-loader.tsx  # pre-hydration shell from the old index.html #root

middleware.ts               # staging X-Robots-Tag (plan §8, replaced the inline script)
src/components/providers/AppProviders.jsx  # router + app providers, shared by SPA and Home
src/screens/                # was src/pages/ — see Deviations
src/App.jsx                 # React Router app (116 routes; "/" moved to app/page.tsx)
```

`src/app` is App Router territory. `src/screens` is not `src/pages` because Next reserves
`pages/` for the Pages Router.

The whole existing app is mounted behind an optional catch-all, so all 117 React Router
routes behave exactly as they do on Vite. Routes become real server components one at a
time in Phase 3, in value order: Home  Destinations  Destination detail  Community trips
 Trip detail  Agency storefront  Events  About  Policies.

Node runtime. No `output: "export"` — required for ISR, on-demand revalidation, middleware
and server-side locale resolution. Deployment target (Vercel vs DockerNodenginx) is
deliberately not an application constraint.

## Deviations from the plan, and why

**1. `src/pages/`  `src/screens/`.** The plan does not mention this, but it is a hard
blocker. `src/pages` is Next's reserved **Pages Router** directory. Because the Vite app
kept its route components there, Next silently treated all 55 files as Pages Router routes
and the build died with `Failed to collect page data for /TripDetail` (Leaflet evaluated
server-side). Renaming the directory and its 48 import references was the fix. Next
reserves `app/`, `pages/` and `api/`; the other `src/` directories are unaffected.

**2. Tailwind 3, not 4.** `create-next-app` scaffolds Tailwind v4 (CSS-based config), which
would have discarded `tailwind.config.cjs` and broken the 60-30-10 design tokens asserted by
`e2e/04-brand-color-system.spec.ts`. Scaffolded with `--no-tailwind`; v3.4.17 carried over
verbatim.

**3. `strictNullChecks` pinned to `false`.** Next's build auto-injects
`strictNullChecks: true`, which contradicts the Vite project's `strict: false` and surfaced
~25 pre-existing type errors in untouched code. Pinned to match reality. Tightening types is
separate work and must not be conflated with the framework swap.

**4. Two pre-existing type errors fixed.** `MarketplaceTrip` was missing `visibility`,
`user_request_status`, `leader_id`, `creator_id`, `is_member` and `is_joined`, which
`trips.service.ts` emits and `MarketplaceTripCard.tsx` reads. Vite never type-checked, so the
gap was invisible; `next build` fails on it. Fields added to the interface — not suppressed.

**5. `md:bg-[url('none')]`  `md:bg-none`** in `MarketplaceHero.jsx`. Turbopack resolves
`url()` in CSS as an asset and failed with `Module not found: Can't resolve 'none'`.
`bg-none` emits `background-image: none` — same result, idiomatic.

**6. `appleWebApp` metadata not used.** It always emits
`apple-mobile-web-app-status-bar-style="default"`, which took precedence over the
`black-translucent` in `<head>` and silently regressed PWA appearance. All Apple/PWA tags
are declared explicitly instead.

**7. Service worker registration deferred.** `registerSW()` is no longer called. Under Next
it would pin hashed build assets across deploys and serve stale chunks against the new
router. The Vite `public/service-worker.js` is still in place, unreferenced, for Phase 6.

**8. React 19 was not validated on Vite first.** The plan's Phase 1 exists to isolate the
React upgrade so a later failure has one cause, not five. The React 19 upgrade existed only
as uncommitted local edits in `../mygrouptrip_web` and was reverted during this work, so
React 19 + the framework swap landed together. Empirically fine (74/74 green), but the
isolation the plan bought was not had.

## Not yet migrated

Everything in plan §8/§10/§11 remains open. Specifically:

- **115 SEO routes are still client-rendered.** Home `/` was the first surface converted; the
  remaining routes the Vite build-time prerenderer used to emit as static HTML with canonical,
  hreflang, OG, Twitter and JSON-LD now get their head tags from `react-helmet-async` after
  hydration. This is a real, temporary SEO regression on those routes — invisible to the e2e
  suite, which is exactly why `verify:seo` is a separate gate. No live impact: the Vite app is
  still what serves production.
- `scripts/prerender-seo-routes.js` and `verify-seo-output.js` were **not** copied. Both
  operate on Vite's `dist/` and are meaningless under Next. Plan §11 removes them at Phase 6.
  `scripts/verify-route-seo.mjs` replaces the second one by asserting on the served response.
- `vercel.json` (~30 rewrites to the `app.html` dual shell), `nginx.conf`, `Dockerfile` and
  `docker-compose.yml` were not copied — Phase 7 (production cutover).
- The `<!-- ROUTE_SEO_HEAD_INJECTION -->` / `<!-- ROUTE_SCHEMA_INJECTION -->` placeholders
  are gone. Next owns HTML generation now; the injection mechanism is invalid on arrival.
- `public/sitemap*.xml` and `public/robots.txt` are still static files. Plan §8 generates
  them as App Router routes.
- `react-router-dom` (82 importers) and `react-helmet-async` (2 files) are still in use.

## Known intentional deviations

Two output differences from the legacy prerender are *expected* and asserted as equivalent by
`verify:seo`. Both are deliberate; do not "fix" them without re-reading this section.

**Root canonical has no trailing slash.** The legacy prerender hard-coded `BASE_URL + "/"` and
emitted `https://www.mygrouptrip.in/`. Next normalises `alternates.canonical` against
`trailingSlash: false`, so it emits `https://www.mygrouptrip.in`. Google treats the two as the
same URL, and the emitted form is the one the server actually answers `200` on — the
trailing-slash form 308-redirects. A canonical pointing at a redirect is a mild anti-pattern, so
the new output is the more correct of the two. The gate compares these slash-insensitively.

**`hrefLang` attribute casing.** Next serialises the attribute as `hrefLang`. HTML attribute
names are case-insensitive, so every parser reads it as `hreflang`. The gate matches
case-insensitively for the same reason.

## Environment

All config is `NEXT_PUBLIC_*` (renamed from `VITE_*`; `import.meta.env` does not exist in
Next). Copy `.env.example` to `.env.local`. These are inlined into the client bundle at
build time, so they are public by construction — scope the Google keys by referrer.
