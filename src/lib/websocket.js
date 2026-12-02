import { BACKEND_BASE } from "@/lib/api";

// Browsers send the httpOnly access_token cookie in the handshake automatically
// (api.* is same-site with the web app). No token is read from JS storage (B2).
export function openBackendSocket(path) {
  const url = new URL(path, BACKEND_BASE);
  url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
  return new WebSocket(url.toString());
}

export function canReconnectSocket(event) {
  return ![4401, 4403, 1008].includes(event.code);
}
