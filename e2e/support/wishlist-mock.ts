import type { Page, Request } from '@playwright/test';

/**
 * In-memory stand-in for /api/users/me/wishlist that follows the backend contract in
 * mygrouptrip_backend/src/modules/wishlist (the real server is exercised by
 * tests/integration/wishlist.integration.test.ts against a local database).
 * Each signed-in user has a separate list; requests without a bearer token or
 * session cookie get 401, exactly like authGuard.
 */
export type ItemType = 'TOUR' | 'TRIP';
export interface CatalogEntry { title: string; is_community?: boolean; price?: number | null; image?: string }
export type Catalog = Record<string, CatalogEntry>; // keyed by `${item_type}:${item_id}`

export interface WishlistMock {
  setUser(userId: string): void;
  seed(userId: string, items: Array<{ item_type: ItemType; item_id: string }>): void;
  failNextMerges(count: number): void;
  readonly merges: Array<{ authorization: string; items: Array<{ item_type: ItemType; item_id: string }> }>;
  readonly adds: Array<{ item_type: ItemType; item_id: string }>;
  readonly removes: string[];
  readonly unauthenticated: number;
  list(userId: string): string[];
}

function hasCredentials(request: Request, headers: Record<string, string>) {
  return Boolean(headers.authorization?.startsWith('Bearer ') || headers.cookie?.includes('access_token='));
}

export async function mockWishlist(page: Page, catalog: Catalog, initialUser = 'review_user'): Promise<WishlistMock> {
  let currentUser = initialUser;
  let mergeFailures = 0;
  const stores = new Map<string, Array<{ item_type: ItemType; item_id: string; saved_at: string }>>();
  const merges: WishlistMock['merges'] = [];
  const adds: WishlistMock['adds'] = [];
  const removes: string[] = [];
  const counters = { unauthenticated: 0 };

  const store = (userId: string) => {
    if (!stores.has(userId)) stores.set(userId, []);
    return stores.get(userId)!;
  };
  const entry = (row: { item_type: ItemType; item_id: string; saved_at: string }) => {
    const c = catalog[`${row.item_type}:${row.item_id}`];
    return {
      key: `${row.item_type.toLowerCase()}:${row.item_id}`,
      item_type: row.item_type,
      item_id: row.item_id,
      title: c?.title ?? row.item_id,
      image: c?.image ?? null,
      price: c?.price ?? null,
      is_community: Boolean(c?.is_community),
      saved_at: row.saved_at,
    };
  };
  const visible = (userId: string) => store(userId).filter((r) => catalog[`${r.item_type}:${r.item_id}`]).map(entry);
  const json = (status: number, body: unknown) => ({ status, contentType: 'application/json', body: JSON.stringify(body) });

  await page.route(/\/api\/users\/me\/wishlist(\/.*)?(\?.*)?$/, async (route) => {
    const request = route.request();
    const headers = await request.allHeaders();
    if (!hasCredentials(request, headers)) {
      counters.unauthenticated++;
      return route.fulfill(json(401, { detail: 'Not authenticated' }));
    }
    const path = new URL(request.url()).pathname.replace(/^.*\/api\/users\/me\/wishlist/, '');
    const method = request.method();
    const rows = store(currentUser);

    if (method === 'GET' && path === '') return route.fulfill(json(200, { items: visible(currentUser) }));

    if (method === 'POST' && path === '') {
      const body = request.postDataJSON() as { item_type: ItemType; item_id: string };
      adds.push(body);
      if (!catalog[`${body.item_type}:${body.item_id}`]) {
        return route.fulfill(json(404, { detail: 'This trip is no longer available to save.' }));
      }
      let row = rows.find((r) => r.item_type === body.item_type && r.item_id === body.item_id);
      if (!row) {
        row = { ...body, saved_at: new Date().toISOString() };
        rows.unshift(row);
      }
      return route.fulfill(json(201, { item: entry(row) }));
    }

    if (method === 'POST' && path === '/merge') {
      const body = request.postDataJSON() as { items: Array<{ item_type: ItemType; item_id: string }> };
      merges.push({ authorization: headers.authorization || '', items: body.items });
      if (mergeFailures > 0) {
        mergeFailures--;
        return route.fulfill(json(503, { detail: 'Service temporarily unavailable' }));
      }
      const accepted: typeof body.items = [];
      const rejected: Array<{ item_type: ItemType; item_id: string; reason: string }> = [];
      for (const item of body.items) {
        if (!catalog[`${item.item_type}:${item.item_id}`]) {
          rejected.push({ ...item, reason: 'unavailable' });
          continue;
        }
        accepted.push(item);
        if (!rows.some((r) => r.item_type === item.item_type && r.item_id === item.item_id)) {
          rows.unshift({ ...item, saved_at: new Date().toISOString() });
        }
      }
      return route.fulfill(json(200, { items: visible(currentUser), accepted, rejected }));
    }

    const del = path.match(/^\/(tour|trip)\/([^/]+)$/);
    if (method === 'DELETE' && del) {
      const itemType = del[1].toUpperCase() as ItemType;
      const itemId = decodeURIComponent(del[2]);
      removes.push(`${itemType}:${itemId}`);
      stores.set(currentUser, rows.filter((r) => !(r.item_type === itemType && r.item_id === itemId)));
      return route.fulfill(json(200, { ok: true }));
    }

    return route.fulfill(json(404, { detail: 'Not found' }));
  });

  return {
    setUser(userId) { currentUser = userId; },
    seed(userId, items) {
      for (const item of items) store(userId).push({ ...item, saved_at: new Date().toISOString() });
    },
    failNextMerges(count) { mergeFailures = count; },
    merges,
    adds,
    removes,
    get unauthenticated() { return counters.unauthenticated; },
    list(userId) { return store(userId).map((r) => `${r.item_type}:${r.item_id}`); },
  };
}
