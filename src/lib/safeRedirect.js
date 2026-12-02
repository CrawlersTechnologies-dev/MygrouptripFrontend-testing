/**
 * Safe Auth Redirect Utilities for MyGroupTrip
 * Prevents Open Redirect vulnerabilities by strictly allowing internal relative paths.
 */

const PENDING_REDIRECT_KEY = "mgt_pending_redirect";
const SAME_ORIGIN_BASE = "https://mygrouptrip.invalid";

/**
 * Validates and sanitizes a redirect target URL.
 * Strictly permits only internal application paths (e.g. '/trips/123?action=book').
 * Rejects external domains, protocol-relative paths ('//evil.com'), and javascript schemes.
 *
 * @param {string|null|undefined} target - The URL or path to validate
 * @param {string} [defaultPath="/user/home"] - Fallback safe internal route
 * @returns {string} Sanitized internal path
 */
export function getSafeRedirect(target, defaultPath = "/user/home") {
  if (!target || typeof target !== "string") {
    return defaultPath;
  }

  const trimmed = target.trim();

  // Must begin with a single slash '/' and NOT '//' (protocol-relative)
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) {
    return defaultPath;
  }

  // Reject backslashes or dangerous character patterns
  if (trimmed.includes("\\") || trimmed.includes("javascript:") || trimmed.includes("data:")) {
    return defaultPath;
  }

  // Reject any embedded protocol schemes (e.g. '/\evil.com' or '/http:')
  if (/^\/[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) {
    return defaultPath;
  }

  // Browsers drop tabs and newlines from URLs, so '/\t/evil.com' would navigate to '//evil.com'.
  if (/[\u0000-\u001f\u007f]/.test(trimmed)) {
    return defaultPath;
  }

  // Resolve the way a browser would and keep the result only if it stays on this site
  // ('/a/..//evil.com' normalises to '//evil.com').
  try {
    const url = new URL(trimmed, SAME_ORIGIN_BASE);
    const path = url.pathname + url.search + url.hash;
    if (url.origin !== SAME_ORIGIN_BASE || path.startsWith("//")) {
      return defaultPath;
    }
    return path;
  } catch {
    return defaultPath;
  }
}

/**
 * Stores a pending redirect URL into sessionStorage to survive OAuth / 3rd-party auth hops.
 * @param {string} url
 */
export function setPendingRedirect(url) {
  try {
    const safe = getSafeRedirect(url, "");
    if (safe) {
      sessionStorage.setItem(PENDING_REDIRECT_KEY, safe);
    }
  } catch {
    // SessionStorage may be restricted in private browsing
  }
}

/**
 * Retrieves and consumes (removes) the pending redirect URL, re-validating it for safety.
 * @param {string} [fallback="/user/home"]
 * @returns {string}
 */
export function consumePendingRedirect(fallback = "/user/home") {
  try {
    const stored = sessionStorage.getItem(PENDING_REDIRECT_KEY);
    sessionStorage.removeItem(PENDING_REDIRECT_KEY);
    if (stored) {
      return getSafeRedirect(stored, fallback);
    }
  } catch {
    // SessionStorage may be restricted in private browsing
  }
  return fallback;
}
