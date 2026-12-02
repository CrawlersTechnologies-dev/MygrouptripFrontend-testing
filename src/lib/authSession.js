// Session handling helpers (bug B2).
//
// The login session is carried ONLY by the httpOnly `access_token` cookie that
// the backend sets on every successful sign-in. JavaScript never stores or reads
// the JWT, so an injected script cannot steal it. Older builds kept the token in
// localStorage under `mgt_token` / `token`; this removes any such leftover.
const LEGACY_TOKEN_KEYS = ["mgt_token", "token"];

export function clearLegacyStoredToken() {
  if (typeof window === "undefined") return;
  try {
    for (const key of LEGACY_TOKEN_KEYS) window.localStorage.removeItem(key);
  } catch {
    /* storage unavailable (private mode) — nothing to clear */
  }
}

// Non-secret marker of who is signed in in this tab, used only to scope
// client-side caches so one account never sees another account's cached data.
export function setViewerId(userId) {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem("mgt_viewer_id", userId ? String(userId) : "anon");
  } catch {
    /* ignore */
  }
}
