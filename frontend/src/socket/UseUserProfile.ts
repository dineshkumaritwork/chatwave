import { useEffect, useState, useCallback } from "react";
import { useWebSocket } from "./WebSocketProvider";
import { User, WSResponse } from "./chat";

export function useUserProfile() {
  const { socket, sendMessage } = useWebSocket();
  const [userProfile, setUserProfile] = useState<User>();

  const refresh = useCallback(() => {
    if (socket && socket.readyState === WebSocket.OPEN) {
      sendMessage({ type: "set_user_profile" });
    }
  }, [socket, sendMessage]);

  useEffect(() => {
    if (!socket) return;

    const requestProfile = () => {
      sendMessage({ type: "set_user_profile" });
    };

    if (socket.readyState === WebSocket.OPEN) {
      requestProfile();
    } else {
      socket.addEventListener("open", requestProfile, { once: true } as any);
    }

    const onMessage = (event: MessageEvent) => {
      try {
        const response: WSResponse = JSON.parse(event.data);
        if (response.type === "user_profile") {
          console.log("user_profile received:", response.payload?.firstName);
          setUserProfile(response.payload);
        }
      } catch (err) {
        console.warn("useUserProfile parse error:", err);
      }
    };

    socket.addEventListener("message", onMessage);
    return () => {
      socket.removeEventListener("message", onMessage);
      socket.removeEventListener("open", requestProfile);
    };
  }, [socket, sendMessage]);

  return { userProfile, refresh };
}
