import { test, expect, type Page } from '@playwright/test';

// ---------------------------------------------------------------------------
// Admin Users Control-Center flows (/admin/users)
//
// Self-contained: the backend API is mocked with page.route. The mock applies
// search, filters and 20-per-page pagination server-side, like the real API.
// ---------------------------------------------------------------------------

const ADMIN_USER = {
  user_id: 'usr_admin_123',
  name: 'Admin One',
  email: 'admin@mygrouptrip.in',
  phone: '+919876000001',
  role: 'ADMIN',
  account_status: 'ACTIVE',
  picture: '',
  city: 'Mumbai',
  created_at: '2024-10-01T10:00:00.000Z',
};

function makeSession(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    session_id: `sess_${Math.random().toString(36).slice(2)}`,
    device_type: 'desktop',
    os: 'macOS',
    browser: 'Chrome',
    source: 'instagram',
    medium: 'social',
    landing_page: '/',
    created_at: '2025-06-01T09:00:00.000Z',
    last_active_at: '2025-06-01T09:05:00.000Z',
    ...overrides,
  };
}

function makeLogin(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    method: 'password',
    is_signup: false,
    client: 'web',
    platform: 'web',
    google_client: null as string | null,
    os: 'macOS',
    device_model: null as string | null,
    browser: 'Chrome',
    app_version: null as string | null,
    created_at: '2026-10-14T08:30:00.000Z',
    ...overrides,
  };
}

function makeUser(id: string, overrides: Partial<Record<string, unknown>> = {}) {
  return {
    user_id: id,
    name: id,
    email: `${id}@test.mygrouptrip.in`,
    phone: null as string | null,
    phone_verified_at: null as string | null,
    role: 'user',
    auth_provider: 'email',
    account_status: 'ACTIVE',
    picture: '',
    city: 'Delhi',
    created_at: '2025-01-15T10:00:00.000Z',
    user_attribution: { first_source: 'instagram', first_medium: 'social', first_campaign: 'summer' },
    analytics_sessions: [makeSession()],
    login_events: [] as ReturnType<typeof makeLogin>[],
    deletion_scheduled_at: null,
    deletion_requested_at: null,
    deletion_reason: null,
    deleted_at: null,
    ...overrides,
  };
}

const ALICE = makeUser('usr_alice', {
  name: 'Alice Anderson',
  city: 'Mumbai',
  phone: '+919999000001',
  phone_verified_at: '2025-01-15T10:00:00.000Z',
  auth_provider: 'phone',
  login_events: [
    makeLogin({ method: 'google', client: 'app', platform: 'android', google_client: 'native_app', os: 'Android 14', device_model: 'Samsung SM-S918B', browser: 'App v2.4.0', app_version: '2.4.0', created_at: '2026-10-14T08:30:00.000Z' }),
    makeLogin({ method: 'phone_otp', client: 'app', platform: 'android', is_signup: true, os: 'Android 14', device_model: 'Samsung SM-S918B', created_at: '2026-01-15T10:00:00.000Z' }),
  ],
});
const BOB = makeUser('usr_bob', {
  name: 'Bob Smith',
  city: 'Bangalore',
  phone: '+919999000002',
  account_status: 'PENDING_DELETION',
  deletion_reason: 'No longer needed',
  deletion_requested_at: '2026-08-01T10:00:00.000Z',
  deletion_scheduled_at: '2026-10-01T10:00:00.000Z',
  analytics_sessions: [makeSession({ device_type: 'mobile', os: 'iOS 17.5 • iPhone15,2', browser: 'App v2.4.0', source: 'google' })],
});
const CAROL = makeUser('usr_carol', {
  name: 'Carol Diaz',
  email: 'deleted_usr_carol@deleted.mygrouptrip.local',
  auth_provider: 'google',
  account_status: 'DELETED',
  deleted_at: '2026-07-01T10:00:00.000Z',
  analytics_sessions: [],
  login_events: [makeLogin({ method: 'google', client: 'web', platform: 'web', google_client: 'web', is_signup: true })],
});

type MockUser = ReturnType<typeof makeUser>;

interface UsersMockState {
  users: MockUser[];
  listRequests: number;
  lastParams: URLSearchParams | null;
  deletedIds: string[];
}

function applyFilters(users: MockUser[], p: URLSearchParams) {
  const status = (p.get('status') || '').toUpperCase();
  const search = (p.get('search') || '').toLowerCase();
  const digits = search.replace(/\D/g, '');
  return users.filter((u) => {
    if (status && u.account_status !== status) return false;
    if (p.get('signup') && u.auth_provider !== p.get('signup')) return false;
    const mobile = p.get('mobile');
    if (mobile === 'with' && !u.phone) return false;
    if (mobile === 'verified' && !(u.phone && u.phone_verified_at)) return false;
    if (mobile === 'unverified' && !(u.phone && !u.phone_verified_at)) return false;
    if (mobile === 'none' && u.phone) return false;
    if (p.get('device') && !u.analytics_sessions.some((s) => s.device_type === p.get('device'))) return false;
    const login = p.get('login');
    const via = p.get('via');
    if ((login || via) && !u.login_events.some((e) => (!login || e.method === login) && (!via || e.client === via))) return false;
    if (p.get('os') && !seenOn(u, p.get('os')!)) return false;
    if (p.get('brand') && !mockDevices(u).some((d) => d.brand?.toLowerCase() === p.get('brand')!.toLowerCase())) return false;
    if (search) {
      const hit =
        u.name.toLowerCase().includes(search) ||
        String(u.email).toLowerCase().includes(search) ||
        (digits.length >= 4 && String(u.phone || '').includes(digits));
      if (!hit) return false;
    }
    return true;
  });
}

function splitOs(os: string | null | undefined) {
  const [base, ...rest] = String(os || '').split(' • ');
  return { os: base || null, model: rest.join(' • ') || null };
}

function brandOf(model: string | null | undefined) {
  const m = String(model || '');
  if (/^iphone|^ipad/i.test(m)) return { brand: 'Apple', model: m };
  const [first, ...rest] = m.split(' ');
  return rest.length ? { brand: first, model: rest.join(' ') } : { brand: null, model: m || null };
}

function mockDevices(u: MockUser) {
  const fromEvents = u.login_events.map((e) => ({
    ...brandOf(e.device_model), os: e.os, kind: e.client, device_type: e.client === 'app' ? 'mobile' : 'desktop',
    browser: e.browser, app_version: e.app_version, last_seen: e.created_at,
  }));
  const fromSessions = u.analytics_sessions.map((x) => {
    const { os, model } = splitOs(x.os);
    return { ...brandOf(model), os, kind: /user/i.test(x.browser) ? 'app' : 'web', device_type: x.device_type, browser: x.browser, app_version: null, last_seen: x.last_active_at };
  });
  const seen = new Set<string>();
  return [...fromEvents, ...fromSessions].filter((d) => {
    const key = `${d.kind}|${d.model}|${String(d.os).split(' ')[0]}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

const seenOn = (u: MockUser, prefix: string) =>
  [...u.login_events.map((e) => e.os), ...u.analytics_sessions.map((x) => x.os)].some((os) => String(os || '').toLowerCase().startsWith(prefix));

async function mockBackend(page: Page, state: UsersMockState) {
  // Fallback for ANY other API call. Registered FIRST so specific handlers win;
  // the app's global 401 interceptor would otherwise redirect to /login.
  await page.route('**/api/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '{}' }));
  await page.route('**/api/business/memberships/my**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await page.route('**/api/notifications**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await page.route('**/api/notifications/unread-count**', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ count: 0 }) }),
  );
  await page.route('**/api/auth/me', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ user: ADMIN_USER, permissions: ['USER', 'ADMIN'] }) }),
  );

  await page.route('**/api/admin/users**', async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (req.method() === 'DELETE') {
      const id = url.pathname.split('/api/admin/users/')[1];
      state.users = state.users.filter((u) => u.user_id !== id);
      state.deletedIds.push(id);
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true }) });
      return;
    }
    const profileId = url.pathname.match(/\/api\/admin\/users\/([^/]+)$/)?.[1];
    if (profileId) {
      const u = state.users.find((x) => x.user_id === decodeURIComponent(profileId));
      if (!u) {
        await route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ detail: 'User not found' }) });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          user: {
            ...u,
            email_verified: true,
            google_linked: false,
            gender: 'female',
            bio: 'Weekend trekker and chai lover',
            location: `${u.city}, India`,
            travel_style: ['Backpacking', 'Roadtrips'],
            last_login_at: '2026-10-14T08:30:00.000Z',
            host_profile: null,
          },
          stats: { trips_led: 2, trips_joined: 5, bookings: 1, posts: 7, photos: 12, messages: 140 },
          login_events: u.login_events,
          devices: mockDevices(u),
          login_summary: u.login_events.map((e) => ({ method: e.method, client: e.client, count: 1, last_at: e.created_at })),
          recent_trips: [
            { trip_id: 'trip_goa', name: 'Goa Monsoon Escape', destination: 'Goa', travel_date: '2026-07-10', end_date: '2026-07-14', status: 'completed', cover_url: null, member_role: 'leader', joined_at: '2026-06-01T00:00:00.000Z' },
          ],
        }),
      });
      return;
    }
    state.listRequests += 1;
    state.lastParams = url.searchParams;
    const pageNo = Number(url.searchParams.get('page') || '1');
    const limit = Number(url.searchParams.get('limit') || '20');
    const filtered = applyFilters(state.users, url.searchParams);
    const count = (s: string) => state.users.filter((u) => u.account_status === s).length;
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        users: filtered
          .slice((pageNo - 1) * limit, pageNo * limit)
          .map((u) => ({ ...u, login_events: u.login_events.slice(0, 1), device: mockDevices(u)[0] || null })),
        total: filtered.length,
        page: pageNo,
        limit,
        pages: Math.ceil(filtered.length / limit),
        summary: {
          all: state.users.length,
          active: count('ACTIVE'),
          pending_deletion: count('PENDING_DELETION'),
          deleted: count('DELETED'),
          with_mobile: state.users.filter((u) => u.phone).length,
          verified_mobile: state.users.filter((u) => u.phone && u.phone_verified_at).length,
          google_linked: 2,
          google_app: state.users.filter((u) => u.login_events.some((e) => e.method === 'google' && e.client === 'app')).length,
          google_web: state.users.filter((u) => u.login_events.some((e) => e.method === 'google' && e.client === 'web')).length,
          android_users: state.users.filter((u) => seenOn(u, 'android')).length,
          ios_users: state.users.filter((u) => seenOn(u, 'ios')).length,
          brands: [
            { brand: 'Samsung', users: 1 },
            { brand: 'Apple', users: 1 },
          ],
        },
      }),
    });
  });
}

const newState = (users: MockUser[] = [ALICE, BOB, CAROL]): UsersMockState => ({
  users: users.map((u) => ({ ...u })),
  listRequests: 0,
  lastParams: null,
  deletedIds: [],
});

async function gotoAdminUsers(page: Page, state: UsersMockState, firstName = 'Alice Anderson') {
  await page.addInitScript((token) => {
    localStorage.setItem('mgt_token', token);
    localStorage.setItem('mgt_active_mode', 'ADMIN');
  }, 'mock-admin-token');
  await mockBackend(page, state);
  await page.goto('/admin/users');
  await expect(page.getByRole('heading', { name: 'Users' })).toBeVisible();
  await expect(page.getByText(firstName, { exact: true })).toBeVisible({ timeout: 15000 });
}

const totalCard = (page: Page) => page.getByRole('button', { name: /Total users/ });

test.describe('Admin Users Control Center (ADMIN-USERS)', () => {
  test.use({ viewport: { width: 1366, height: 900 } });

  test('ADMIN-USERS-001: directory renders rows, status badges, totals and the page counter', async ({ page }) => {
    await gotoAdminUsers(page, newState());

    await expect(page.getByText('Bob Smith')).toBeVisible();
    await expect(page.getByText('Carol Diaz')).toBeVisible();
    await expect(page.locator('tr', { hasText: 'Alice Anderson' }).getByText('🟢 ACTIVE', { exact: true })).toBeVisible();
    await expect(page.locator('tr', { hasText: 'Bob Smith' }).getByText('🟠 PENDING DELETION', { exact: true })).toBeVisible();
    await expect(page.locator('tr', { hasText: 'Carol Diaz' }).getByText('⚫ DELETED', { exact: true })).toBeVisible();

    // Sign-up method + verified mobile badge
    const alice = page.locator('tr', { hasText: 'Alice Anderson' });
    await expect(alice.getByText('Mobile', { exact: true })).toBeVisible();
    await expect(alice.getByLabel('verified')).toBeVisible();
    await expect(page.locator('tr', { hasText: 'Carol Diaz' }).getByText('No mobile')).toBeVisible();

    await expect(totalCard(page)).toContainText('3');
    await expect(page.getByRole('button', { name: /With mobile/ })).toContainText('1 verified');
    await expect(page.getByText(/Showing\s*1–3\s*of\s*3\s*users/)).toBeVisible();
  });

  test('ADMIN-USERS-002: action buttons are icon-only with tooltips', async ({ page }) => {
    await gotoAdminUsers(page, newState());

    const actionsCell = page.locator('tr', { hasText: 'Alice Anderson' }).locator('td').last();
    await expect(actionsCell.locator('button')).toHaveCount(3);
    for (const title of ['View Profile', 'Block User', 'Permanently delete this user account']) {
      const btn = actionsCell.locator(`button[title="${title}"]`);
      await expect(btn).toBeVisible();
      await expect(btn).toHaveText('');
      await expect(btn.locator('svg')).toBeVisible();
    }
  });

  test('ADMIN-USERS-003: View Profile opens modal with user & acquisition details', async ({ page }) => {
    await gotoAdminUsers(page, newState());

    await page.locator('tr', { hasText: 'Alice Anderson' }).locator('button[title="View Profile"]').click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('heading', { name: 'User Profile & Acquisition Details' })).toBeVisible();
    await expect(dialog.getByText('Alice Anderson')).toBeVisible();
    await expect(dialog.getByText('alice@test.mygrouptrip.in')).toBeVisible();
    await expect(dialog.getByText('+919999000001')).toBeVisible();
    await expect(dialog.getByText('Role: user')).toBeVisible();
    await expect(dialog.getByText('instagram')).toBeVisible();

    // Full profile loaded from GET /admin/users/:id
    await expect(dialog.getByText('Weekend trekker and chai lover')).toBeVisible();
    await expect(dialog.getByText('Mumbai, India')).toBeVisible();
    await expect(dialog.getByText('Backpacking')).toBeVisible();
    await expect(dialog.getByText('Mobile number', { exact: true })).toBeVisible();
    await expect(dialog.getByText('Trips joined')).toBeVisible();
    await expect(dialog.getByText('140')).toBeVisible();
    await expect(dialog.getByText('Goa Monsoon Escape')).toBeVisible();
    await expect(dialog.getByText('Verified')).toHaveCount(2);

    await dialog.getByRole('button', { name: 'Close Details' }).click();
    await expect(dialog).not.toBeVisible();
  });

  test('ADMIN-USERS-004: Block/Unblock toggles the row state', async ({ page }) => {
    await gotoAdminUsers(page, newState());

    const aliceRow = page.locator('tr', { hasText: 'Alice Anderson' });
    await aliceRow.locator('button[title="Block User"]').click();
    await expect(page.getByText('User Alice Anderson blocked')).toBeVisible();
    await expect(aliceRow.getByText('🔴 BLOCKED', { exact: true })).toBeVisible();

    await aliceRow.locator('button[title="Unblock User"]').click();
    await expect(page.getByText('User Alice Anderson unblocked successfully')).toBeVisible();
    await expect(aliceRow.getByText('🟢 ACTIVE', { exact: true })).toBeVisible();
  });

  test('ADMIN-USERS-005: status filters are applied by the server', async ({ page }) => {
    const state = newState();
    await gotoAdminUsers(page, state);

    await page.getByRole('button', { name: 'Pending Deletion', exact: true }).click();
    await expect(page.getByText('Bob Smith')).toBeVisible();
    await expect(page.getByText('Alice Anderson')).not.toBeVisible();
    expect(state.lastParams?.get('status')).toBe('pending_deletion');

    await page.getByRole('button', { name: 'Deleted', exact: true }).click();
    await expect(page.getByText('Carol Diaz')).toBeVisible();
    await expect(page.getByText('Bob Smith')).not.toBeVisible();

    await page.getByRole('button', { name: 'All Users', exact: true }).click();
    await expect(page.getByText(/Showing\s*1–3\s*of\s*3\s*users/)).toBeVisible();
    expect(state.lastParams?.get('status')).toBeNull();
  });

  test('ADMIN-USERS-006: search is sent to the server (debounced) and matches phone digits', async ({ page }) => {
    const state = newState();
    await gotoAdminUsers(page, state);

    const search = page.getByPlaceholder('Search by name, email, or phone...');
    await search.fill('bob');
    await expect(page.getByText('Alice Anderson')).not.toBeVisible();
    await expect(page.getByText('Bob Smith')).toBeVisible();
    expect(state.lastParams?.get('search')).toBe('bob');

    await search.fill('+91 99990 00001');
    await expect(page.getByText('Alice Anderson')).toBeVisible();
    await expect(page.getByText('Bob Smith')).not.toBeVisible();
  });

  test('ADMIN-USERS-007: delete flow opens confirmation, cancel is safe, confirm calls DELETE API', async ({ page }) => {
    const state = newState();
    await gotoAdminUsers(page, state);

    const bobRow = page.locator('tr', { hasText: 'Bob Smith' });
    await expect(bobRow.locator('button[title="Deletion Details"]')).toBeVisible();
    const deleteBtn = bobRow.locator('button[title="Delete user"]');

    await deleteBtn.click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('heading', { name: 'Permanently Delete User Account?' })).toBeVisible();
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    await expect(dialog).not.toBeVisible();
    expect(state.deletedIds).toHaveLength(0);

    await deleteBtn.click();
    await dialog.getByRole('button', { name: 'Permanently Delete User' }).click();
    await expect(page.getByText('User "Bob Smith" deleted successfully')).toBeVisible();
    await expect(page.getByText('Bob Smith', { exact: true })).not.toBeVisible();
    await expect(page.getByText(/Showing\s*1–2\s*of\s*2\s*users/)).toBeVisible();
    expect(state.deletedIds).toContain('usr_bob');
  });

  test('ADMIN-USERS-008: deleted accounts show a deactivated notice and no action buttons', async ({ page }) => {
    await gotoAdminUsers(page, newState());

    const carolRow = page.locator('tr', { hasText: 'Carol Diaz' });
    await expect(carolRow.getByText('Account Deactivated')).toBeVisible();
    await expect(carolRow.locator('td').last().locator('button')).toHaveCount(0);
    await expect(carolRow.getByText(/Anonymized/)).toBeVisible();
  });

  test('ADMIN-USERS-009: Reload refetches the directory from the API', async ({ page }) => {
    const state = newState();
    await gotoAdminUsers(page, state);
    const initial = state.listRequests;

    await page.getByRole('button', { name: /Reload Users/i }).click();
    await expect.poll(() => state.listRequests).toBeGreaterThan(initial);
  });

  test('ADMIN-USERS-010: paginates 20 users per page with numbered pages', async ({ page }) => {
    const many = Array.from({ length: 45 }, (_, i) => makeUser(`usr_${String(i + 1).padStart(2, '0')}`, { name: `Traveller ${String(i + 1).padStart(2, '0')}` }));
    const state = newState(many);
    await gotoAdminUsers(page, state, 'Traveller 01');

    await expect(page.locator('tbody tr')).toHaveCount(20);
    await expect(page.getByText(/Showing\s*1–20\s*of\s*45\s*users/)).toBeVisible();
    expect(state.lastParams?.get('limit')).toBe('20');

    await page.getByRole('button', { name: 'Next page' }).click();
    await expect(page.getByText('Traveller 21', { exact: true })).toBeVisible();
    await expect(page.getByText(/Showing\s*21–40\s*of\s*45\s*users/)).toBeVisible();

    await page.getByRole('button', { name: '3', exact: true }).click();
    await expect(page.locator('tbody tr')).toHaveCount(5);
    await expect(page.getByText(/Showing\s*41–45\s*of\s*45\s*users/)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Next page' })).toBeDisabled();

    // Changing a filter returns to page 1
    await page.getByRole('button', { name: 'Active', exact: true }).click();
    await expect(page.getByText(/Showing\s*1–20\s*of\s*45\s*users/)).toBeVisible();
    expect(state.lastParams?.get('page')).toBe('1');
  });

  test('ADMIN-USERS-011: sign-up, mobile and device filters, total-card shortcuts and clear filters', async ({ page }) => {
    const state = newState();
    await gotoAdminUsers(page, state);

    await page.getByLabel('Mobile number').selectOption('verified');
    await expect(page.getByText('Bob Smith')).not.toBeVisible();
    await expect(page.getByText('Alice Anderson')).toBeVisible();
    expect(state.lastParams?.get('mobile')).toBe('verified');

    await page.getByLabel('Mobile number').selectOption('all');
    await page.getByLabel('Sign-up method').selectOption('google');
    await expect(page.getByText('Carol Diaz')).toBeVisible();
    await expect(page.getByText('Alice Anderson')).not.toBeVisible();

    await page.getByRole('button', { name: 'Clear filters' }).click();
    await expect(page.getByText(/Showing\s*1–3\s*of\s*3\s*users/)).toBeVisible();

    await page.getByRole('button', { name: /With mobile/ }).click();
    await expect(page.getByText('Carol Diaz')).not.toBeVisible();
    expect(state.lastParams?.get('mobile')).toBe('with');

    await page.getByLabel('Device').selectOption('mobile');
    await expect(page.getByText('Bob Smith')).toBeVisible();
    await expect(page.getByText('Alice Anderson')).not.toBeVisible();

    await totalCard(page).click();
    await expect(page.getByText(/Showing\s*1–3\s*of\s*3\s*users/)).toBeVisible();
  });

  test('ADMIN-USERS-014: shows last login (Google, app or web) and filters by login method and source', async ({ page }) => {
    const state = newState();
    await gotoAdminUsers(page, state);

    const aliceLogin = page.locator('tr', { hasText: 'Alice Anderson' }).getByTestId('last-login');
    await expect(aliceLogin).toContainText('Google');
    await expect(aliceLogin).toContainText('Android app');
    await expect(page.locator('tr', { hasText: 'Carol Diaz' }).getByTestId('last-login')).toContainText('Web');
    await expect(page.locator('tr', { hasText: 'Bob Smith' }).getByText('Not tracked yet')).toBeVisible();

    const googleCard = page.getByRole('button', { name: /Google sign-in/ });
    await expect(googleCard).toContainText('1 via app · 1 via web');

    await page.getByLabel('Login method').selectOption('google');
    await page.getByLabel('Logged in from').selectOption('app');
    await expect(page.getByText('Carol Diaz')).not.toBeVisible();
    await expect(page.getByText('Bob Smith')).not.toBeVisible();
    await expect(page.getByText('Alice Anderson')).toBeVisible();
    expect(state.lastParams?.get('login')).toBe('google');
    expect(state.lastParams?.get('via')).toBe('app');

    await page.getByLabel('Logged in from').selectOption('web');
    await expect(page.getByText('Carol Diaz')).toBeVisible();
    await expect(page.getByText('Alice Anderson')).not.toBeVisible();

    await page.getByRole('button', { name: 'Clear filters' }).click();
    await expect(page.getByText(/Showing\s*1–3\s*of\s*3\s*users/)).toBeVisible();
    expect(state.lastParams?.get('login')).toBeNull();

    await googleCard.click();
    await expect(page.getByText('Bob Smith')).not.toBeVisible();
    expect(state.lastParams?.get('login')).toBe('google');
  });

  test('ADMIN-USERS-015: profile shows sign-in history with app/web and Google client', async ({ page }) => {
    const dave = makeUser('usr_dave', { name: 'Dave Untracked' });
    await gotoAdminUsers(page, newState([ALICE, BOB, CAROL, dave]));

    await page.locator('tr', { hasText: 'Alice Anderson' }).locator('button[title="View Profile"]').click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByText('Sign-in history (2)')).toBeVisible();
    const events = dialog.getByTestId('login-event');
    await expect(events).toHaveCount(2);
    await expect(events.nth(0)).toContainText('Google');
    await expect(events.nth(0)).toContainText('Android app');
    await expect(events.nth(0)).toContainText('Google app client');
    await expect(events.nth(1)).toContainText('Mobile OTP');
    await expect(events.nth(1)).toContainText('Sign-up');
    await expect(dialog.getByTestId('login-summary')).toContainText('Google · App');
    await dialog.getByRole('button', { name: 'Close Details' }).click();

    await expect(dialog).not.toBeVisible();
    await page.locator('tr', { hasText: 'Dave Untracked' }).locator('button[title="View Profile"]').click();
    await expect(page.getByRole('dialog').getByText(/No sign-ins recorded yet/)).toBeVisible();
  });

  test('ADMIN-USERS-016: shows phone model and OS, filters by OS, and lists devices in the profile', async ({ page }) => {
    const state = newState();
    await gotoAdminUsers(page, state);

    const alice = page.locator('tr', { hasText: 'Alice Anderson' });
    await expect(alice.getByTestId('device-name')).toHaveText('Samsung SM-S918B');
    await expect(alice).toContainText('Android 14');
    const bob = page.locator('tr', { hasText: 'Bob Smith' });
    await expect(bob.getByTestId('device-name')).toHaveText('Apple iPhone15,2');
    await expect(bob).toContainText('iOS 17.5');

    const androidCard = page.getByRole('button', { name: /Android users/ });
    await expect(androidCard).toContainText('1');
    await expect(androidCard).toContainText('1 on iOS');

    await page.getByLabel('Operating system').selectOption('ios');
    await expect(page.getByText('Alice Anderson')).not.toBeVisible();
    await expect(page.getByText('Bob Smith')).toBeVisible();
    expect(state.lastParams?.get('os')).toBe('ios');

    await page.getByRole('button', { name: 'Clear filters' }).click();
    await page.getByLabel('Phone company').selectOption('Samsung');
    await expect(page.getByText('Bob Smith')).not.toBeVisible();
    await expect(page.getByText('Alice Anderson')).toBeVisible();
    expect(state.lastParams?.get('brand')).toBe('Samsung');
    await expect(page.getByLabel('Phone company').locator('option')).toHaveText(['Any company', 'Samsung (1)', 'Apple (1)']);

    await page.getByRole('button', { name: 'Clear filters' }).click();
    await androidCard.click();
    await expect(page.getByText('Bob Smith')).not.toBeVisible();
    expect(state.lastParams?.get('os')).toBe('android');

    await page.locator('tr', { hasText: 'Alice Anderson' }).locator('button[title="View Profile"]').click();
    const dialog = page.getByRole('dialog');
    const devices = dialog.getByTestId('user-device');
    await expect(devices.first()).toContainText('Samsung SM-S918B');
    await expect(devices.first().getByTestId('device-brand')).toHaveText('Samsung');
    await expect(devices.first()).toContainText('Android 14');
    await expect(devices.first()).toContainText('App');
    await expect(dialog.getByTestId('login-event').first()).toContainText('Samsung SM-S918B');
  });
});

test.describe('Admin Users on a phone (ADMIN-USERS-MOBILE)', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('ADMIN-USERS-012: renders user cards instead of the wide table', async ({ page }) => {
    await gotoAdminUsers(page, newState());

    await expect(page.locator('table')).toHaveCount(0);
    await expect(page.getByTestId('user-card')).toHaveCount(3);
    const aliceCard = page.getByTestId('user-card').filter({ hasText: 'Alice Anderson' });
    await expect(aliceCard.getByText('+919999000001')).toBeVisible();
    await expect(aliceCard.locator('button[title="View Profile"]')).toBeVisible();
    await expect(aliceCard.getByTestId('device-name')).toHaveText('Samsung SM-S918B');
    await expect(aliceCard.getByTestId('device-detail')).toContainText('Android 14');
    await expect(page.getByText(/Showing\s*1–3\s*of\s*3\s*users/)).toBeVisible();

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(1);
  });

  test('ADMIN-USERS-013: View Profile fits the phone screen and shows the full profile', async ({ page }) => {
    await gotoAdminUsers(page, newState());

    await page.getByTestId('user-card').filter({ hasText: 'Alice Anderson' }).locator('button[title="View Profile"]').click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByText('Weekend trekker and chai lover')).toBeVisible();
    const box = await dialog.boundingBox();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(390);
  });
});
