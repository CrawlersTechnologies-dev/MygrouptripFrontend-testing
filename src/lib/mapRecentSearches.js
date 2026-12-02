// LocalStorage-backed recent searches (capped at 8, most-recent first, deduped).
const KEY = "mgt.recent_places";
const CAP = 8;

export function listRecent() {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "[]");
  } catch { return []; }
}

export function addRecent(place) {
  if (!place || place.lat == null || place.lng == null) return;
  const entry = {
    place_id: place.place_id || null,
    name: place.name || place.display_name || `${place.lat.toFixed(4)}, ${place.lng.toFixed(4)}`,
    address: place.address || place.display_name || "",
    lat: place.lat,
    lng: place.lng,
    at: Date.now(),
  };
  const existing = listRecent().filter(
    (r) => !(r.place_id && r.place_id === entry.place_id) &&
           !(!r.place_id && r.lat === entry.lat && r.lng === entry.lng)
  );
  const next = [entry, ...existing].slice(0, CAP);
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* noop */ }
}

export function clearRecent() {
  try { localStorage.removeItem(KEY); } catch { /* noop */ }
}
