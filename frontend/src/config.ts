/**
 * Single source of truth for the backend address.
 * Set EXPO_PUBLIC_API_URL in frontend/.env (see .env.example), e.g.
 *   https://abcd.ngrok-free.app     (HTTPS tunnel  -> WebSocket uses wss://)
 *   http://192.168.1.20:8080        (LAN           -> WebSocket uses ws://)

 */
let base = (process.env.EXPO_PUBLIC_API_URL ?? "").trim().replace(/\/+$/, "");

if (base && !/^https?:\/\//i.test(base)) {
  base = "https://" + base;
}

if (!base) {
  console.warn("EXPO_PUBLIC_API_URL is not set. Copy .env.example to .env and restart Expo with: npx expo start -c");
}

/** e.g. https://abcd.ngrok-free.app */
export const BASE_URL = base;

/** HTTP endpoints: API_BASE + "/UserController" */
export const API_BASE = `${base}/ChatWave`;

/** https -> wss, http -> ws */
export const WS_BASE = `${base.replace(/^http/i, "ws")}/ChatWave/chat`;
