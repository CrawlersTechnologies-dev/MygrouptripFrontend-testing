import { test, expect, type Page } from '@playwright/test';

// ---------------------------------------------------------------------------
// Admin Storage Cleanup (/admin/storage): unlinked images per storage folder.
// Backend is mocked with page.route, so no real storage objects are touched.
// ---------------------------------------------------------------------------

const ADMIN_USER = {
  user_id: 'usr_admin_123',
  name: 'Admin One',
  email: 'admin@mygrouptrip.in',
  role: 'ADMIN',
  account_status: 'ACTIVE',
  picture: '',
};

const PIXEL = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);

const FOLDERS = [
  { id: 'avatars', label: 'Profile photos', private: false, available: true },
  { id: 'trip-covers', label: 'Trip covers', private: false, available: true },
  { id: 'kyc', label: 'KYC documents', private: true, available: true },
  { id: 'chat', label: 'Chat images', private: true, available: false },
];

function image(key: string, size: number) {
  return { key, url: `https://cdn.test/${key}`, size, last_modified: '2026-10-01T10:00:00.000Z', owner_id: key.split('/')[1] };
}

interface StorageMockState {
  images: Record<string, ReturnType<typeof image>[]>;
  scans: string[];
  deleteRequests: Array<{ folder: string; keys: string[] }>;
}

function report(state: StorageMockState, folder: string) {
  const images = state.images[folder] || [];
  return {
    folder,
    available: true,
    total_images: images.length + 3,
    linked: 2,
    recent_skipped: 1,
    unlinked_count: images.length,
    unlinked_bytes: images.reduce((sum, i) => sum + i.size, 0),
    truncated: false,
    images,
  };
}

async function mockBackend(page: Page, state: StorageMockState) {
  await page.route('**/api/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '{}' }));
  await page.route('**/api/business/memberships/my**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await page.route('**/api/notifications**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await page.route('**/api/auth/me', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ user: ADMIN_USER, permissions: ['USER', 'ADMIN'] }) }),
  );
  await page.route('https://cdn.test/**', (route) => route.fulfill({ status: 200, contentType: 'image/png', body: PIXEL }));
  await page.route('**/api/admin/storage/folders', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ folders: FOLDERS }) }),
  );
  await page.route('**/api/admin/storage/unlinked?**', (route) => {
    const folder = new URL(route.request().url()).searchParams.get('folder')!;
    state.scans.push(folder);
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(report(state, folder)) });
  });
  await page.route('**/api/admin/storage/unlinked/delete', async (route) => {
    const body = route.request().postDataJSON() as { folder: string; keys: string[] };
    state.deleteRequests.push(body);
    state.images[body.folder] = (state.images[body.folder] || []).filter((i) => !body.keys.includes(i.key));
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ deleted: body.keys, skipped: [] }) });
  });
}

async function gotoStorage(page: Page, state: StorageMockState) {
  await page.addInitScript((token) => {
    localStorage.setItem('mgt_token', token);
    localStorage.setItem('mgt_active_mode', 'ADMIN');
  }, 'mock-admin-token');
  await mockBackend(page, state);
  await page.goto('/admin/storage');
  await page.getByRole('button', { name: 'Reject optional', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Storage Cleanup' })).toBeVisible({ timeout: 15000 });
}

const freshState = (): StorageMockState => ({
  images: {
    avatars: [image('avatars/usr_alice/Old1aaaa.webp', 2048), image('avatars/usr_gone/Left2bbb.webp', 1024)],
    'trip-covers': [image('trip-covers/trip_1/Cov3cccc.jpg', 512)],
    kyc: [],
  },
  scans: [],
  deleteRequests: [],
});

test.describe('Admin Storage Cleanup (ADMIN-STORAGE)', () => {
  test('ADMIN-STORAGE-001: folder picker scans the chosen folder and lists only its unlinked images', async ({ page }) => {
    const state = freshState();
    await gotoStorage(page, state);

    await expect(page.getByRole('heading', { name: 'Storage Cleanup', exact: true })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Profile photos' })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('tab', { name: 'Chat images' })).toBeDisabled();
    await expect(page.getByText('2 · 3.0 KB')).toBeVisible();
    await expect(page.getByText('Old1aaaa.webp')).toBeVisible();
    await expect(page.getByText('Owner: usr_gone')).toBeVisible();

    await page.getByRole('tab', { name: 'Trip covers' }).click();
    await expect(page.getByText('Cov3cccc.jpg')).toBeVisible();
    await expect(page.getByText('Old1aaaa.webp')).toHaveCount(0);
    expect(state.scans).toEqual(['avatars', 'trip-covers']);

    await page.getByRole('tab', { name: 'KYC documents' }).click();
    await expect(page.getByText('No unlinked images')).toBeVisible();
  });

  test('ADMIN-STORAGE-002: deletes only the selected images of the active folder after confirmation', async ({ page }) => {
    const state = freshState();
    await gotoStorage(page, state);

    await page.getByRole('button', { name: /Left2bbb\.webp/ }).click();
    const deleteBtn = page.getByRole('button', { name: 'Delete selected (1)' });
    await expect(deleteBtn).toBeEnabled();

    page.once('dialog', (d) => d.dismiss());
    await deleteBtn.click();
    expect(state.deleteRequests).toHaveLength(0);

    page.once('dialog', (d) => d.accept());
    await deleteBtn.click();
    await expect(page.getByText('Deleted 1 image(s).')).toBeVisible();
    expect(state.deleteRequests).toEqual([{ folder: 'avatars', keys: ['avatars/usr_gone/Left2bbb.webp'] }]);
    await expect(page.getByText('Left2bbb.webp')).toHaveCount(0);
    await expect(page.getByText('Old1aaaa.webp')).toBeVisible();
  });

  test('ADMIN-STORAGE-003: select all deletes every listed image, then shows the empty state', async ({ page }) => {
    const state = freshState();
    await gotoStorage(page, state);

    await page.getByText('Select all 2').click();
    page.once('dialog', (d) => d.accept());
    await page.getByRole('button', { name: 'Delete selected (2)' }).click();
    await expect(page.getByText('No unlinked images')).toBeVisible();
    expect(state.deleteRequests[0].keys).toHaveLength(2);
  });
});
