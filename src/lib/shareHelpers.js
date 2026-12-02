import { toast } from "sonner";

/**
 * Sharing helpers for trip invites. Each function is a thin, testable
 * wrapper around one share channel — UI components just call these,
 * no platform-specific logic leaks into components.
 */

function openShareWindow(url) {
  window.open(url, "_blank", "noopener,noreferrer,width=600,height=600");
}

export async function copyInviteLink(inviteUrl, { silent = false } = {}) {
  try {
    await navigator.clipboard.writeText(inviteUrl);
    if (!silent) toast.success("Invite link copied");
    return true;
  } catch (err) {
    console.error("Copy failed:", err);
    if (!silent) toast.error("Couldn't copy the link — try again");
    return false;
  }
}

export async function copyText(text, label = "Code") {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(`${label} copied to clipboard`);
    return true;
  } catch (err) {
    console.error("Copy failed:", err);
    toast.error(`Couldn't copy ${label.toLowerCase()} — try again`);
    return false;
  }
}

export function shareToWhatsApp(inviteUrl, messageText = "") {
  const text = messageText || inviteUrl;
  openShareWindow(`https://wa.me/?text=${encodeURIComponent(text)}`);
}

export function shareToTelegram(inviteUrl, messageText = "") {
  const text = messageText || inviteUrl;
  openShareWindow(`https://t.me/share/url?url=${encodeURIComponent(inviteUrl)}&text=${encodeURIComponent(text)}`);
}

export function shareToMessenger(inviteUrl) {
  // Note: Facebook's dialog/send endpoint is normally paired with a
  // registered app_id + redirect_uri for a fully compliant flow. Kept
  // minimal per spec — if this needs production hardening later, add
  // your Meta app_id here.
  openShareWindow(`https://www.facebook.com/dialog/send?link=${encodeURIComponent(inviteUrl)}`);
}

export async function shareToInstagram(inviteUrl) {
  // Instagram has no web share-intent URL that can prefill a message —
  // the practical flow is: copy the link, open Instagram, let the user
  // paste it into a DM themselves.
  const copied = await copyInviteLink(inviteUrl, { silent: true });
  window.open("https://instagram.com", "_blank", "noopener,noreferrer");
  if (copied) {
    toast.success("Invite link copied. Paste it into Instagram DM.");
  } else {
    toast.error("Couldn't copy the link — try again");
  }
}

export async function nativeShare({ title, text, url }) {
  if (typeof navigator !== "undefined" && navigator.share) {
    try {
      await navigator.share({ title, text, url });
      return true;
    } catch (err) {
      // AbortError = user cancelled the native share sheet — not a failure.
      if (err.name !== "AbortError") {
        console.error("Native share failed:", err);
        await copyInviteLink(url);
      }
      return false;
    }
  }
  await copyInviteLink(url);
  return false;
}