import { test, expect, type Page } from '@playwright/test';

const members = [
  { user_id: 'usr_super', name: 'Super One', email: 'super@mygrouptrip.in', admin_role: 'SUPER_ADMIN', role_id: null, last_login_at: null },
  { user_id: 'usr_ops', name: 'Ops Admin', email: 'ops@mygrouptrip.in', admin_role: 'ADMIN', role_id: null, last_login_at: null },
];

type Me = Record<string, unknown>;

async function mockAdmin(page: Page, me: Me) {
  const calls: { method: string; path: string; body: unknown }[] = [];
  const roles: Record<string, unknown>[] = [];
  await page.addInitScript(() => localStorage.setItem('mgt_token', 'team-admin'));
  await page.route('**/api/**', async route => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    const body = request.postDataJSON?.() ?? null;
    calls.push({ method: request.method(), path, body });
    if (path.endsWith('/auth/me')) {
      return route.fulfill({ json: { user_id: 'usr_super', role: 'ADMIN', name: 'Super One', account_status: 'ACTIVE', ...me } });
    }
    if (path.endsWith('/admin/team/candidates')) {
      return route.fulfill({ json: { users: [
        { user_id: 'usr_new', name: 'Neha Verma', email: 'neha@example.com', eligible: true, reason: null },
        { user_id: 'usr_agency', name: 'Agency Owner', email: 'owner@agency.in', is_partner: true, eligible: true, reason: null },
        { user_id: 'usr_paused', name: 'Paused User', email: 'paused@example.com', eligible: false, reason: 'Only active accounts can be given admin access.' },
      ] } });
    }
    if (path.endsWith('/admin/team/roles')) {
      if (request.method() === 'POST') {
        const role = { role_id: 'role_fin', description: '', member_count: 0, ...body };
        roles.push(role);
        return route.fulfill({ json: { role } });
      }
      return route.fulfill({ json: { roles } });
    }
    if (/\/admin\/team\/usr_\w+$/.test(path) && request.method() === 'PUT') {
      return route.fulfill({ json: { member: { user_id: path.split('/').pop(), name: 'Someone', ...body } } });
    }
    if (path.endsWith('/admin/team')) return route.fulfill({ json: { members } });
    return route.fulfill({ json: [] });
  });
  return calls;
}

async function openNav(page: Page) {
  const menu = page.getByRole('button', { name: 'Open navigation menu' });
  if (await menu.isVisible()) await menu.click();
}

test('Super Admins can find a user and add them to the admin team', async ({ page }) => {
  const calls = await mockAdmin(page, { admin_role: 'SUPER_ADMIN' });
  page.on('dialog', () => { throw new Error('Team & Roles must not use browser pop-ups'); });
  await page.goto('/admin/team');

  await expect(page.getByRole('heading', { name: 'Team & Roles' })).toBeVisible();
  await expect(page.getByText('Ops Admin')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Remove Super One' })).toBeDisabled();

  await page.getByLabel('Search users to add as admin').fill('neha');
  await expect(page.getByText('Neha Verma')).toBeVisible();
  await expect(page.getByText('PARTNER', { exact: true })).toBeVisible();
  await expect(page.getByText('Only active accounts can be given admin access.')).toBeVisible();
  await page.getByRole('button', { name: 'Add', exact: true }).first().click();

  const confirmDialog = page.getByRole('alertdialog');
  await expect(confirmDialog).toContainText('Neha Verma will be able to open the Control Center as Admin.');
  expect(calls.some(c => c.method === 'PUT')).toBe(false);
  await confirmDialog.getByRole('button', { name: 'Give access' }).click();
  await expect(confirmDialog).toBeHidden();

  await expect.poll(() => calls.find(c => c.method === 'PUT')?.body).toEqual({ admin_role: 'ADMIN' });
  expect(calls.find(c => c.method === 'PUT')?.path).toMatch(/\/admin\/team\/usr_new$/);

  await openNav(page);
  await expect(page.getByRole('link', { name: 'Team & Roles' }).last()).toBeVisible();
});

test('Super Admins can create a role and give it to an admin', async ({ page }) => {
  const calls = await mockAdmin(page, { admin_role: 'SUPER_ADMIN' });
  await page.goto('/admin/team');
  const cookies = page.getByRole('button', { name: 'Reject optional', exact: true });
  await expect(cookies).toBeVisible();
  await cookies.click();

  await page.getByRole('button', { name: 'Create role' }).first().click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('button', { name: 'Create role' })).toBeDisabled();
  await dialog.getByLabel('Role name').fill('Finance');
  await dialog.getByRole('checkbox', { name: 'Audit logs' }).click();
  await dialog.getByRole('checkbox', { name: 'Payments & payouts' }).click();
  await dialog.getByRole('button', { name: 'Create role' }).click();

  await expect.poll(() => calls.find(c => c.method === 'POST')?.body).toEqual({
    name: 'Finance',
    description: '',
    permissions: ['FINANCE', 'AUDIT_LOGS'],
  });
  await expect(dialog).toBeHidden();
  const card = page.getByTestId('custom-role-card');
  await expect(card).toContainText('Finance');
  await expect(card).toContainText('Payments & payouts');

  await page.getByRole('combobox', { name: 'Admin role' }).last().click();
  await page.getByRole('option', { name: 'Finance' }).click();
  const confirmDialog = page.getByRole('alertdialog');
  await expect(confirmDialog).toContainText('from Admin to Finance');
  await expect(confirmDialog).toContainText('Payments & payouts');
  await expect(confirmDialog).toContainText('Audit logs');
  await confirmDialog.getByRole('button', { name: 'Cancel' }).click();
  await expect(confirmDialog).toBeHidden();
  expect(calls.some(c => c.method === 'PUT')).toBe(false);

  await page.getByRole('combobox', { name: 'Admin role' }).last().click();
  await page.getByRole('option', { name: 'Finance' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Change role' }).click();
  await expect.poll(() => calls.find(c => c.method === 'PUT')?.body).toEqual({ admin_role: 'CUSTOM', role_id: 'role_fin' });
  expect(calls.find(c => c.method === 'PUT')?.path).toMatch(/\/admin\/team\/usr_ops$/);
});

test('regular admins do not see or load team management', async ({ page }) => {
  const calls = await mockAdmin(page, { admin_role: 'ADMIN' });
  await page.goto('/admin/team');

  await expect(page.getByText('Only Super Admins can manage the admin team')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Team & Roles' })).toHaveCount(0);
  expect(calls.some(c => c.path.includes('/admin/team'))).toBe(false);
});

test('partners with an admin role keep the public site and get an Admin portal link', async ({ page }) => {
  await mockAdmin(page, {
    role: 'host',
    host_profile: { host_id: 'host_own', status: 'draft' },
    admin_role: 'CUSTOM',
    admin_role_name: 'agency kyc review',
    admin_permissions: ['AGENCIES'],
  });
  await page.goto('/help');
  await expect(page).toHaveURL(/\/help$/);

  const adminLink = await openAdminPortalEntry(page);
  await expect(adminLink).toContainText('Admin portal');
  await expect(adminLink).toContainText('agency kyc review');
  await adminLink.click();

  await expect(page).toHaveURL(/\/admin\/agencies$/);
  await openNav(page);
  await expect(page.getByRole('navigation').last().getByRole('link', { name: /Travel Agencies/ })).toBeVisible();
  await expect(page.getByRole('navigation').last().getByRole('link', { name: 'Users' })).toHaveCount(0);
});

test('travellers without an admin role get no Admin portal link', async ({ page }) => {
  await mockAdmin(page, { role: 'user', admin_role: null });
  await page.goto('/help');
  const adminLink = await openAdminPortalEntry(page);
  await expect(adminLink).toHaveCount(0);
});

async function openAdminPortalEntry(page: Page) {
  const drawerToggle = page.getByRole('button', { name: 'Toggle navigation menu' });
  if (await page.getByTestId('nav-profile-trigger').isVisible()) {
    await page.getByTestId('nav-profile-trigger').click();
    await expect(page.getByTestId('nav-profile-menu')).toBeVisible();
    return page.getByTestId('nav-admin-portal');
  }
  await drawerToggle.click();
  await expect(page.getByTestId('public-mobile-drawer')).toBeVisible();
  return page.getByTestId('mobile-nav-admin-portal');
}

test('custom-role admins only see the sections their role allows', async ({ page }) => {
  await mockAdmin(page, { admin_role: 'CUSTOM', admin_role_name: 'Finance', admin_permissions: ['FINANCE', 'AUDIT_LOGS'] });
  await page.goto('/admin');

  await expect(page).toHaveURL(/\/admin\/payments$/);
  await openNav(page);
  const nav = page.getByRole('navigation').last();
  await expect(nav.getByRole('link', { name: 'Payments' })).toBeVisible();
  await expect(nav.getByRole('link', { name: 'Audit Logs' })).toBeVisible();
  await expect(nav.getByRole('link', { name: 'Users' })).toHaveCount(0);
  await expect(nav.getByRole('link', { name: 'Team & Roles' })).toHaveCount(0);

  await page.goto('/admin/users');
  await expect(page.getByTestId('admin-no-access')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Go to my sections' })).toHaveAttribute('href', '/admin/payments');
});
