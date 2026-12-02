import { test, expect } from '@playwright/test';

test.describe('Public Directories and Information Pages', () => {
  test('Tour Packages explore page (/trips & /tours) renders search filters', async ({ page }) => {
    await page.goto('/trips');

    // Page title / SEO
    await expect(page).toHaveTitle(/Tour Packages|MyGroupTrip/i);

    // Search bar container
    const searchInput = page.locator('input[placeholder*="Search"]').first();
    await expect(searchInput).toBeVisible();

    // Verify navigating to /tours also renders the explore directory
    await page.goto('/tours');
    await expect(page).toHaveTitle(/Tour Packages|MyGroupTrip/i);
  });

  test('Community Trips explore page (/community-trips) renders', async ({ page }) => {
    await page.goto('/community-trips');

    await expect(page).toHaveTitle(/Community Trips|MyGroupTrip/i);
    const searchInput = page.locator('input[placeholder*="Search"]').first();
    await expect(searchInput).toBeVisible();
  });

  test.describe('/community-trips — converted App Router route', () => {
    test('head tags come from the server, not react-helmet-async', async ({ page }) => {
      await page.goto('/community-trips');

      await expect(page).toHaveTitle('Community Trips & Group Travel | Join Trips | MyGroupTrip');
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
        'href',
        'https://www.mygrouptrip.in/community-trips',
      );
      await expect(page.locator('meta[property="og:type"]')).toHaveCount(1);
      await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content', 'website');

      const robots = await page.locator('meta[name="robots"]').getAttribute('content');
      expect(robots).toContain('index');
      expect(robots).not.toContain('noindex');

      const jsonLd = await page.locator('script[type="application/ld+json"]').allTextContents();
      expect(jsonLd.join('')).toContain('BreadcrumbList');
    });

    test('grid and search still work after the client boundary swaps in', async ({ page }) => {
      await page.goto('/community-trips');

      await expect(page.getByRole('heading', { name: 'Active Trips' })).toBeVisible();

      const search = page.locator('input[placeholder*="Search community trips"]').first();
      await expect(search).toBeVisible();
      await search.fill('zzzz-no-such-trip');
      await expect(page.getByText('No community trips found')).toBeVisible();
    });
  });

  test('Destinations Directory page (/destinations) loads', async ({ page }) => {
    await page.goto('/destinations');

    await expect(page).toHaveTitle(/Destinations|MyGroupTrip/i);
    const searchInput = page.locator('input[placeholder*="Search"]').first();
    await expect(searchInput).toBeVisible();
  });

  test.describe('Destination detail (/destinations/[destination]) — converted App Router route', () => {
    test('renders the guide with server-emitted head tags', async ({ page }) => {
      await page.goto('/destinations/goa');

      // Title comes from generateMetadata, not react-helmet-async.
      await expect(page).toHaveTitle('Goa Group Trips & Travel Guide | MyGroupTrip');

      // The head must be in the initial HTML, not written after hydration.
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
        'href',
        'https://www.mygrouptrip.in/destinations/goa',
      );
      const robots = await page.locator('meta[name="robots"]').getAttribute('content');
      expect(robots).toContain('index');
      expect(robots).not.toContain('noindex');

      // og:type must be emitted exactly once, as `place`.
      const ogType = page.locator('meta[property="og:type"]');
      await expect(ogType).toHaveCount(1);
      await expect(ogType).toHaveAttribute('content', 'place');

      // JSON-LD is emitted from the server component tree.
      const jsonLd = await page.locator('script[type="application/ld+json"]').allTextContents();
      expect(jsonLd.join('')).toContain('TouristDestination');

      // Screen content. Scoped to <main> and exact: the "Quick travel facts"
      // summary card repeats the same label, and it is display:none at the mobile
      // viewport, so an unscoped getByText resolves to two nodes and trips strict
      // mode instead of asserting anything about the guide.
      await expect(
        page.getByRole('main').getByText('Best Season to Visit').first(),
      ).toBeVisible();
      // Scoped to <main> and exact: the navbar and the not-found CTA also link
      // to /destinations, so a bare name match is ambiguous.
      await expect(
        page.getByRole('main').getByRole('link', { name: 'Destinations', exact: true }),
      ).toBeVisible();
    });

    test('unknown slug keeps its 200 status and renders the not-found state', async ({ page }) => {
      const response = await page.goto('/destinations/not-a-real-place');

      // Plan §4.1: URL/status preservation is a hard constraint. The SPA always
      // answered 200 here and showed an in-page not-found, so this must not
      // become a 404.
      expect(response?.status()).toBe(200);
      await expect(page.getByText('Destination Not Found')).toBeVisible();

      // Unknown slugs must never be indexable.
      const robots = await page.locator('meta[name="robots"]').getAttribute('content');
      expect(robots).toContain('noindex');
    });

    test('directory card navigates to the detail route', async ({ page }) => {
      await page.goto('/destinations');

      // DestinationCard links to /destinations/${slug}.
      //
      // Scoped to <main>, and deliberately not `:visible`. The directory also
      // server-renders a `.seo-semantic-body` block holding a copy of the same
      // card links for crawlers, which index.css hides only once
      // `body.mgt-hydrated` is set. `.first()` picks the hidden copy and times
      // out on "element is not visible"; `:visible` picks it again whenever the
      // click lands before hydration, because until `mgt-hydrated` the semantic
      // block is still displayed and its highlight chip ("Fort Aguada &
      // Chapora") then intercepts pointer events. <main> is the interactive tree
      // and the semantic block is a sibling of it under <body>, so exactly one
      // matching card lives in <main> either way.
      await page
        .getByRole('main')
        .locator('a[href="/destinations/goa"]')
        .first()
        .click();
      await expect(page).toHaveURL(/\/destinations\/goa$/);
      await expect(page).toHaveTitle(/Goa Group Trips & Travel Guide/);
    });
  });

  test('Tour Operators Directory page (/tour-operators) loads', async ({ page }) => {
    await page.goto('/tour-operators');

    await expect(page).toHaveTitle(/Tour Operators|MyGroupTrip/i);
    const searchInput = page.locator('input[placeholder*="Search"]').first();
    await expect(searchInput).toBeVisible();
  });

  test('Information and policy pages load with headings', async ({ page }) => {
    // 1. About page
    await page.goto('/about-us');
    await expect(page.locator('body')).toBeVisible();
    await expect(page.getByRole('heading', { level: 1, name: /Group travel shouldn't feel fragmented/i })).toBeVisible();

    // 2. Help Center
    await page.goto('/help');
    await expect(page.locator('body')).toBeVisible();
    await expect(page.getByText(/How can we help|Frequently Asked Questions/).first()).toBeVisible();

    // 3. Terms and Conditions
    await page.goto('/terms-and-conditions');
    await expect(page.locator('body')).toBeVisible();
    await expect(page.getByText(/Terms/i).first()).toBeVisible();

    // 4. Privacy Policy
    await page.goto('/privacy-policy');
    await expect(page.locator('body')).toBeVisible();
    await expect(page.getByText(/Privacy/i).first()).toBeVisible();
  });
});
