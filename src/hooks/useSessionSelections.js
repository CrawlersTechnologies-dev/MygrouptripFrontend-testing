import { useCallback, useEffect, useRef, useState } from "react";

const PREFIX = "mgt_selections_v1:";
// Only public card/display data is stored; never invite codes, members or credentials.
const PUBLIC_FIELDS = new Set([
  "key", "type", "item_type", "refId", "title", "image", "price", "quantity", "url", "isCommunity", "addedAt", "saved_at",
  "trip_id", "id", "public_trip_id", "slug", "operator_slug", "host_profile_id", "host_id", "agency_id",
  "name", "agency_name", "host_display_name", "operator_logo", "host_avatar", "agency_logo",
  "cover", "cover_image", "cover_url", "image_url", "destination", "location", "start_location",
  "travel_date", "travel_time", "start_date", "end_date", "status", "creator_type", "professional_type",
  "is_agency_trip", "trip_type", "category", "vehicle_type", "duration", "duration_days",
  "max_members", "member_count", "total_seats", "seat_capacity", "available_seats", "inclusions",
  "price_per_person", "unit_price", "original_price", "mrp",
]);

function publicSnapshots(items, limit) {
  if (!Array.isArray(items)) return [];
  return items.filter((item) => item && typeof item === "object" && (item.key || item.trip_id || item.id))
    .slice(0, limit)
    .map((item) => Object.fromEntries(Object.entries(item).filter(([key]) => PUBLIC_FIELDS.has(key))));
}

function readSelections(key, limit) {
  if (!key || typeof window === "undefined") return [];
  try { return publicSnapshots(JSON.parse(sessionStorage.getItem(key) || "[]"), limit); }
  catch { return []; }
}

/** Synchronous read for flows that cannot wait for the hook's state to load (e.g. sign-in merge). */
export function readSessionSelections(kind, owner, limit = 100) {
  return readSelections(`${PREFIX}${kind}:${owner}`, limit);
}

/** Account-scoped, tab-only selections survive both soft navigation and reloads. */
export function useSessionSelections(kind, { user, loading, allowGuest = false, limit = 100 }) {
  const owner = loading ? null : user?.user_id ? `user:${user.user_id}` : allowGuest ? "guest" : null;
  const key = owner ? `${PREFIX}${kind}:${owner}` : null;
  const [state, setState] = useState({ key: null, items: [] });
  const current = useRef(state);
  const previousKey = useRef(null);

  useEffect(() => {
    // Do not leave another account's selections behind after logout/switching.
    if (previousKey.current && previousKey.current !== key) {
      try { sessionStorage.removeItem(previousKey.current); } catch { }
    }
    previousKey.current = key;
    const next = { key, items: readSelections(key, limit) };
    current.current = next;
    setState(next);
  }, [key, limit]);

  const update = useCallback((value) => {
    if (!key) return;
    const previous = current.current.key === key ? current.current.items : readSelections(key, limit);
    const items = publicSnapshots(typeof value === "function" ? value(previous) : value, limit);
    const next = { key, items };
    current.current = next;
    try { sessionStorage.setItem(key, JSON.stringify(items)); } catch { /* private mode/quota: memory still works */ }
    setState(next);
  }, [key, limit]);

  return [state.key === key ? state.items : [], update];
}
