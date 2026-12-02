import { useEffect, useRef, useCallback } from "react";
import { useDispatch } from "react-redux";
import { BACKEND_BASE } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { openBackendSocket, canReconnectSocket } from "@/lib/websocket";
import { setTrackConnected, upsertLocation } from "@/store/slices/liveTrackingSlice";

// Event name prefixes that mean "the roster or a member's role changed".
// Matched by prefix so a new backend event (e.g. member_role_demoted) is
// picked up without another frontend change.
const MEMBERSHIP_EVENT_PREFIXES = ["member_", "membership_", "role_", "ownership_", "leader_"];

/**
 * Connects to /ws/trips/:tripId/track to receive real-time member locations.
 * Returns a `sendLocation(coords)` callback to broadcast own location.
 */
export default function useLiveTrackingSocket(tripId, enabled = true, roomId = tripId) {
  const { user } = useAuth();
  const dispatch = useDispatch();
  const wsRef = useRef(null);
  const pingRef = useRef(null);

  useEffect(() => {
    if (!enabled || !tripId || !roomId || !user?.user_id || !BACKEND_BASE) return;
    // Auth via the httpOnly access_token cookie (same-site). Never put the JWT
    // in the URL query string (WEB-13).
    const path = `/api/ws/trips/${encodeURIComponent(roomId)}/track`;

    let cancelled = false;
    let reconnectTimer;

    const open = () => {
      if (cancelled) return;
      const ws = openBackendSocket(path);
      wsRef.current = ws;
      ws.onopen = () => {
        if (cancelled) return;
        dispatch(setTrackConnected({ tripId, connected: true }));
        pingRef.current = setInterval(() => {
          if (ws.readyState === 1) ws.send(JSON.stringify({ type: "ping" }));
        }, 25000);
      };
      ws.onmessage = (ev) => {
        if (cancelled) return;
        try {
          const msg = JSON.parse(ev.data);
          if (msg.type === "location" && msg.data) {
            dispatch(upsertLocation({ tripId, location: msg.data }));
          } else if (msg.type === "sos" && msg.data) {
            // Real-time SOS broadcast — surface immediately
            window.dispatchEvent(new CustomEvent("mgt:sos", { detail: msg.data }));
          } else if (msg.type === "sos_resolved" && msg.data) {
            window.dispatchEvent(new CustomEvent("mgt:sos_resolved", { detail: msg.data }));
          } else if (msg.type === "convoy_started" || msg.type === "convoy_stopped" || msg.type === "convoy_order") {
            window.dispatchEvent(new CustomEvent(`mgt:${msg.type}`, { detail: msg.data }));
          } else if (msg.type && (msg.type.startsWith("poll_") || msg.type.startsWith("checklist_"))) {
            window.dispatchEvent(new CustomEvent(`mgt:${msg.type}`, { detail: msg.data }));
          } else if (msg.type && MEMBERSHIP_EVENT_PREFIXES.some((p) => msg.type.startsWith(p))) {
            // Membership/role/ownership changes. The server owns this state, so
            // listeners refetch rather than patching from the payload — the
            // event is only a "something changed, go ask the API" signal.
            window.dispatchEvent(new CustomEvent(`mgt:${msg.type}`, { detail: msg.data }));
          }
        } catch { }
      };
      ws.onclose = (event) => {
        if (cancelled) return;
        dispatch(setTrackConnected({ tripId, connected: false }));
        if (pingRef.current) clearInterval(pingRef.current);
        if (!cancelled && canReconnectSocket(event)) reconnectTimer = setTimeout(open, 3000);
      };
      ws.onerror = () => { try { ws.close(); } catch { } };
    };
    open();

    return () => {
      cancelled = true;
      clearTimeout(reconnectTimer);
      dispatch(setTrackConnected({ tripId, connected: false }));
      if (pingRef.current) clearInterval(pingRef.current);
      if (wsRef.current) {
        const w = wsRef.current; wsRef.current = null;
        try { w.close(); } catch { }
      }
    };
  }, [tripId, roomId, enabled, user?.user_id, dispatch]);

  const sendLocation = useCallback((coords) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === 1) {
      ws.send(JSON.stringify({
        type: "location",
        lat: coords.lat,
        lng: coords.lng,
        speed: coords.speed || 0,
        heading: coords.heading || 0,
      }));
      return true;
    }
    return false;
  }, []);

  return { sendLocation };
}
