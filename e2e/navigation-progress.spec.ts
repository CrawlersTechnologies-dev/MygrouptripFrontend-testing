import { test, expect } from '@playwright/test';

test('page navigation shows non-blocking feedback and clears it after arrival', async ({ page, request }) => {
  test.setTimeout(90000);
  await request.get('/about-us');
  await page.route('**/api/**', route => route.fulfill({ json: [] }));
  await page.goto('/trips');
  const link = page.getByRole('link', { name: 'About Us', exact: true }).first();
  await expect(link).toBeVisible({ timeout: 30000 });
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  await page.route('**/about-us*', async route => {
    await gate;
    await route.continue();
  });
  try {
    await link.click();
    const loader = page.getByRole('progressbar', { name: 'Loading page' });
    await expect(loader).toBeVisible();
    await expect(page.getByRole('status').filter({ hasText: 'Loading page…' })).toBeVisible();
    await expect(loader).toHaveCSS('pointer-events', 'none');
    release();
    await expect(page).toHaveURL(/\/about-us$/);
    await expect(loader).toHaveCount(0);
    await page.goBack();
    await expect(page).toHaveURL(/\/trips$/);
    await expect(loader).toHaveCount(0);
  } finally { release(); }
});
