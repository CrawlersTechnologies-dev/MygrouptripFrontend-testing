import { test, expect, type Page } from '@playwright/test';

// ---------------------------------------------------------------------------
// Converted /app route group (src/app/(app)/user/...)
//
// Covers the migration-specific risk: these pages are now served by the App
// Router but still render inside the same BrowserRouter + AppLayout the SPA
// used, and the auth boundary moved from a per-route <ProtectedRoute> wrapper to
// a layout-level AppGuard.
//
// Backend is mocked with page.route so the spec runs without a live API.
// Route order matters: Playwright runs handlers newest-first, so the catch-all
// is registered first and the specific endpoints are layered on top.
// ---------------------------------------------------------------------------

const TRAVELER = {
  user_id: 'usr_traveler_1',
  name: 'Test Traveler',
  email: 'traveler@test.mygrouptrip.in',
  phone: '+919876000009',
  role: 'user',
  account_type: 'USER',
  account_status: 'ACTIVE',
  picture: '',
  city: 'Mumbai',
  country: 'India',
  created_at: '2024-06-01T10:00:00.000Z',
};

const ADMIN = { ...TRAVELER, user_id: 'usr_admin_1', name: 'Admin One', role: 'ADMIN', account_type: 'ADMIN' };

/**
 * Generic backend catch-all. Registered first so specific handlers override it.
 *
 * Responds with a bare `[]` rather than an envelope. That matters: the global
 * root `Providers` mounts `NotificationBell` on every route, and it does
 * `dispatch(setNotifications(list.data))` — it stores the response body itself as
 * the items array. An envelope like `{ data: [] }` would put an object into that
 * slice and blow up the shell with `items.map is not a function`, which
 * masquerades as an auth failure. Endpoints that need a real shape are
 * overridden below.
 */
async function mockBackendDefaults(page: Page) {
  await page.route('**/api/**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify([]),
    });
  });
}

/**
 * A minimal *community* trip (no professional/agency fields), so
 * `isCommercialTrip()` is false and the cockpit keeps its map panel.
 *
 * Without this the catch-all hands the cockpit `[]`, the trip never lands in the
 * store, and TripDetail bails out to `/overview` — a two-segment path where
 * AppLayout deliberately shows the global nav instead of the trip switcher. The
 * cockpit's own panel controls are therefore unreachable.
 */
const COMMUNITY_TRIP = {
  trip_id: 'trip_cockpit_1',
  name: 'Test Peer Trip',
  title: 'Test Peer Trip',
  start_location: 'Delhi, India',
  destination: 'Manali, India',
  start_date: '2026-05-01',
  end_date: '2026-05-05',
  status: 'PUBLISHED',
  trip_type: 'GROUP',
  disabled_features: [],
  // TripDetail bounces non-members to `/overview` (a two-segment path, where
  // AppLayout shows the global nav instead of the trip switcher), so the
  // cockpit's own controls are only reachable for a member.
  created_by: 'usr_traveler_1',
  members: [{ user_id: 'usr_traveler_1', name: 'Test Traveler' }],
};

/** Layer a specific trip on top of the catch-all. Call after mockBackendDefaults. */
async function mockTrip(page: Page, tripId: string) {
  await page.route(`**/api/trips/${tripId}*`, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ ...COMMUNITY_TRIP, trip_id: tripId }),
    });
  });
}

/** Seed a token so checkAuth takes the bearer path and never cookie-probes. */
async function seedToken(page: Page, token = 'mock-traveler-token') {
  await page.addInitScript((t) => {
    localStorage.setItem('mgt_token', t);
    localStorage.setItem('mgt_active_mode', 'USER');
  }, token);
}

/**
 * Make `/auth/me` report "no session", the way the real backend does.
 *
 * Required, not cosmetic. With no seeded token, `checkAuth` falls into its
 * cookie-probe path and does `const userData = data.user || data` with no
 * validation — so a 200 carrying the catch-all's `[]` body yields `user = []`,
 * which is truthy. `AppGuard` would then render the shell for a signed-out
 * visitor and the redirect tests would fail. A 401 lands in `checkAuth`'s catch,
 * which is what clears the user and hands control to the guard.
 */
async function mockLoggedOut(page: Page) {
  await page.route('**/api/auth/me', async (route) => {
    await route.fulfill({
      status: 401,
      contentType: 'application/json',
      body: JSON.stringify({ detail: 'Not authenticated' }),
    });
  });
}

async function mockAuthAs(page: Page, user: Record<string, unknown>) {
  await page.route('**/api/auth/me', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ user, permissions: ['USER'] }),
    });
  });
}

/** The shared header shows the signed-in traveller's account button on every viewport. */
async function expectSignedInShell(page: Page, timeout = 5000) {
  const account = page.getByRole('button', { name: 'Account menu for Test Traveler', includeHidden: true });
  await expect(account).toBeAttached({ timeout });
  if (test.info().project.name === 'mobile-chrome' && !(await account.isVisible())) {
    await expect(page.getByTestId('public-bottom-profile')).toBeVisible({ timeout });
  } else await expect(account).toBeVisible({ timeout });
}

/** Soft-navigates through the header account menu, which both viewports expose. */
async function goViaAccountMenu(page: Page, href: string) {
  const trigger = page.getByTestId('nav-profile-trigger');
  if (test.info().project.name === 'mobile-chrome' && !(await trigger.isVisible())) {
    const tab = href === '/user/profile' ? 'public-bottom-profile' : 'public-bottom-my-trips';
    await page.getByTestId(tab).click();
    return;
  }
  await trigger.click();
  await page.getByTestId('nav-profile-menu').locator(`a[href="${href}"]`).click();
}

test.describe('Converted /app route group (APP-GROUP)', () => {
  // ── Unauthenticated: the guard must own every entry point ────────────────

  test('APP-GROUP-001: signed-out visit to /user/trips lands on /login with the original path', async ({ page }) => {
    await mockBackendDefaults(page);
    await mockLoggedOut(page);
    await page.goto('/user/trips');

    await expect(page).toHaveURL(/\/login\?redirect=%2Fuser%2Ftrips$/);
  });

  test('APP-GROUP-002: signed-out visit to /user/stories lands on /login with the original path', async ({ page }) => {
    await mockBackendDefaults(page);
    await mockLoggedOut(page);
    await page.goto('/user/stories');

    await expect(page).toHaveURL(/\/login\?redirect=%2Fuser%2Fstories$/);
  });

  // Regression test for the effect-ordering bug this migration introduced.
  // AppIndexRedirect is a *child* of AppGuard, and React fires child effects
  // first. Before the user-gate was added, an unauthenticated visit to /app was
  // bounced to /user/trips before the guard ran, so the login redirect param
  // became %2Fuser%2Ftrips instead of the %2Fuser the user actually asked for.
  test('APP-GROUP-002b: /user index does not leak through to /user/trips before the guard runs', async ({ page }) => {
    await mockBackendDefaults(page);
    await mockLoggedOut(page);
    await page.goto('/user');

    await expect(page).toHaveURL(/\/login\?redirect=%2Fuser$/);
    expect(page.url()).not.toContain('%2Fuser%2Ftrips');
  });

  // ── Redirect precedence that must survive the move off <Navigate> ────────

  test('APP-GROUP-003: a fresh sign-out goes to home, not to the login prompt', async ({ page }) => {
    await page.addInitScript(() => sessionStorage.setItem('mgt_just_logged_out', '1'));
    await mockBackendDefaults(page);
    await mockLoggedOut(page);
    await page.goto('/user/trips');

    await expect(page).toHaveURL('http://localhost:3000/');
    expect(page.url()).not.toContain('/login');
  });

  test('APP-GROUP-004: ADMIN on /user/trips is routed to the admin console', async ({ page }) => {
    await seedToken(page, 'mock-admin-token');
    await mockBackendDefaults(page);
    await mockAuthAs(page, ADMIN);
    await page.goto('/user/trips');

    await expect(page).toHaveURL('http://localhost:3000/admin/dashboard');
  });

  // ── Authenticated: the converted shell actually mounts ───────────────────

  test('APP-GROUP-005: authenticated /user/trips mounts AppLayout with the traveler shell', async ({ page }) => {
    await seedToken(page);
    await mockBackendDefaults(page);
    await mockAuthAs(page, TRAVELER);
    await page.goto('/user/trips');

    // Assert on landmarks that exist at BOTH viewports: the shared header's
    // account button (signed-in user resolved) and AppLayout's `main`, which
    // together prove the AppGroupLayout -> AppShellGate -> AppShell -> AppLayout
    // chain rendered.
    await expectSignedInShell(page, 15000);
    await expect(page.locator('main')).toBeVisible();
  });

  test('APP-GROUP-006: authenticated /user/stories mounts the same shell', async ({ page }) => {
    await seedToken(page);
    await mockBackendDefaults(page);
    await mockAuthAs(page, TRAVELER);
    await page.goto('/user/stories');

    await expectSignedInShell(page, 15000);
    await expect(page.locator('main')).toBeVisible();
  });

  test('APP-GROUP-007: /user and /user/home resolve to /user/trips for a signed-in user', async ({ page }) => {
    await seedToken(page);
    await mockBackendDefaults(page);
    await mockAuthAs(page, TRAVELER);

    await page.goto('/user');
    await expect(page).toHaveURL('http://localhost:3000/user/trips', { timeout: 15000 });

    await page.goto('/user/home');
    await expect(page).toHaveURL('http://localhost:3000/user/trips', { timeout: 15000 });
  });

  test('APP-GROUP-007b: retired in-app copies of public pages 301 to the public URL', async ({ request }) => {
    for (const [from, to] of [
      ['/user/community-trips', '/community-trips'],
      ['/user/tour-operators/reviewagency', '/tour-operators/reviewagency'],
    ]) {
      const response = await request.get(from, { maxRedirects: 0 });
      expect(response.status(), `${from} should redirect permanently`).toBe(301);
      expect(response.headers()['location']).toBe(to);
    }
  });

  // ── The unconverted remainder of the group must not regress ─────────────

  test('APP-GROUP-008: unconverted sibling paths still resolve through the SPA fallback', async ({ page }) => {
    await seedToken(page);
    await mockBackendDefaults(page);
    await mockAuthAs(page, TRAVELER);

    for (const path of ['/user/profile', '/user/stories/new']) {
      const response = await page.goto(path);
      expect(response?.status(), `${path} should not 404`).toBe(200);
    }
  });

  // ── Authenticated surfaces must never be indexable ──────────────────────

  test('APP-GROUP-009: converted /app routes are noindex', async ({ page }) => {
    await seedToken(page);
    await mockBackendDefaults(page);
    await mockAuthAs(page, TRAVELER);
    for (const path of ['/user', '/user/trips', '/user/stories']) {
      await page.goto(path);
      await expectSignedInShell(page);
      const robots = page.locator('head meta[name="robots"]');
      await expect(robots.first()).toHaveAttribute('content', /noindex/);
      // Next may briefly retain equivalent tags during a streamed transition;
      // verify every directive instead of failing on duplicate safe tags.
      for (const content of await robots.evaluateAll(nodes => nodes.map(node => node.getAttribute('content')))) {
        expect(content).toMatch(/noindex/);
      }
    }
  });

  // ── Pass 1: the seven routes converted out of the SPA ────────────────────
  //
  // These used to be nested react-router routes under `/app` in App.jsx. They are
  // real App Router pages now, so the SPA must not also serve them: a react-router
  // copy of an already-converted URL makes the winner depend on route precedence
  // rather than intent.

  const PASS_ONE_ROUTES = [
    '/user/trips/edit/trip-123',
    '/user/stories/new',
    '/user/stories/edit/post-9',
    '/user/stories/post-9',
    '/user/gallery/trip-123',
    '/user/events/my-tickets',
    '/user/payment-history',
    '/user/settings/payment-history',
  ];

  // The three trip-cockpit routes, which were the last holdouts in the SPA.
  // They render their screen through an `ssr: false` wrapper, so with no trip
  // data mocked they settle on the initial loader — which is exactly what is
  // being asserted here: a 200, a noindex head, and the shell above them.
  const COCKPIT_ROUTES = [
    '/user/trips/trip_cockpit_1',
    '/user/trips/trip_cockpit_1/overview',
    '/user/trips/trip_cockpit_1/map',
  ];

  test('APP-GROUP-013: every converted /app route resolves natively and is noindex', async ({ page }) => {
    // This one test walks all ten converted routes (7 + 3), and each `goto` is a
    // hard navigation, so a cold `.next` pays the dev-compile cost ten times
    // over inside a single 30s budget. That is a property of the test being a
    // sweep, not a defect in the routes, and it made this test fail or pass
    // purely on whether a previous run had warmed the cache. Sizing the budget
    // to the sweep keeps it deterministic on a cold checkout.
    test.setTimeout(180_000);

    await seedToken(page);
    await mockBackendDefaults(page);
    await mockAuthAs(page, TRAVELER);

    for (const path of [...PASS_ONE_ROUTES, ...COCKPIT_ROUTES]) {
      const response = await page.goto(path);
      expect(response?.status(), `${path} should not 404`).toBe(200);
      const robots = page.locator('head meta[name="robots"]');
      await expect(robots, `${path} must be noindex`).toHaveAttribute('content', /noindex/);
      // The group layout is the parent of every one of these, so its shell has to
      // be present. If the screen rendered without it, the page would be bare
      // content with no navigation at all.
      // `app-shell` is AppLayout's root, so it is present on every route in the
      // group, including the trip cockpit.
      await expect(
        page.locator('[data-testid="app-shell"]').first(),
        `${path} rendered without the /app shell`,
      ).toBeAttached();
    }
  });
});

// ---------------------------------------------------------------------------
// Route-group integrity
// ---------------------------------------------------------------------------

test.describe('Owned-path manifest (APP-GROUP-MANIFEST)', () => {
  test('APP-GROUP-010: every page in the group is registered in OWNED_APP_PATHS', async () => {
    // Reads the source rather than the built bundle so a newly added page is
    // caught at review time. If this fails, either add the route to
    // OWNED_APP_PATHS or drop it back to the SPA.
    //
    // The list is now exhaustive: src/App.jsx owns no /app path at all.
    const fs = await import('node:fs/promises');
    const path = await import('node:path');
    const groupDir = path.join(process.cwd(), 'src/app/(app)/user');

    const pages: string[] = [];
    const walk = async (dir: string) => {
      for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) await walk(full);
        else if (entry.name === 'page.tsx') pages.push(full);
      }
    };
    await walk(groupDir);

    const declared = pages.map((p) => p.slice(groupDir.length).replace(/\\/g, '/'));
    const ownedSrc = await fs.readFile(path.join(groupDir, 'owned-paths.ts'), 'utf8');

    for (const rel of declared) {
      const url = `/user${rel === '/page.tsx' ? '' : rel.replace(/\/page\.tsx$/, '')}`;
      expect(ownedSrc, `${url} is not registered in OWNED_APP_PATHS`).toContain(`"${url}"`);
    }
  });

  // The original regression: without a working navigation, clicking a sidebar
  // link changed the URL while React kept rendering the old screen.
  test('APP-GROUP-011: navigating out of the group renders the destination, not the old screen', async ({ page }) => {
    await seedToken(page);
    await mockBackendDefaults(page);
    await mockAuthAs(page, TRAVELER);
    await page.goto('/user/trips');
    await expectSignedInShell(page, 15000);

    await goViaAccountMenu(page, '/user/profile');

    await expect(page).toHaveURL('http://localhost:3000/user/profile', { timeout: 15000 });
    // Assert positively on a Profile landmark rather than negatively on the
    // absence of the Trips screen, so the assertion cannot fire inside the window
    // where the outgoing screen is still mounted.
    await expect(page.getByTestId('profile-edit-btn')).toBeVisible({ timeout: 15000 });
    await expect(page.getByRole('heading', { name: 'My Trips', level: 1 }), 'trips screen still rendered after navigating to profile').toHaveCount(0);
  });

  // The mirror of APP-GROUP-011 for a move to a SIBLING page of the same group.
  // This one used to push state by hand and assert that nothing reloaded, which
  // asserted the opposite of the correct behaviour and passed for the wrong
  // reason: react-router never observes a raw `history.pushState`, so it would
  // have passed with no navigation working at all. It is now a real navigation via
  // a visible nav link, which both projects expose.
  test("APP-GROUP-012: moving to a sibling page of the group renders that page", async ({ page }) => {
    await seedToken(page);
    await mockBackendDefaults(page);
    await mockAuthAs(page, TRAVELER);
    await page.goto('/user/profile');
    await expect(page.getByTestId('profile-edit-btn')).toBeVisible({ timeout: 15000 });

    await goViaAccountMenu(page, '/user/trips');

    await expect(page).toHaveURL('http://localhost:3000/user/trips', { timeout: 15000 });
    await expect(page.getByRole('heading', { name: 'My Trips', level: 1 })).toBeVisible({ timeout: 15000 });
    await expect(page.getByTestId('profile-edit-btn')).toHaveCount(0);
  });
});

// ---------------------------------------------------------------------------
// Persistent shell
//
// The point of moving /app to the App Router is that the layout, the providers
// and the auth context survive navigation. A document reload would tear all of
// that down and flash the full-page loader on every tap, so these tests assert
// the negative directly rather than inferring it from "the right text appeared".
// ---------------------------------------------------------------------------

test.describe('Persistent /app shell (APP-GROUP-SHELL)', () => {
  /** Sign in and land on a page with the shell fully mounted. */
  async function boot(page: Page, start = '/user/trips', afterDefaults?: () => Promise<void>) {
    await seedToken(page);
    await mockBackendDefaults(page);
    // Handlers run newest-first, so anything more specific than the catch-all
    // has to be layered on *after* it — hence the hook.
    await afterDefaults?.();
    await mockAuthAs(page, TRAVELER);
    await page.goto(start);
    await expect(page.getByTestId('app-shell')).toBeVisible({ timeout: 20000 });
    await expectSignedInShell(page, 20000);
  }

  test('APP-GROUP-014: navigating the group issues no document request and keeps one shell mounted', async ({ page }) => {
    await boot(page);

    // Three independent signals that no reload happened.
    //  1. a value parked on `window`, which a fresh document would wipe;
    //  2. a handle on the shell's own DOM node, which a remount would detach;
    //  3. a count of document requests, which is the mechanism itself.
    const shell = await page.getByTestId('app-shell').elementHandle();
    await page.evaluate(() => {
      (window as unknown as Record<string, unknown>).__appShellSentinel = 'alive';
    });

    const documents: string[] = [];
    page.on('request', (r) => {
      if (r.resourceType() === 'document') documents.push(r.url());
    });

    // The sequence from the migration plan: header account menu to the account
    // area, its own left menu to Settings, then the header menu back to trips.
    const cookies = page.getByRole('complementary', { name: 'Cookies on MyGroupTrip' });
    await cookies.getByRole('button', { name: 'Reject optional', exact: true }).click();
    await expect(cookies).toHaveCount(0);

    const steps: Array<[string, () => Promise<void>]> = [
      ['/user/profile', () => goViaAccountMenu(page, '/user/profile')],
      ['/user/settings', () => page.getByRole('navigation', { name: 'Account' }).getByRole('link', { name: 'Settings' }).click()],
      ['/user/trips', () => goViaAccountMenu(page, '/user/trips')],
    ];
    for (const [url, go] of steps) {
      await go();
      await expect(page, `navigation to ${url} should complete`).toHaveURL(
        `http://localhost:3000${url}`,
        { timeout: 15000 },
      );
    }

    // Land on real content for each destination, not just the right URL: a
    // pushState-only "navigation" would satisfy the toHaveURL above.
    await expect(page.getByRole('heading', { name: 'My Trips', level: 1 })).toBeVisible({ timeout: 15000 });

    const sentinel = await page.evaluate(
      () => (window as unknown as Record<string, unknown>).__appShellSentinel,
    );
    const stillMounted = await shell!.evaluate((el) => el.isConnected);

    expect(documents, 'in-app navigation must not re-request the document').toHaveLength(0);
    expect(sentinel, 'a document reload would have wiped window state').toBe('alive');
    expect(stillMounted, 'AppLayout must not remount').toBe(true);
  });

  test('APP-GROUP-015: Back and Forward after a soft navigation render the right screen', async ({ page }) => {
    await boot(page);

    const documents: string[] = [];
    page.on('request', (r) => {
      if (r.resourceType() === 'document') documents.push(r.url());
    });

    await goViaAccountMenu(page, '/user/profile');
    await expect(page).toHaveURL('http://localhost:3000/user/profile', { timeout: 15000 });
    await expect(page.getByTestId('profile-edit-btn')).toBeVisible({ timeout: 15000 });

    await page.goBack();
    await expect(page).toHaveURL('http://localhost:3000/user/trips', { timeout: 15000 });
    await expect(page.getByRole('heading', { name: 'My Trips', level: 1 })).toBeVisible({ timeout: 15000 });

    await page.goForward();
    await expect(page).toHaveURL('http://localhost:3000/user/profile', { timeout: 15000 });
    await expect(page.getByTestId('profile-edit-btn')).toBeVisible({ timeout: 15000 });

    // History moves are App Router transitions too — the RSC payload is fetched,
    // but the document is not re-requested.
    expect(documents, 'Back/Forward must not re-request the document').toHaveLength(0);
  });

  test('APP-GROUP-017: a deep link and a refresh both mount the shell and the cockpit', async ({ page }) => {
    await boot(page, '/user/trips/trip_deep_link_1/overview');

    // Direct entry still gets the guard, the providers and the layout.
    await expect(page.getByTestId('app-shell')).toBeVisible({ timeout: 20000 });
    await expectSignedInShell(page, 20000);

    const reloads: string[] = [];
    page.on('request', (r) => {
      if (r.resourceType() === 'document') reloads.push(r.url());
    });
    await page.reload();
    await expect(page.getByTestId('app-shell')).toBeVisible({ timeout: 20000 });
    expect(reloads, 'a reload should re-request the document, and only the document').toHaveLength(1);
  });

  test('APP-GROUP-018: the cockpit panel switch rewrites the query string in place', async ({ page, isMobile }) => {
    // Contract cover for the cockpit panel selector (`useTripView`), which had
    // no interaction test at all. Switching panels is a query-only change: the
    // pathname must survive, and it must not reload the document or remount the
    // shell. Reaching the switcher needs a mocked *member* trip — TripDetail
    // bounces non-members to `/overview`, a two-segment path where AppLayout
    // shows the global nav instead of the trip switcher.
    await boot(page, '/user/trips/trip_cockpit_1?view=features', () => mockTrip(page, 'trip_cockpit_1'));

    const shell = page.getByTestId('app-shell');
    await expect(shell).toBeVisible({ timeout: 20000 });

    const documents: string[] = [];
    page.on('request', (r) => {
      if (r.resourceType() === 'document') documents.push(r.url());
    });

    // The panel switcher is the trip-tools tabs on mobile and the desktop
    // sidebar on wide viewports.
    const mapControl = isMobile
      ? page.getByTestId('trip-tab-map')
      : page.getByTestId('sidebar-live-map-btn');
    await expect(mapControl).toBeVisible({ timeout: 20000 });

    // selectMap() clears both params.
    await mapControl.click();
    await expect(page).not.toHaveURL(/view=features/, { timeout: 15000 });
    await expect(page).toHaveURL(/\/user\/trips\/trip_cockpit_1(\?|$)/, { timeout: 15000 });
    await expect(shell, 'the shell must not remount when only the query changes').toBeAttached();
    expect(documents, 'a query-only change must not reload the document').toHaveLength(0);

    // And back again, proving the reverse direction restores them.
    const chatControl = isMobile
      ? page.getByTestId('trip-tab-chat')
      : page.getByTestId('sidebar-feature-chat-btn');
    if (await chatControl.isVisible().catch(() => false)) {
      await chatControl.click();
      await expect(page).toHaveURL(/view=features/, { timeout: 15000 });
      await expect(page).toHaveURL(/\/user\/trips\/trip_cockpit_1(\?|$)/, { timeout: 15000 });
      expect(documents, 'a query-only change must not reload the document').toHaveLength(0);
    }
  });

  test('APP-GROUP-019: inside a trip the site header is replaced by the trip bar, which leads back to My Trips', async ({ page }) => {
    await boot(page, '/user/trips/trip_focus_1', () => mockTrip(page, 'trip_focus_1'));

    const bar = page.getByTestId('trip-workspace-bar');
    await expect(bar).toBeVisible({ timeout: 20000 });
    await expect(page.getByRole('navigation', { name: 'Main' })).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Tour Packages' })).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Become a Partner' })).toHaveCount(0);
    await expect(page.getByTestId('nav-profile-trigger')).toHaveCount(1);

    await bar.getByTestId('back-to-trips-link').click();
    await expect(page).toHaveURL('http://localhost:3000/user/trips', { timeout: 15000 });
    await expect(page.getByRole('heading', { name: 'My Trips', level: 1 })).toBeVisible({ timeout: 15000 });
    await expect(page.locator('header').first()).toBeVisible();
    await expect(page.getByTestId('trip-workspace-bar')).toHaveCount(0);
  });

  test('APP-GROUP-021: on mobile the trip tools are scrollable tabs, not a hidden side menu', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'Desktop keeps the left sidebar');
    await boot(page, '/user/trips/trip_tabs_1', () => mockTrip(page, 'trip_tabs_1'));

    const tabs = page.getByRole('navigation', { name: 'Trip tools' });
    await expect(tabs).toBeVisible({ timeout: 20000 });
    await expect(page.getByTestId('trip-bar-title')).toHaveText('Test Peer Trip');
    await expect(page.getByRole('link', { name: 'Back to My Trips' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Open trip tools menu' })).toHaveCount(0);
    await expect(page.getByTestId('mobile-bottom-nav')).toHaveCount(0);
    await expect(page.getByTestId('public-bottom-nav')).toHaveCount(0);
    await expect(tabs.getByTestId('trip-tab-map')).toHaveAttribute('aria-current', 'page');

    const scrolls = await tabs.evaluate((el) => getComputedStyle(el).overflowX);
    expect(scrolls).toBe('auto');

    const lastTab = tabs.getByRole('button').last();
    await lastTab.scrollIntoViewIfNeeded();
    await lastTab.click();
    await expect(page).toHaveURL(/view=features/, { timeout: 15000 });
    await expect(lastTab).toHaveAttribute('aria-current', 'page');
    await expect(tabs.getByTestId('trip-tab-map')).not.toHaveAttribute('aria-current', 'page');
  });

  test('APP-GROUP-020: the trip bar stays while a trip tool is open, and its account menu still reaches My Trips', async ({ page }) => {
    await boot(page, '/user/trips/trip_focus_2?view=features', () => mockTrip(page, 'trip_focus_2'));
    await expect(page.getByTestId('trip-workspace-bar')).toBeVisible({ timeout: 20000 });
    await goViaAccountMenu(page, '/user/trips');
    await expect(page).toHaveURL('http://localhost:3000/user/trips', { timeout: 15000 });
  });
});
