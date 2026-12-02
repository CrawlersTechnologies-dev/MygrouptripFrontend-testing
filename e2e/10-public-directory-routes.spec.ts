import { test, expect } from '@playwright/test';

// ---------------------------------------------------------------------------
// Public directory routes — trips/operator explore + high-intent category
// landings.
//
// What this batch changed, and therefore what these tests pin:
//
//   1. Each route became a real App Router page, so its head is emitted by the
//      server instead of by react-helmet-async after hydration.
//   2. `withSEO={false}` was added to the underlying screens, so the client's
//      SEOHead can no longer overwrite that server head.
//
// (2) is the subtle one. Nothing fails loudly if it regresses: react-helmet
// simply rewrites the tags a moment later. So every test here re-reads the head
// *after* the client has mounted, which is the only point at which a
// double-head bug is observable.
//
// The exact title/description strings are duplicated here rather than imported
// from POPULAR_CATEGORIES, on purpose: importing them would make the assertion
// tautological. See the matching block in scripts/verify-route-seo.mjs.
// ---------------------------------------------------------------------------

const DIRECTORY_PAGES = [
  {
    path: '/trips',
    title: 'Discover Trips — Group Tours & Departures | MyGroupTrip',
  },
  {
    path: '/tour-operators',
    title: 'Tour Operators & Travel Agencies Directory | MyGroupTrip',
  },
  {
    path: '/group-tours',
    title: 'Group Tours & Departures | Discover & Book | MyGroupTrip',
  },
  {
    path: '/holiday-packages',
    title: 'Holiday Packages & Tour Packages | Domestic & International | MyGroupTrip',
  },
  {
    path: '/weekend-trips',
    title: 'Weekend Trips & Short Group Getaways | MyGroupTrip',
  },
  {
    path: '/trekking-trips',
    title: 'Trekking Trips & Mountain Expeditions | Group Treks | MyGroupTrip',
  },
] as const;

test.describe('Public directory routes (DIRECTORY-ROUTES)', () => {
  for (const { path, title } of DIRECTORY_PAGES) {
    test(`DIR-001: ${path} keeps its server head after the client mounts`, async ({ page }) => {
      await page.goto(path);

      await expect(page).toHaveTitle(title);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
        'href',
        `https://www.mygrouptrip.in${path}`,
      );

      const robots = await page.locator('meta[name="robots"]').getAttribute('content');
      expect(robots, `${path} must not be noindex`).not.toContain('noindex');

      // The screen renders with withSEO={false}. If that prop is dropped, its
      // SEOHead fires post-hydration and rewrites the title — this is the check
      // that would catch it.
      await page.waitForLoadState('networkidle');
      await expect(page).toHaveTitle(title);
    });

    test(`DIR-002: ${path} emits no duplicate head from the client screen`, async ({ page }) => {
      await page.goto(path);
      await page.waitForLoadState('networkidle');

      // A second title/description/canonical means both the server and the
      // screen are writing the head, and which one wins is a race.
      await expect(page.locator('title')).toHaveCount(1);
      await expect(page.locator('link[rel="canonical"]')).toHaveCount(1);
      await expect(page.locator('meta[property="og:url"]')).toHaveCount(1);
    });
  }

  test('DIR-003: category landings carry the full tag set, not just title/description', async ({ page }) => {
    // Regression guard: these three pages originally returned only
    // `{ title, description }` from generateMetadata, so they shipped no
    // canonical, no OG, no Twitter, and no robots at all.
    for (const { path } of DIRECTORY_PAGES.slice(2)) {
      await page.goto(path);

      await expect(page.locator('meta[property="og:title"]')).toHaveCount(1);
      await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
        'content',
        'summary_large_image',
      );

      const robots = await page.locator('meta[name="robots"]').getAttribute('content');
      expect(robots, `${path} must keep the max-* directives`).toContain('max-image-preview:large');
    }
  });

  test('DIR-004: directory pages render their screen, not a blank shell', async ({ page }) => {
    // The ssr:false boundary means the body is client-rendered. If the boundary
    // were misplaced, AppProviders would throw during SSR/prerender instead —
    // but a client-side crash would still leave a 200 with an empty page, so
    // assert real content landed.
    await page.goto('/tour-operators');
    await expect(
      page.getByRole('heading', { name: /Tour Operators & Travel Agencies/i }).first(),
    ).toBeVisible({ timeout: 20000 });
  });
});
