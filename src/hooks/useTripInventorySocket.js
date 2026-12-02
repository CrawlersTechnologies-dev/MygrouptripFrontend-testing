import { useEffect, useRef, useState } from "react";
import { BACKEND_BASE, getDepartureAvailability, getTourDepartures } from "@/lib/api";
import { openBackendSocket, canReconnectSocket } from "@/lib/websocket";
import { applyTripInventory } from "@/lib/tripInventory";

const EMPTY_INVENTORY = {
  totalCapacity: null, heldQuantity: 0, bookedQuantity: 0,
  availableQuantity: null, bookingStatus: "OPEN", joiningOpen: true, isClosed: false,
};
const INVENTORY_EVENTS = new Set([
  "INITIAL_STATE", "BOOKING_CONFIRMED", "BOOKING_STATUS_CHANGED",
  "BOOKING_HOLD_UPDATED", "BOOKING_HOLD_RELEASED", "INVENTORY_UPDATED", "TRIP_INVENTORY_UPDATED",
]);

// One socket per detail/list page, not per trip card. Empty tripId subscribes to
// the existing public aggregate channel; detail pages pass the database ID.
export default function useTripInventorySocket(tripId, onInventoryUpdate, enabled = true) {
  const [inventory, setInventory] = useState(EMPTY_INVENTORY);
  const onUpdateRef = useRef(onInventoryUpdate);
  useEffect(() => { onUpdateRef.current = onInventoryUpdate; }, [onInventoryUpdate]);

  useEffect(() => {
    setInventory(EMPTY_INVENTORY);
    if (!enabled || !BACKEND_BASE) return;
    const path = tripId ? `/api/ws/trips/${encodeURIComponent(tripId)}/inventory` : "/api/ws/trips/inventory";
    let cancelled = false;
    let socket;
    let pingTimer;
    let reconnectTimer;
    let refreshTimer;
    let refreshing = false;
    let dirty = false;
    const pending = new Map();
    const seenEvents = new Set();
    const deliver = (payload, type) => {
      if (cancelled) return;
      onUpdateRef.current?.(payload, type);
      window.dispatchEvent(new CustomEvent("mgt:trip_inventory_update", { detail: { ...payload, eventType: type } }));
    };
    // Events are invalidation hints. Coalesce requests and discard responses superseded in flight.
    const refresh = async () => {
      if (cancelled) return;
      if (refreshing) { dirty = true; return; }
      refreshing = true;
      do {
        dirty = false;
        try {
          const requests = [...pending.values()];
          pending.clear();
          if (tripId) {
            const response = await getTourDepartures(tripId);
            const rows = Array.isArray(response) ? response : response.departures || [];
            if (!dirty) rows.forEach(row => deliver({ ...row, tripId, departureId: row.departure_id, bookingStatus: row.status }, "INVENTORY_UPDATED"));
          } else {
            const rows = await Promise.all(requests.map(async hint => ({ ...await getDepartureAvailability(hint.departureId || hint.departure_id), tripId: hint.tripId || hint.trip_id })));
            if (!dirty) rows.forEach(row => deliver({ ...row, departureId: row.departure_id, bookingStatus: row.status }, "INVENTORY_UPDATED"));
            if (!requests.length && !dirty) deliver({ refresh_required: true }, "INVENTORY_REFRESH_REQUIRED");
          }
          if (dirty) requests.forEach(hint => pending.set(hint.departureId || hint.departure_id, hint));
        } catch { /* Preserve last known values; retry on the next event, focus or poll. */ }
      } while (dirty && !cancelled);
      refreshing = false;
    };
    const scheduleRefresh = () => { if (refreshing) dirty = true; clearTimeout(refreshTimer); refreshTimer = setTimeout(refresh, 100); };
    const onFocus = () => { if (!document.hidden) scheduleRefresh(); };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onFocus);
    const inventoryPoll = setInterval(onFocus, 15000);
    const open = () => {
      if (cancelled) return;
      const ws = openBackendSocket(path);
      socket = ws;
      ws.onopen = () => {
        if (cancelled) return;
        scheduleRefresh();
        // Retain the existing room and keepalive protocol.
        pingTimer = setInterval(() => {
          if (ws.readyState === 1) ws.send(JSON.stringify({ type: "ping" }));
        }, 25000);
      };
      ws.onmessage = event => {
        if (cancelled) return;
        try {
          const msg = JSON.parse(event.data);
          if (!INVENTORY_EVENTS.has(msg.type)) return;
          const payload = msg.payload || msg.data || msg;
          if (msg.event_id) {
            if (seenEvents.has(msg.event_id)) return;
            seenEvents.add(msg.event_id);
            if (seenEvents.size > 200) seenEvents.delete(seenEvents.values().next().value);
          }
          const id = payload.tripId || payload.trip_id;
          if (payload.departureId || payload.departure_id) {
            pending.set(payload.departureId || payload.departure_id, payload);
            scheduleRefresh();
            return;
          }
          if (!id || (tripId && id !== tripId)) return;
          if (tripId) {
            setInventory(previous => {
              const updated = applyTripInventory({
                trip_id: tripId, max_members: previous.totalCapacity,
                held_quantity: previous.heldQuantity, member_count: previous.bookedQuantity,
                available_seats: previous.availableQuantity, booking_status: previous.bookingStatus,
                joining_open: previous.joiningOpen,
              }, payload);
              return {
                totalCapacity: updated.max_members, heldQuantity: updated.held_quantity,
                bookedQuantity: updated.member_count, availableQuantity: updated.available_seats,
                bookingStatus: updated.booking_status, joiningOpen: updated.joining_open,
                isClosed: updated.booking_status === "CLOSED" || updated.joining_open === false,
              };
            });
          }
          deliver(payload, msg.type);
        } catch { /* Ignore malformed frames; retain the last known inventory. */ }
      };
      ws.onclose = event => {
        clearInterval(pingTimer);
        if (!cancelled && canReconnectSocket(event)) reconnectTimer = setTimeout(open, 3000);
      };
      ws.onerror = () => { try { ws.close(); } catch { } };
    };
    open();
    return () => {
      cancelled = true;
      clearInterval(pingTimer);
      clearTimeout(reconnectTimer);
      clearTimeout(refreshTimer);
      clearInterval(inventoryPoll);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onFocus);
      try { socket?.close(); } catch { }
    };
  }, [tripId, enabled]);
  return inventory;
}
