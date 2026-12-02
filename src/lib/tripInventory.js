export function getTripSocketId(trip) {
  return trip?.db_trip_id || trip?.tour_id || trip?.trip_id || trip?.id || null;
}

// Inventory frames use database room IDs. Never overwrite public IDs/slugs.
export function applyTripInventory(trip, payload) {
  if (!trip || !payload || getTripSocketId(trip) !== (payload.tripId || payload.trip_id)) return trip;
  const departureId = payload.departureId || payload.departure_id;
  // A package room carries notifications for multiple dates. Never patch a sibling date.
  if (departureId && trip.departure_id !== departureId) return trip;
  if (trip.tour_id && trip.departure_id && !departureId) return trip;
  const patch = {};
  const numeric = (...keys) => {
    for (const key of keys) {
      const val = payload[key];
      if (typeof val === "number" && Number.isFinite(val) && val >= 0) return val;
      if (typeof val === "string" && val.trim() !== "" && !isNaN(Number(val)) && Number(val) >= 0) return Number(val);
    }
    return undefined;
  };
  const capacity = numeric("totalCapacity", "total_capacity", "totalSeats", "total_seats");
  const held = numeric("heldQuantity", "held_quantity", "heldSeats", "held_seats");
  const booked = numeric("bookedQuantity", "booked_quantity", "bookedSeats", "booked_seats");
  const available = numeric("availableQuantity", "available_quantity", "availableSeats", "available_seats") ??
    (capacity !== undefined && held !== undefined && booked !== undefined ? Math.max(0, capacity - held - booked) : undefined);
  if (capacity !== undefined) Object.assign(patch, { max_members: capacity, total_seats: capacity, seat_capacity: capacity });
  if (held !== undefined) Object.assign(patch, { held_quantity: held, held_seats: held });
  if (payload.availability_status) patch.availability_status = payload.availability_status;
  if (booked !== undefined) Object.assign(patch, { booked_quantity: booked, booked_seats: booked, member_count: booked });
  if (available !== undefined) Object.assign(patch, { available_seats: available, spots_left: available, available_spots: available });
  const status = payload.bookingStatus ?? payload.booking_status ?? payload.status;
  const joining = payload.joiningOpen ?? payload.joining_open;
  if (typeof status === "string") patch.booking_status = status;
  if (typeof joining === "boolean") patch.joining_open = joining;
  else if (status === "CLOSED" || status === "SOLD_OUT") patch.joining_open = false;
  else if (status === "OPEN") patch.joining_open = true;
  for (const key of ["booking_close_reason", "booking_close_label", "is_auto_closed"]) {
    if (Object.prototype.hasOwnProperty.call(payload, key)) patch[key] = payload[key];
  }
  const price = numeric("price_per_person", "price_per_person", "priceInr", "price_inr", "price");
  if (price !== undefined) Object.assign(patch, { price_per_person: price, unit_price: price, price });
  const sDate = payload.start_date || payload.startDate;
  const eDate = payload.end_date || payload.endDate;
  if (sDate && Number.isFinite(new Date(sDate).getTime())) {
    const sStr = new Date(sDate).toISOString().split("T")[0];
    patch.start_date = sStr;
    patch.travel_date = sStr;
  }
  if (eDate && Number.isFinite(new Date(eDate).getTime())) {
    patch.end_date = new Date(eDate).toISOString().split("T")[0];
  }
  if (sDate && eDate) {
    const d1 = new Date(sDate);
    const d2 = new Date(eDate);
    if (!isNaN(d1.getTime()) && !isNaN(d2.getTime())) {
      const days = Math.max(1, Math.round((d2.getTime() - d1.getTime()) / (1000 * 60 * 60 * 24)) + 1);
      const nights = Math.max(0, days - 1);
      patch.duration_days = days;
      patch.duration_nights = nights;
      patch.duration = `${days}D / ${nights}N`;
    }
  }
  return { ...trip, ...patch };
}
