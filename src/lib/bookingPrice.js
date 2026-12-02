// Preserve an explicit zero; a missing or malformed quote is never a free booking.
export function bookingUnitPrice(trip) {
  const raw = trip?.unit_price ?? trip?.price_per_person ?? trip?.price ?? trip?.price_inr ?? trip?.base_price;
  if (raw == null || typeof raw === 'boolean' || String(raw).trim() === '') return null;
  const value = Number(raw);
  return Number.isFinite(value) && value >= 0 && Number.isSafeInteger(Math.round(value * 100)) ? value : null;
}
