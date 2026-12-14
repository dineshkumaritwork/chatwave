import { WS_BASE } from "../config";

import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

interface WebSocketContextValue {
  socket: WebSocket | null;
  isConnected: boolean;
  userId: number;
  sendMessage: (data: any) => void;
}

const WebSocketContext = createContext<WebSocketContextValue | null>(null);

export const WebSocketProvider: React.FC<{
  children: React.ReactNode;
  userId: number;
}> = ({ children, userId }) => {
  const [isConnected, setConnected] = useState(false);
 
  const [socket, setSocket] = useState<WebSocket | null>(null);
  const socketRef = useRef<WebSocket | null>(null);
  const pingIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [reconnectTick, setReconnectTick] = useState(0);
  const unmountedRef = useRef(false);
  // Message queue: holds messages sent while socket is still CONNECTING
  const queueRef = useRef<any[]>([]);

  useEffect(() => {
    unmountedRef.current = false;
    return () => { unmountedRef.current = true; };
  }, []);

  useEffect(() => {
    if (userId === 0) return;

    if (
      socketRef.current &&
      (socketRef.current.readyState === WebSocket.OPEN ||
        socketRef.current.readyState === WebSocket.CONNECTING)
    ) {
      return;
    }

    // ws:// or wss:// is derived from EXPO_PUBLIC_API_URL (see src/config.ts)
    const ws = new WebSocket(`${WS_BASE}?userId=${userId}`);
    socketRef.current = ws;

    ws.onopen = () => {
      if (unmountedRef.current) return;
      console.log("WebSocket connected...", new Date().toLocaleTimeString());
      setSocket(ws);
      setConnected(true);

      // Flush any messages that were queued while connecting
      const q = queueRef.current.splice(0);
      q.forEach((data) => {
        try { ws.send(JSON.stringify(data)); } catch (_) {}
      });

      if (pingIntervalRef.current) clearInterval(pingIntervalRef.current);
      pingIntervalRef.current = setInterval(() => {
        if (ws.readyState === WebSocket.OPEN) {
          console.log("Sending PING at", new Date().toLocaleTimeString());
          ws.send(JSON.stringify({ type: "PING" }));
        }
      }, 30000);
    };

    ws.onmessage = (event: MessageEvent) => {
      try {
        const response = JSON.parse(event.data);
        if (response.type === "PONG") {
          console.log("--> Received PONG at", new Date().toLocaleTimeString());
        }
      } catch (_) {}
    };

    const handleDisconnect = (reason: string) => {
      if (unmountedRef.current) return;
      console.log(`WebSocket ${reason}`, new Date().toLocaleTimeString());
      setConnected(false);
      setSocket(null);
      socketRef.current = null;

      if (pingIntervalRef.current) {
        clearInterval(pingIntervalRef.current);
        pingIntervalRef.current = null;
      }

      // Auto-reconnect after 2.5 s -->  handles Android backgrounding during
      // ImagePicker / DocumentPicker which briefly kills the socket
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = setTimeout(() => {
        if (!unmountedRef.current) {
          console.log("Attempting WebSocket reconnect...");
          setReconnectTick((t) => t + 1);
        }
      }, 2500);
    };

    ws.onclose = () => handleDisconnect("disconnected");
    ws.onerror = (error) => {
      console.log("WebSocket error:", error);
      handleDisconnect("error");
    };

    
    return () => {
      if (pingIntervalRef.current) {
        clearInterval(pingIntervalRef.current);
        pingIntervalRef.current = null;
      }
      if (reconnectTimerRef.current) {
        clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }
    };
  }, [userId, reconnectTick]);

  useEffect(() => {
    return () => {
      if (socketRef.current) {
        socketRef.current.onclose = null; // prevent reconnect loop
        socketRef.current.close();
        socketRef.current = null;
      }
    };
  }, [userId]);

  const sendMessage = (data: any) => {
    const payload = { ...data, userId };
    if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify(payload));
    } else if (
      socketRef.current &&
      socketRef.current.readyState === WebSocket.CONNECTING
    ) {
      console.log("WS still connecting, queuing:", data.type);
      queueRef.current.push(payload);
    } else {
      console.warn("Cannot send message - WebSocket not connected:", data.type);
    }
  };

  return (
    <WebSocketContext.Provider value={{ socket, isConnected, userId, sendMessage }}>
      {children}
    </WebSocketContext.Provider>
  );
};

export const useWebSocket = () => {
  const ctx = useContext(WebSocketContext);
  if (!ctx) throw new Error("useWebSocket must be used inside WebSocketProvider");
  return ctx;
};