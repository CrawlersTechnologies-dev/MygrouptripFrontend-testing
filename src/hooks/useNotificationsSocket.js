import { useEffect, useRef } from "react";
import { useDispatch } from "react-redux";
import { BACKEND_BASE } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { openBackendSocket, canReconnectSocket } from "@/lib/websocket";
import { addNotification, setNotifConnected } from "@/store/slices/notificationsSlice";

/**
 * Connects to /ws/notifications for the logged-in user.
 * Pushes new notifications into the redux store.
 */
export default function useNotificationsSocket(enabled = true) {
  const { user } = useAuth();
  const dispatch = useDispatch();
  const wsRef = useRef(null);
  const pingRef = useRef(null);

  useEffect(() => {
    if (!enabled || !user?.user_id || !BACKEND_BASE) return;
    // Auth via the httpOnly access_token cookie (same-site) sent with the
    // handshake. The JWT is never read from JS storage or put in the URL (B2, WEB-13).
    const path = "/api/ws/notifications";

    let cancelled = false;
    let reconnectTimer;

    const open = () => {
      if (cancelled) return;
      const ws = openBackendSocket(path);
      wsRef.current = ws;

      ws.onopen = () => {
        if (cancelled) return;
        dispatch(setNotifConnected(true));
        pingRef.current = setInterval(() => {
          if (ws.readyState === 1) ws.send(JSON.stringify({ type: "ping" }));
        }, 25000);
      };
      ws.onmessage = (ev) => {
        if (cancelled) return;
        try {
          const msg = JSON.parse(ev.data);
          if (msg.type === "notification" && msg.data) {
            dispatch(addNotification(msg.data));
          } else if (msg.type === "TICKET_AVAILABILITY_UPDATED" && (msg.payload || msg.data)) {
            window.dispatchEvent(new CustomEvent("mgt:ticket_update", { detail: msg.payload || msg.data }));
          } else if (msg.type === "sos_alert" && msg.data) {
            // Real-time SOS push — surface as a global toast
            window.dispatchEvent(new CustomEvent("mgt:sos", { detail: msg.data }));
          }
        } catch {}
      };
      ws.onclose = (event) => {
        if (cancelled) return;
        dispatch(setNotifConnected(false));
        if (pingRef.current) clearInterval(pingRef.current);
        if (!cancelled && canReconnectSocket(event)) reconnectTimer = setTimeout(open, 3000);
      };
      ws.onerror = () => { try { ws.close(); } catch {} };
    };
    open();

    return () => {
      cancelled = true;
      clearTimeout(reconnectTimer);
      dispatch(setNotifConnected(false));
      if (pingRef.current) clearInterval(pingRef.current);
      if (wsRef.current) {
        const w = wsRef.current; wsRef.current = null;
        try { w.close(); } catch {}
      }
    };
  }, [enabled, user?.user_id, dispatch]);
}
