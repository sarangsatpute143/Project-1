import { io, type Socket } from "socket.io-client";
import { API_URL } from "./apiClient";

let sharedSocket: Socket | null = null;

/**
 * Derives the Socket.IO server origin from the REST API URL (strips trailing `/api`).
 */
export function getSocketUrl(apiUrl = API_URL): string {
  const cleaned = String(apiUrl || "").trim().replace(/\/+$/, "");
  if (!cleaned) return "http://localhost:5000";
  return cleaned.replace(/\/api$/i, "") || "http://localhost:5000";
}

function readAuthToken(): string {
  try {
    return localStorage.getItem("mh_token") || "";
  } catch {
    return "";
  }
}

/**
 * Lazily returns a shared browser Socket.IO client authenticated with the latest JWT token.
 */
export function getSocket(): Socket | null {
  if (typeof window === "undefined") return null;

  if (!sharedSocket) {
    sharedSocket = io(getSocketUrl(), {
      withCredentials: true,
      reconnectionAttempts: 5,
      auth: (cb) => cb({ token: readAuthToken() }),
    });
  }

  return sharedSocket;
}

/**
 * Re-establishes the Socket.IO connection after login or logout so rooms see the updated JWT.
 */
export function reconnectSocket(): void {
  if (!sharedSocket) return;
  if (sharedSocket.connected) {
    sharedSocket.disconnect();
  }
  sharedSocket.connect();
}

export interface SubscribeSocketOptions {
  joinEvent?: string;
  joinPayload?: unknown;
  listeners?: Record<string, (payload: Record<string, unknown>) => void>;
}

/**
 * Joins a Socket.IO room (and re-joins on reconnect) and registers event handlers.
 */
export function subscribeSocket({
  joinEvent,
  joinPayload,
  listeners = {},
}: SubscribeSocketOptions = {}): () => void {
  const socket = getSocket();
  if (!socket) return () => {};

  const joinRoom = () => {
    if (!joinEvent) return;
    if (joinPayload !== undefined) {
      socket.emit(joinEvent, joinPayload);
    } else {
      socket.emit(joinEvent);
    }
  };

  if (socket.connected) {
    joinRoom();
  }
  socket.on("connect", joinRoom);

  const entries = Object.entries(listeners).filter(
    ([, handler]) => typeof handler === "function",
  );
  for (const [eventName, handler] of entries) {
    socket.on(eventName, handler);
  }

  return () => {
    socket.off("connect", joinRoom);
    for (const [eventName, handler] of entries) {
      socket.off(eventName, handler);
    }
  };
}
