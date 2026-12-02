/**
 * Wishlist item identity shared by every save control, the guest store and the server API.
 * Tour packages are keyed by their public slug/id with type TOUR; community and agency
 * trips use their public id with type TRIP. Internal database ids are never stored.
 */
const ITEM_ID_PATTERN = /^[A-Za-z0-9_-]{1,128}$/;

export function wishlistItemType(trip) {
  return trip?.tour_id || trip?.item_type === "TOUR" ? "TOUR" : "TRIP";
}

export function wishlistPublicId(trip) {
  return String(trip?.public_trip_id || trip?.slug || trip?.trip_id || trip?.id || "");
}

export function wishlistKey(itemType, itemId) {
  return `${String(itemType).toLowerCase()}:${itemId}`;
}

/** Card-side snapshot for a trip or tour summary. */
export function buildWishlistItem(trip, { title, image, price, isCommunity, url }) {
  const itemType = wishlistItemType(trip);
  const itemId = wishlistPublicId(trip);
  return {
    key: wishlistKey(itemType, itemId),
    type: "trip",
    item_type: itemType,
    refId: itemId,
    title,
    image,
    price: Number(price) > 0 ? Number(price) : null,
    isCommunity: Boolean(isCommunity),
    url,
    quantity: 1,
  };
}

/** API payload for a stored snapshot, or null when it cannot be identified safely. */
export function toWishlistInput(item) {
  if (!item) return null;
  const separator = typeof item.key === "string" ? item.key.indexOf(":") : -1;
  const keyType = separator > 0 ? item.key.slice(0, separator).toUpperCase() : null;
  const itemType = item.item_type || (keyType === "TOUR" ? "TOUR" : "TRIP");
  const itemId = String(item.refId || (separator > 0 ? item.key.slice(separator + 1) : ""));
  if (!ITEM_ID_PATTERN.test(itemId) || (itemType !== "TOUR" && itemType !== "TRIP")) return null;
  return { item_type: itemType, item_id: itemId };
}

/** Converts a server wishlist entry into the snapshot shape used by the UI. */
export function fromServerWishlistEntry(entry) {
  return {
    key: entry.key,
    type: "trip",
    item_type: entry.item_type,
    refId: entry.item_id,
    title: entry.title,
    image: entry.image || "",
    price: Number(entry.price) > 0 ? Number(entry.price) : null,
    isCommunity: Boolean(entry.is_community),
    url: `/user/trips/${entry.item_id}/overview`,
    saved_at: entry.saved_at,
    quantity: 1,
  };
}
