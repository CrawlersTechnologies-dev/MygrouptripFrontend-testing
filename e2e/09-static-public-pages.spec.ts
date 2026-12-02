import { test, expect } from '@playwright/test';

// ---------------------------------------------------------------------------
// Static public pages — About / Help / policy batch.
//
// These were the last group of public URLs still answering with the generic
// brand title because they rendered inside the SPA catch-all with no server
// head. They are now real App Router routes, so this spec asserts the two things
// the conversion actually changed:
//
//   1. the head is emitted by the server (exact title + canonical + robots), and
//   2. the legacy aliases still resolve to their canonical page.
//
// The SEO parity gate (scripts/verify-route-seo.mjs) covers the head
// exhaustively; this spec is the browser-level regression net, in particular for
// the alias redirects, which are client-side and therefore invisible to curl.
// ---------------------------------------------------------------------------

const CANONICAL_PAGES = [
  { path: '/about-us', title: 'About Us — Our Mission & Story | MyGroupTrip' },
  { path: '/help', title: 'Help Center & FAQ | MyGroupTrip Support' },
  { path: '/terms-and-conditions', title: 'Terms & Conditions | MyGroupTrip' },
  { path: '/privacy-policy', title: 'Privacy Policy | MyGroupTrip' },
  { path: '/cancellation-and-refund-policy', title: 'Cancellation & Refund Policy | MyGroupTrip' },
  { path: '/payment-and-booking-policy', title: 'Payment & Booking Policy | MyGroupTrip' },
  { path: '/operator-terms', title: 'Tour Operator & Host Terms | MyGroupTrip' },
  { path: '/community-guidelines', title: 'Community Guidelines | Safe & Respectful Travel | MyGroupTrip' },
] as const;
test.describe('Static public pages (STATIC-PAGES)', () => {
  for (const { path, title } of CANONICAL_PAGES) {
    test(`STATIC-001: ${path} serves its own server-emitted head`, async ({ page }) => {
      await page.goto(path);
      await expect(page).toHaveTitle(title);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
        'href',
        `https://www.mygrouptrip.in${path}`,
      );
      const robots = await page.locator('meta[name="robots"]').getAttribute('content');
      expect(robots, `${path} must not be noindex`).not.toContain('noindex');
      expect(robots, `${path} must be indexable`).toContain('index, follow');
    });
  }

  test('STATIC-002: static pages carry WebPage + BreadcrumbList JSON-LD', async ({ page }) => {
    await page.goto('/about-us');
    const raw = await page.locator('script[type="application/ld+json"]').first().textContent();
    const parsed = JSON.parse(raw ?? '{}');
    const types = (parsed['@graph'] ?? []).map((n: { '@type': string }) => n['@type']);
    expect(types).toContain('WebPage');
    expect(types).toContain('BreadcrumbList');
  });

  test('STATIC-005: an unconverted sibling still falls through to the SPA', async ({ page }) => {
    // Guards the boundary of this batch: converting the static pages must not
    // have narrowed what `[...slug]` still serves.
    const response = await page.goto('/tour-operators');
    expect(response?.status()).toBe(200);
  });
});

// ---------------------------------------------------------------------------
// Legacy aliases.
//
// These now answer a real HTTP `301`, configured in `next.config.ts`. They used
// to be 200 + client-side `location.replace`, which is why the old version of
// this file asserted a 200 body and a `noindex` head: a 301 carries no document,
// so both of those assertions are gone rather than merely relaxed.
//
// A 301 is the stronger signal. The 200 + replace form needed `noindex` to keep
// the alias out of the index while it competed with the real page; a 301 hands
// canonicalisation to the destination instead, so the check that actually
// matters is that the alias does not serve a duplicate 200 document, and that
// the destination owns its own canonical.
//
// `scripts/verify-route-seo.mjs` still has no alias entries, because the oracle
// reads rendered `<head>` tags and a 301 has no head. This file remains the only
// automated net for the alias table, so the destination titles are asserted too.
// ---------------------------------------------------------------------------

const ALIASES = [
  { alias: '/about', target: '/about-us', title: 'About Us — Our Mission & Story | MyGroupTrip' },
  { alias: '/contact', target: '/help', title: 'Help Center & FAQ | MyGroupTrip Support' },
  { alias: '/faq', target: '/help', title: 'Help Center & FAQ | MyGroupTrip Support' },
  { alias: '/support', target: '/help', title: 'Help Center & FAQ | MyGroupTrip Support' },
  { alias: '/help-center', target: '/help', title: 'Help Center & FAQ | MyGroupTrip Support' },
  { alias: '/terms', target: '/terms-and-conditions', title: 'Terms & Conditions | MyGroupTrip' },
  { alias: '/privacy', target: '/privacy-policy', title: 'Privacy Policy | MyGroupTrip' },
] as const;

test.describe('Static page aliases (STATIC-ALIASES)', () => {
  for (const { alias, target, title } of ALIASES) {
    test(`STATIC-006: ${alias} 301s to ${target}`, async ({ page }) => {
      // Raw request first: following redirects here would hide the status code
      // that is the entire point of the assertion.
      const response = await page.request.get(alias, { maxRedirects: 0 });
      expect(response.status(), `${alias} must answer 301, not a 200 duplicate`).toBe(301);
      expect(
        new URL(response.headers()['location'], 'http://localhost:3000').pathname,
        `${alias} must point at ${target}`,
      ).toBe(target);

      // A single hop. A chain would mean an intermediate alias is still in the
      // table, and crawlers treat every hop as a signal to distrust the target.
      const followed = await page.request.get(alias);
      expect(followed.status(), `${alias} must resolve in one hop`).toBe(200);
      expect(new URL(followed.url()).pathname).toBe(target);
    });

    test(`STATIC-007: ${target} is the canonical end state for ${alias}`, async ({ page }) => {
      await page.goto(alias);
      await expect(page).toHaveURL(new RegExp(`${target}$`));
      await expect(page).toHaveTitle(title);

      // The canonical has to live on the destination now. Previously the alias
      // carried `noindex` and no canonical; the 301 replaces that arrangement,
      // so the destination must be the thing that declares itself canonical.
      const html = await (await page.request.get(target)).text();
      expect(html, `${target} must declare a canonical`).toContain('rel="canonical"');
    });
  }
});
