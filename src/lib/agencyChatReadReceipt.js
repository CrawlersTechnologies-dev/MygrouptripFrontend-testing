import { markAgencyConversationAsRead } from "@/lib/api";

/**
 * Read receipts for agency chat threads.
 *
 * This is the single mechanism for "the traveler has seen this thread". Any
 * surface that renders a conversation — the chat drawer today, a conversation
 * list or message list tomorrow — calls `scheduleReadReceipt` and gets the
 * same behaviour: one debounced PATCH to the existing
 * `/agency/conversations/:id/read` endpoint, which is what makes the operator's
 * single tick flip to a double check. No second read-receipt mechanism exists.
 *
 * The receipt is deliberately independent of any component's lifecycle: once
 * the timer fires the request is in flight and cannot be cancelled by unmount,
 * and `flushReadReceipt` forces a pending one out immediately. That is what
 * makes "view the thread, then close it straight away" still persist.
 */

const DEBOUNCE_MS = 300;

/** conversationId -> pending debounce timer */
const pendingTimers = new Map();

/** Reader role for this client. Only the OTHER party's messages get stamped. */
const SELF_SENDER_ROLE = "CUSTOMER";

const isAgencyMessage = (msg) => {
  if (!msg) return false;
  if (String(msg.sender || "").toLowerCase() === "agency") return true;
  const role = String(msg.sender_role || msg.senderRole || "").toUpperCase();
  return role === "AGENCY" || role === "HOST";
};

const isMessageRead = (msg) => Boolean(msg && (msg.read_at || msg.readAt));

/**
 * True when this thread holds an agency message the traveler has not read yet.
 * Used to avoid firing a request when there is nothing to mark, which keeps
 * `read_status` broadcasts from duplicating an already-read thread.
 */
export function hasUnreadAgencyMessages(messages) {
  if (!Array.isArray(messages)) return false;
  return messages.some((m) => isAgencyMessage(m) && !isMessageRead(m));
}

const fire = (conversationId) => {
  pendingTimers.delete(conversationId);
  // Deliberately not awaited: this must outlive the component that scheduled it.
  markAgencyConversationAsRead(conversationId);
};

/**
 * Queue a read receipt for `conversationId`. Safe to call repeatedly; calls are
 * coalesced per conversation so a burst of messages costs one request.
 * No-ops when the thread has no unread agency messages.
 */
export function scheduleReadReceipt(conversationId, messages) {
  if (!conversationId) return;
  if (!hasUnreadAgencyMessages(messages)) return;
  const existing = pendingTimers.get(conversationId);
  if (existing) clearTimeout(existing);
  pendingTimers.set(
    conversationId,
    setTimeout(() => fire(conversationId), DEBOUNCE_MS)
  );
}

/**
 * Send a queued receipt immediately. Call when the view closes or unmounts —
 * this is what stops a fast "open then close" from dropping the receipt and
 * falling back to the operator's 8s poll.
 */
export function flushReadReceipt(conversationId) {
  if (!conversationId) return;
  const existing = pendingTimers.get(conversationId);
  if (!existing) return;
  clearTimeout(existing);
  fire(conversationId);
}

/** The role used when reading a thread on the traveler's behalf. */
export const READER_ROLE = SELF_SENDER_ROLE;
