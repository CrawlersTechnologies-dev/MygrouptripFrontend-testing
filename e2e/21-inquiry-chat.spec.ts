import { test, expect, type Page } from '@playwright/test';

// Every browser API call and socket is mocked: no real accounts, operators or messages.
const USER = { user_id: 'chat_user', name: 'Chat Traveler', email: 'chat@example.invalid', role: 'USER', account_type: 'USER', account_status: 'ACTIVE' };
const CONV_ID = 'conv_review';
const CONVERSATION = {
  conversation_id: CONV_ID, customerUserId: USER.user_id, agencyName: 'Review Agency', hostProfileId: 'host_review',
  tripName: 'Review Package', tripId: 'review-package', lastMessageText: '', messages: [],
};
const SUGGESTION = 'Are vegetarian/custom meals available?';

const message = (id: string, text: string) => ({
  id, message_id: id, sender: 'customer', sender_role: 'CUSTOMER', sender_id: USER.user_id,
  text, message: text, created_at: '2026-10-22T10:00:00Z',
});

type Calls = { sent: string[]; edited: string[]; deleted: string[] };

async function openInquiry(page: Page, existing: ReturnType<typeof message>[] = []) {
  const calls: Calls = { sent: [], edited: [], deleted: [] };
  let thread = [...existing];
  const json = (body: unknown) => ({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });

  await page.route('**/api/**', route => route.fulfill(json([])));
  await page.route('**/api/auth/me', route => route.fulfill(json({ user: USER, permissions: ['USER'] })));
  await page.route(url => url.pathname === '/api/agency/conversations', route =>
    route.fulfill(json(route.request().method() === 'POST' ? { ...CONVERSATION, messages: thread } : [CONVERSATION])));
  await page.route(url => url.pathname === `/api/agency/conversations/${CONV_ID}/messages`, route => {
    if (route.request().method() !== 'POST') return route.fulfill(json(thread));
    const text = route.request().postDataJSON().message;
    calls.sent.push(text);
    const sent = message(`msg_${calls.sent.length}`, text);
    thread = [...thread, sent];
    return route.fulfill(json(sent));
  });
  await page.route(url => url.pathname.startsWith(`/api/agency/conversations/${CONV_ID}/messages/`), route => {
    const id = route.request().url().split('/').pop() as string;
    if (route.request().method() === 'PATCH') calls.edited.push(id);
    if (route.request().method() === 'DELETE') calls.deleted.push(id);
    return route.fulfill(json({ success: true }));
  });
  // Sockets refuse, so sends use the REST fallback the drawer already supports.
  await page.routeWebSocket('**/api/ws/**', ws => ws.close({ code: 1011 }));
  await page.addInitScript(() => {
    localStorage.setItem('mgt_token', 'chat-mock-token');
    document.cookie = 'mgt_cookie_consent=' + encodeURIComponent(JSON.stringify({ analytics: false, marketing: false })) + '; path=/';
  });

  await page.goto('/user/messages');
  await page.getByRole('button', { name: /Review Agency/ }).click();
  await expect(page.getByText('Live Support Chat')).toBeVisible();
  return calls;
}

async function chooseAction(page: Page, id: string, action: 'Copy' | 'Edit' | 'Delete') {
  const body = page.getByTestId(`chat-msg-body-${id}`);
  await body.hover();
  await body.getByRole('button', { name: 'Message options' }).click();
  await page.getByRole('menuitem', { name: action }).click();
}

test.describe('Operator inquiry chat', () => {
  test('a new conversation offers suggested questions, which go away once a question is sent', async ({ page }) => {
    const calls = await openInquiry(page);
    await expect(page.getByText('Direct inquiry with Review Agency')).toBeVisible();
    await expect(page.getByText('SUGGESTED QUESTIONS')).toBeVisible();

    await page.getByRole('button', { name: SUGGESTION }).click();
    await expect(page.getByTestId('chat-msg-body-msg_1')).toContainText(SUGGESTION);
    expect(calls.sent).toEqual([SUGGESTION]);
    await expect(page.getByText('SUGGESTED QUESTIONS')).toHaveCount(0);
  });

  test('an existing conversation does not show suggested questions', async ({ page }) => {
    await openInquiry(page, [message('msg_old', 'Is pickup from Pune?')]);
    await expect(page.getByTestId('chat-msg-body-msg_old')).toBeVisible();
    await expect(page.getByText('SUGGESTED QUESTIONS')).toHaveCount(0);
    await expect(page.getByPlaceholder('Ask the tour operator any question...')).toBeVisible();
  });

  test('copy, edit and delete each run once', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    const calls = await openInquiry(page, [message('msg_old', 'Is pickup from Pune?')]);

    await chooseAction(page, 'msg_old', 'Copy');
    await expect(page.getByText('Text copied to clipboard')).toHaveCount(1);
    await page.waitForTimeout(500);
    await expect(page.getByText('Text copied to clipboard')).toHaveCount(1);
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('Is pickup from Pune?');

    await chooseAction(page, 'msg_old', 'Edit');
    await expect(page.getByTestId('chat-edit-banner')).toBeVisible();
    const input = page.getByPlaceholder('Edit your message... (Esc to cancel)');
    await expect(input).toHaveValue('Is pickup from Pune?');
    await input.fill('Is pickup from Pune station?');
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByTestId('chat-msg-body-msg_old')).toContainText('Is pickup from Pune station?');
    await expect(page.getByTestId('chat-msg-body-msg_old')).toContainText('edited');
    expect(calls.edited).toEqual(['msg_old']);

    await chooseAction(page, 'msg_old', 'Delete');
    await page.getByTestId('confirm-delete-msg-btn').click();
    await expect(page.getByTestId('chat-msg-body-msg_old')).toHaveCount(0);
    expect(calls.deleted).toEqual(['msg_old']);
    await expect(page.getByText('Message deleted')).toHaveCount(1);
  });
});
