import { test, expect } from '@playwright/test';

test.describe('Brand Color System & Typography Verification', () => {
  test('Root CSS variables for brand colors and fonts are loaded in the browser', async ({ page }) => {
    await page.goto('/');

    const cssVars = await page.evaluate(() => {
      const style = getComputedStyle(document.documentElement);
      return {
        primary: style.getPropertyValue('--primary').trim(),
        agency: style.getPropertyValue('--agency').trim(),
        community: style.getPropertyValue('--community').trim(),
        background: style.getPropertyValue('--background').trim(),
        foreground: style.getPropertyValue('--foreground').trim(),
        fontHeading: style.getPropertyValue('--font-heading').trim(),
        fontBody: style.getPropertyValue('--font-body').trim(),
      };
    });

    // Verify key brand tokens exist
    expect(cssVars.primary).toBeTruthy();
    expect(cssVars.agency).toBeTruthy();
    expect(cssVars.community).toBeTruthy();
    expect(cssVars.fontHeading).toContain('Plus Jakarta Sans');
    expect(cssVars.fontBody).toContain('Plus Jakarta Sans');
  });

  test('Navbar renders brand logo link with correct destination', async ({ page }) => {
    await page.goto('/');

    const brandLink = page.locator('a[data-testid="brand-link"]').first();
    await expect(brandLink).toBeVisible();
    await expect(brandLink).toHaveAttribute('href', '/');
  });
});
