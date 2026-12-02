import { test, expect } from '@playwright/test';


test.describe('Landing & Marketplace Exploration', () => {
  test('Homepage renders hero, brand elements, and core sections', async ({ page }) => {
    await page.goto('/');

    // 1. Verify Page Title
    await expect(page).toHaveTitle(/MyGroupTrip/i);

    // 2. Brand Logo is visible (navbar renders <LOGO /> = primary-logo mark)
    const brandLogo = page.locator('[data-testid="brand-logo-img"]').first();
    await expect(brandLogo).toBeVisible();

    // 3. Hero Headline & Subtitle
    const heroHeadline = page.getByRole('heading', { level: 1, name: 'Find your next group trip' });
    await expect(heroHeadline).toBeVisible();
    await expect(heroHeadline).toContainText('Find your next group trip');
    await expect(page.getByText('Verified tour operators and community trips', { exact: true }).first()).toContainText('Verified tour operators and community trips');

    // 4. Trip Model Filter Buttons
    await expect(page.getByRole('button', { name: /All Departures/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /Tour Packages/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /Community Trips/i })).toBeVisible();

    // 5. Search Button
    const searchBtn = page.locator('button[type="submit"]').first();
    await expect(searchBtn).toBeVisible();

    // 6. Section headings for tour packages and community trips
    await expect(page.getByRole('heading', { name: 'Tour packages', level: 2 })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Community trips', level: 2 })).toBeVisible();

    // 7. Footer rendered
    const footer = page.locator('footer').first();
    await expect(footer).toBeVisible();
  });

  test('Trip model tabs toggle active states and search text', async ({ page }) => {
    await page.goto('/');

    // Click Community Trips tab
    const communityTab = page.getByRole('button', { name: /Community Trips/i });
    await communityTab.click();

    // Search button text should adapt to community trips
    const searchBtn = page.locator('button[type="submit"]').first();
    await expect(searchBtn).toContainText('Explore Community Trips');

    // Click Tour Packages tab
    const operatorTab = page.getByRole('button', { name: /Tour Packages/i });
    await operatorTab.click();
    await expect(searchBtn).toContainText('Search Scheduled Trips');
  });

  test('Destination search input responds to user typing', async ({ page }) => {
    await page.goto('/');

    const searchInput = page.locator('input[placeholder*="Search destination"]').first();
    await expect(searchInput).toBeVisible();

    await searchInput.fill('Manali');
    await expect(searchInput).toHaveValue('Manali');
  });

  test('Query parameters such as ?type=trek load cleanly without reload loops', async ({ page }) => {
    // Regression test: Previously RouteExitBridge matched window.location.pathname + search
    // against ownedPath ("/") causing an infinite window.location.replace reload loop.
    // Count document loads, not `framenavigated`: Next's router and react-router's
    // BrowserRouter each call history.replaceState with the same URL on boot,
    // which fires `framenavigated` without reloading the page.
    let documentLoads = 0;
    page.on('request', (request) => {
      if (request.isNavigationRequest() && request.frame() === page.mainFrame()) {
        documentLoads++;
      }
    });

    await page.goto('/?type=trek');
    await expect(page).toHaveTitle(/MyGroupTrip/i);
    const heroHeadline = page.getByRole('heading', { level: 1, name: 'Find your next group trip' });
    await expect(heroHeadline).toBeVisible();

    // Give it a moment to ensure no spurious reload was triggered
    await page.waitForTimeout(1000);
    // Initial page.goto counts as 1 load. If there was a reload loop, documentLoads would keep increasing.
    expect(documentLoads).toBe(1);
    expect(new URL(page.url()).search).toBe('?type=trek');
  });
});

