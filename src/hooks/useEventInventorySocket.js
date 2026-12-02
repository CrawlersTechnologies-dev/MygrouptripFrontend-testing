import { useEffect, useRef } from "react";
import { BACKEND_BASE } from "@/lib/api";

/**
 * Connects to /api/ws/events/:event_id to receive real-time ticket inventory updates.
 */
export default function useEventInventorySocket(eventId, onInventoryUpdate, enabled = true) {
  const wsRef = useRef(null);
  const pingRef = useRef(null);
  const onUpdateRef = useRef(onInventoryUpdate);

  useEffect(() => {
    onUpdateRef.current = onInventoryUpdate;
  }, [onInventoryUpdate]);

  useEffect(() => {
    if (!enabled || !eventId || !BACKEND_BASE) return;

    const wsProto = BACKEND_BASE.startsWith("https") ? "wss" : "ws";
    const wsHost = BACKEND_BASE.replace(/^https?:\/\//, "");
    // Auth rides on the httpOnly cookie sent with the handshake (B2).
    const subprotocol = undefined;
    const url = `${wsProto}://${wsHost}/api/ws/events/${eventId}`;

    let cancelled = false;

    const open = () => {
      if (cancelled) return;
      const ws = subprotocol ? new WebSocket(url, subprotocol) : new WebSocket(url);
      wsRef.current = ws;

      ws.onopen = () => {
        if (ws.readyState === 1) {
          ws.send(JSON.stringify({ type: "JOIN_EVENT_ROOM", event_id: eventId }));
        }

        pingRef.current = setInterval(() => {
          if (ws.readyState === 1) {
            ws.send(JSON.stringify({ type: "ping" }));
          }
        }, 25000);
      };

      ws.onmessage = (ev) => {
        try {
          const msg = JSON.parse(ev.data);
          const ptype = msg.type;
          if (ptype === "TICKET_AVAILABILITY_UPDATED" || ptype === "EVENT_UPDATED" || ptype === "EVENT_DELETED") {
            const payload = msg.payload || msg.data || msg;
            if (payload) {
              window.dispatchEvent(new CustomEvent("mgt:ticket_update", { detail: payload }));
              if (onUpdateRef.current) {
                onUpdateRef.current(payload);
              }
            }
          }
        } catch {
          /* ignore */
        }
      };

      ws.onclose = () => {
        if (pingRef.current) clearInterval(pingRef.current);
        if (!cancelled) {
          setTimeout(open, 3000);
        }
      };

      ws.onerror = () => {
        try {
          ws.close();
        } catch {
          /* ignore */
        }
      };
    };

    open();

    return () => {
      cancelled = true;
      if (pingRef.current) clearInterval(pingRef.current);
      if (wsRef.current) {
        try {
          wsRef.current.close();
        } catch {
          /* ignore */
        }
      }
    };
  }, [enabled, eventId]);
}
