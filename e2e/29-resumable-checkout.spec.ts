import { test, expect } from '@playwright/test';

const TRIP = { trip_id: 'sandbox-resume', public_trip_id: 'sandbox-resume', slug: 'sandbox-resume', title: 'Sandbox resume trip', name: 'Sandbox resume trip', tour_id: 'tour1', departure_id: 'dep1', creator_type: 'PROFESSIONAL', host_profile_id: 'host1', operator_slug: 'sandbox', agency_name: 'Sandbox Agency', unit_price: 250, price_per_person: 250, online_booking_enabled: true, agency_verified: true, status: 'PUBLISHED', travel_date: '2099-12-01', end_date: '2099-12-03', joining_open: true, booking_status: 'OPEN', total_seats: 10, available_seats: 10, departures: [{ departure_id: 'dep1', start_date: '2099-12-01', end_date: '2099-12-03', status: 'OPEN', total_seats: 10, price_paise: '25000' }] };

test('OTP login continues the original booking and payment retry reuses the same order', async ({ page }) => {
  let orders = 0, verifies = 0, paid = false, authenticated = false, logins = 0;
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('booking-auth-initialized')) {
      localStorage.clear(); sessionStorage.setItem('booking-auth-initialized', '1');
    }
    const w = window as any;
    w.__checkouts = [];
    w.__modes = [];
    w.Cashfree = ({ mode }: { mode: string }) => {
      w.__modes.push(mode);
      return {
        checkout: ({ paymentSessionId }: { paymentSessionId: string }) => {
          w.__checkouts.push(paymentSessionId);
          return Promise.resolve(w.__checkouts.length === 1
            ? { error: { message: 'User closed the checkout' } }
            : { paymentDetails: { paymentMessage: 'ok' } });
        },
      };
    };
  });
  await page.route('**/sdk.cashfree.com/**', route => route.abort());
  await page.route('**/api/**', async route => {
    const path = new URL(route.request().url()).pathname;
    let data: any = [];
    const traveler = { user_id: 'traveler1', name: 'Traveler', email: 'traveler@example.invalid', phone: '+919876543210', date_of_birth: '1998-05-14', gender: 'male', role: 'USER', account_status: 'ACTIVE' };
    if (path.endsWith('/auth/lookup')) data = { flow: 'OTP' };
    else if (path.endsWith('/auth/otp/send')) data = { reqId: 'booking-auth-request' };
    else if (path.endsWith('/auth/otp/verify')) {
      authenticated = true; logins++;
      data = { user: traveler, token: 'test-traveler', profile_complete: true, is_new_user: false };
    }
    else if (path.endsWith('/auth/me')) {
      if (!authenticated) return route.fulfill({ status: 401, json: { detail: 'Not authenticated' } });
      data = { user: traveler };
    }
    else if (path.endsWith('/tours/departures/dep1/checkout')) { orders++; data = { booking_id: 'b1', payment_provider: 'cashfree', total_price_paise: '25000', payment_session_id: 'session_first', cashfree_env: 'SANDBOX', expires_at: new Date(Date.now() + 600_000).toISOString() }; }
    else if (path.endsWith('/tours/bookings/b1/verify')) {
      verifies++;
      if (!paid) return route.fulfill({ status: 409, json: { detail: 'Payment not completed' } });
      data = { booking_id: 'b1', booking_reference: 'B123456', status: 'CONFIRMED', payment_status: 'PAID', tickets: [{ ticket_id: 'ticket1', qr_code_hash: 'server-issued-boarding-pass' }] };
    }
    else if (path.endsWith('/tours/bookings/my')) data = paid ? [{ booking_id: 'b1', booking_reference: 'B123456', status: 'CONFIRMED', payment_status: 'PAID', can_view_ticket: true, total_price_inr: 250, items: [{ quantity: 1, departure: { start_date: TRIP.travel_date, tour: { tour_id: 'tour1', title: TRIP.title, start_city: 'Delhi' } } }], tickets: [{ ticket_id: 'ticket1', qr_code_hash: 'server-issued-boarding-pass' }] }] : [];
    else if (path.endsWith('/tours/departures/dep1')) data = { status: 'OPEN', available_seats: 10 };
    else if (path.endsWith('/tours/bookings/b1/recover')) data = { state: 'READY', retry_allowed: true };
    else if (path.includes('/trips/public/')) data = TRIP;
    await route.fulfill({ json: data });
  });

  await page.goto('/sandbox/sandbox-resume/book');
  await expect(page.getByRole('heading', { name: 'Log in or sign up to book' })).toBeVisible();
  await page.getByLabel('Phone number or email', { exact: true }).fill('9876543210');
  await page.getByTestId('send-otp-btn').click();
  await page.getByTestId('otp-input').fill('123456');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page).toHaveURL(/\/sandbox\/sandbox-resume\/book$/);
  expect(logins).toBe(1);
  const consent = page.getByRole('button', { name: 'Reject optional', exact: true });
  if (await consent.isVisible()) await consent.click();
  const dialog = page.getByRole('region', { name: 'Book seats' });
  await dialog.getByRole('button', { name: 'Pay ₹250', exact: true }).click();

  await expect(dialog.getByRole('alert')).toContainText('Payment was not completed');
  await expect(dialog.getByRole('heading', { name: 'Payment not completed' })).toBeVisible();
  await expect(dialog.getByLabel('Booking steps').locator('[aria-current="step"]')).toContainText('Payment');
  await expect(dialog.getByLabel('Booking steps')).toContainText('Not completed');
  await expect(dialog.getByRole('listitem', { name: 'Step 1: Traveler details', exact: true })).toBeVisible();
  await expect(dialog.getByRole('listitem', { name: 'Step 2: Payment. Not completed', exact: true })).toBeVisible();
  await expect(dialog.getByRole('listitem', { name: 'Step 3: Confirmation', exact: true })).toBeVisible();
  await expect(dialog.getByText('Traveler details', { exact: true })).toBeVisible();
  await expect(dialog.getByText('Confirmation', { exact: true })).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Check payment status', exact: true })).toHaveCount(0);
  await expect(dialog.getByRole('button', { name: 'Cancel', exact: true })).toHaveCount(0);
  await expect(dialog.locator('button.mgt-button-primary')).toHaveCount(1);
  await expect(dialog.getByRole('button', { name: 'Try payment again', exact: true })).toBeEnabled();
  const summary = dialog.getByRole('complementary', { name: 'Booking summary' });
  await expect(summary.getByRole('button', { name: 'Try payment again', exact: true })).toBeVisible();
  await expect(dialog.getByRole('alert').getByRole('button')).toHaveCount(0);
  const totalBox = await summary.getByText('Total', { exact: true }).boundingBox();
  const retryBox = await summary.getByRole('button', { name: 'Try payment again', exact: true }).boundingBox();
  expect(retryBox!.y).toBeGreaterThan(totalBox!.y + totalBox!.height);
  await expect(dialog.getByLabel('Email *')).toBeEnabled();
  await expect(dialog.getByLabel('Email *')).toHaveValue('traveler@example.invalid');
  expect(verifies).toBe(1);
  await expect(dialog.getByRole('alert')).toHaveCount(0, { timeout: 4500 });
  await expect(summary.getByRole('button', { name: 'Try payment again', exact: true })).toBeEnabled();
  await expect(dialog.getByLabel('Booking steps').locator('[aria-current="step"]')).toContainText('Not completed');

  paid = true;
  await dialog.getByRole('button', { name: 'Try payment again', exact: true }).click();
  await expect(page).toHaveURL(/\/sandbox\/sandbox-resume\/book\?booking_id=b1$/);
  const confirmation = page.getByRole('region', { name: 'Booking confirmation', exact: true });
  await expect(confirmation.getByRole('heading', { name: 'Booking confirmed', exact: true })).toBeVisible();
  await expect(confirmation.getByLabel('Booking steps').locator('[aria-current="step"]')).toContainText('Confirmation');
  await expect(confirmation.getByText('Boarding QR pass', { exact: true })).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('region', { name: 'Book seats' })).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(await page.evaluate(() => (window as any).__checkouts)).toEqual(['session_first', 'session_first']);
  expect(await page.evaluate(() => (window as any).__modes)).toEqual(['sandbox']);
  await page.reload();
  await expect(page.getByRole('region', { name: 'Booking confirmation', exact: true })).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.screenshot({ path: `/private/tmp/inline-confirmation-${test.info().project.name}.png`, fullPage: true });

  expect(orders).toBe(1);
  expect(verifies).toBe(2);

});

test('the return URL of older Cashfree orders reaches My Bookings', async ({ request }) => {
  const res = await request.get('/user/bookings', { maxRedirects: 0 });
  expect(res.status()).toBe(301);
  expect(res.headers().location).toMatch(/\/user\/my-bookings$/);
});

test('an order without a known Cashfree environment never opens checkout', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('mgt_token', 'test-traveler');
    const w = window as any;
    w.__checkouts = 0;
    w.Cashfree = () => ({ checkout: () => { w.__checkouts++; return Promise.resolve({}); } });
  });
  await page.route('**/sdk.cashfree.com/**', route => route.abort());
  await page.route('**/api/**', async route => {
    const path = new URL(route.request().url()).pathname;
    let data: any = [];
    if (path.endsWith('/auth/me')) data = { user: { user_id: 'traveler1', name: 'Traveler', email: 'traveler@example.invalid', role: 'USER', account_status: 'ACTIVE' } };
    else if (path.endsWith('/tours/departures/dep1/checkout')) data = { booking_id: 'b1', payment_provider: 'cashfree', total_price_paise: '25000', payment_session_id: 'session_first' };
    else if (path.endsWith('/tours/departures/dep1')) data = { status: 'OPEN', available_seats: 10 };
    else if (path.endsWith('/tours/bookings/b1/recover')) data = { state: 'READY', retry_allowed: true };
    else if (path.includes('/trips/public/')) data = TRIP;
    await route.fulfill({ json: data });
  });

  await page.goto('/sandbox/sandbox-resume/book');
  await page.getByRole('button', { name: 'Reject optional', exact: true }).click();
  const dialog = page.getByRole('region', { name: 'Book seats' });
  await dialog.getByRole('button', { name: 'Pay ₹250', exact: true }).click();
  await expect(dialog.getByRole('alert')).toContainText('could not open');
  expect(await page.evaluate(() => (window as any).__checkouts)).toBe(0);
});

test('an unconfirmed booking URL cannot display confirmation or start another payment', async ({ page }) => {
 await page.addInitScript(() => localStorage.setItem('mgt_token', 'test-traveler'));
 await page.route('**/api/**', async route => {
  const path = new URL(route.request().url()).pathname;
  let data: any = [];
  if (path.endsWith('/auth/me')) data = { user: { user_id: 'traveler1', name: 'Traveler', email: 'traveler@example.invalid', role: 'USER', account_status: 'ACTIVE' } };
  else if (path.endsWith('/tours/departures/dep1')) data = { status: 'OPEN', available_seats: 10 };
    else if (path.endsWith('/tours/bookings/b1/recover')) data = { state: 'READY', retry_allowed: true };
    else if (path.includes('/trips/public/')) data = TRIP;
  else if (path.endsWith('/tours/bookings/my')) data = [{ booking_id: 'pending-id', status: 'PENDING_PAYMENT', payment_status: 'PENDING', can_view_ticket: false, items: [{ quantity: 1, departure: { tour: { tour_id: 'tour1' } } }], tickets: [{ qr_code_hash: 'must-not-display' }] }];
  await route.fulfill({ json: data });
 });
 await page.goto('/sandbox/sandbox-resume/book?booking_id=pending-id');
 await expect(page.getByText('We couldn’t confirm this booking here. Check My Bookings before starting another payment.', { exact: true })).toBeVisible();
 await expect(page.getByRole('region', { name: 'Booking confirmation', exact: true })).toHaveCount(0);
 await expect(page.getByRole('region', { name: 'Book seats' })).toHaveCount(0);
 await expect(page.getByRole('dialog')).toHaveCount(0);
});

for (const initialState of ['SOLD_OUT', 'CLOSED', 'CANCELLED']) {
  test(`departure ${initialState} prevents entry to payment`, async ({ page }) => {
    let orders = 0;
    await page.addInitScript(() => localStorage.setItem('mgt_token', 'test-traveler'));
    await page.route('**/api/**', async route => {
      const path = new URL(route.request().url()).pathname;
      let data: any = [];
      if (path.endsWith('/auth/me')) data = { user: { user_id: 'traveler1', name: 'Traveler', email: 'traveler@example.invalid', role: 'USER', account_status: 'ACTIVE' } };
      else if (path.includes('/trips/public/')) data = TRIP;
      else if (path.endsWith('/tours/departures/dep1')) data = { status: initialState, available_seats: initialState === 'SOLD_OUT' ? 0 : 10 };
      else if (path.endsWith('/checkout')) orders++;
      await route.fulfill({ json: data });
    });
    await page.goto('/sandbox/sandbox-resume/book');
    await expect(page.getByText(initialState === 'SOLD_OUT' ? 'All Seats Booked' : "Online booking isn't open for this departure", { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'View other available departure dates' })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Book seats' })).toHaveCount(0);
    expect(orders).toBe(0);
  });
}

test('last seats disappearing during checkout blocks payment and offers another departure', async ({ page }) => {
  let available = 1, orders = 0;
  await page.addInitScript(() => {
    localStorage.setItem('mgt_token', 'test-traveler');
    (window as any).__checkouts = 0;
    (window as any).Cashfree = () => ({ checkout: () => { (window as any).__checkouts++; return Promise.resolve({}); } });
  });
  await page.route('**/sdk.cashfree.com/**', route => route.abort());
  await page.route('**/api/**', async route => {
    const path = new URL(route.request().url()).pathname;
    let data: any = [];
    if (path.endsWith('/auth/me')) data = { user: { user_id: 'traveler1', name: 'Traveler', email: 'traveler@example.invalid', role: 'USER', account_status: 'ACTIVE' } };
    else if (path.includes('/trips/public/')) data = TRIP;
    else if (path.endsWith('/tours/departures/dep1')) data = { status: available ? 'OPEN' : 'SOLD_OUT', available_seats: available };
    else if (path.endsWith('/checkout')) orders++;
    await route.fulfill({ json: data });
  });
  await page.goto('/sandbox/sandbox-resume/book');
  await page.getByRole('button', { name: 'Reject optional', exact: true }).click();
  const pay = page.getByRole('button', { name: 'Pay ₹250', exact: true });
  await expect(pay).toBeEnabled();
  available = 0;
  await pay.click();
  await expect(page.getByText('All Seats Booked', { exact: true })).toBeVisible();
  await expect(page.getByRole('status').getByText('Sorry, these seats are no longer available. Please select another departure.', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'View other available departure dates' })).toBeVisible();
  expect(orders).toBe(0);
  expect(await page.evaluate(() => (window as any).__checkouts)).toBe(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.screenshot({ path: `/private/tmp/departure-full-${test.info().project.name}.png`, fullPage: true });
});
