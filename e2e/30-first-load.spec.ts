import { test, expect, type Page } from '@playwright/test';

test.setTimeout(90000);

async function expectInteractiveHome(page: Page) {
  let documentLoads = 0;
  const errors: string[] = [];
  page.on('request', request => {
    if (request.isNavigationRequest() && request.frame() === page.mainFrame()) documentLoads++;
  });
  page.on('pageerror', error => errors.push(error.message));

  await page.goto('/', { timeout: 60000 });
  await expect(page.locator('body')).toHaveClass(/mgt-hydrated/, { timeout: 20000 });
  const consent = page.getByRole('button', { name: 'Reject optional', exact: true });
  if (await consent.isVisible()) await consent.click();
  const search = page.getByRole('button', { name: 'Search Scheduled Trips', exact: true });
  await expect(search).toBeEnabled();
  // A skeleton can contain the same headings; exercise a real controlled input.
  const input = page.getByPlaceholder(/Search.*destination|Where.*go/i).first();
  await input.fill('Manali');
  await expect(input).toHaveValue('Manali');
  await input.press('Tab');
  await expect(page.getByRole('heading', { name: 'Tour packages', exact: true })).toBeVisible();
  expect(documentLoads, 'the first load must complete without an automatic reload').toBe(1);
  expect(errors).toEqual([]);
}

for (const delayedChunks of [false, true]) {
  test(`homepage becomes interactive on first open${delayedChunks ? ' with delayed JavaScript' : ''}`, async ({ page, context }) => {
    await context.route('**/api/**', async route => {
      if (new URL(route.request().url()).pathname.endsWith('/auth/me')) {
        return route.fulfill({ status: 401, json: { detail: 'Sign in required' } });
      }
      await route.fulfill({ json: [] });
    });
    if (delayedChunks) {
      await context.route('**/_next/static/**/*.js', async route => {
        await new Promise(resolve => setTimeout(resolve, 250));
        await route.continue();
      });
    }
    await expectInteractiveHome(page);
    // A second tab has its own JavaScript state, even when HTTP assets are cached.
    const secondTab = await context.newPage();
    await expectInteractiveHome(secondTab);
    await secondTab.screenshot({ path: `/private/tmp/mgt-first-load-${test.info().project.name}.png` });
    await secondTab.close();
  });
}

for (const theme of ['light', 'dark']) {
  test(`loading hero keeps the live layout in ${theme} mode`, async ({ page, context }) => {
    await context.addInitScript(value => localStorage.setItem('theme', value), theme);
    await context.route('**/api/**', route => route.fulfill({ json: [] }));
    let releaseScripts: () => void = () => {};
    const scriptsReady = new Promise<void>(resolve => { releaseScripts = resolve; });
    await context.route('**/_next/static/**/*.js', async route => {
      await scriptsReady;
      await route.continue();
    });
    try {
      await page.goto('/', { waitUntil: 'domcontentloaded' });
      const loadingHero = page.locator('[data-marketplace-hero][inert]');
      await expect(loadingHero).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      const measure = async () => page.locator('[data-marketplace-hero]').evaluate(hero => {
        const rect = (element: Element | null) => {
          const box = element!.getBoundingClientRect();
          return { x: box.x, y: box.y, width: box.width, height: box.height };
        };
        return { hero: rect(hero), heading: rect(hero.querySelector('h1')), form: rect(hero.querySelector('form')),
          destinations: [...hero.querySelectorAll('img')].map(image => image.alt) };
      });
      const before = await measure();
      expect(before.destinations).toEqual(['Manali', 'Ladakh', 'Goa', 'Spiti', 'Rishikesh', 'Kerala', 'Meghalaya']);
      await expect(loadingHero.locator('#hero-travellers-count')).toHaveCount(1);
      await page.screenshot({ path: `/private/tmp/mgt-hero-loading-${theme}-${test.info().project.name}.png` });
      releaseScripts();
      await expect(page.locator('[data-marketplace-hero]:not([inert])')).toBeVisible({ timeout: 20000 });
      const after = await measure();
      expect(after.destinations).toEqual(before.destinations);
      for (const part of ['hero', 'heading', 'form'] as const) {
        for (const dimension of ['x', 'y', 'width', 'height'] as const) {
          expect(Math.abs(before[part][dimension] - after[part][dimension]), `${part}.${dimension}`).toBeLessThanOrEqual(1);
        }
      }
      await expect(page.getByRole('button', { name: 'Search Scheduled Trips', exact: true })).toBeEnabled();
    } finally {
      releaseScripts();
    }
  });
}
