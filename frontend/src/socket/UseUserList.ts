import { useCallback, useEffect, useRef, useState } from "react";
import { useFocusEffect } from "@react-navigation/native";
import { useWebSocket } from "./WebSocketProvider";
import { User, WSResponse } from "./chat";

export function useUserList() {
  const { socket, sendMessage } = useWebSocket();
  const [users, setUsers] = useState<User[]>([]);

  useEffect(() => {
    if (!socket) return;

 
    const requestUsers = () => {
      sendMessage({ type: "get_all_users" });
    };

    if (socket.readyState === WebSocket.OPEN) {
      requestUsers();
    } else {
      // Wait for open event
      socket.addEventListener("open", requestUsers, { once: true } as any);
    }

    const onMessage = (event: MessageEvent) => {
      try {
        const response: WSResponse = JSON.parse(event.data);
        if (response.type === "all_users") {
          console.log(response);
          setUsers(response.payload);
        }
      } catch (err) {
        console.warn("useUserList parse error:", err);
      }
    };

    socket.addEventListener("message", onMessage);
    return () => {
      socket.removeEventListener("message", onMessage);
      socket.removeEventListener("open", requestUsers);
    };
  }, [socket]);

  
  const sendRef = useRef(sendMessage);
  sendRef.current = sendMessage;
  useFocusEffect(
    useCallback(() => {
      if (socket && socket.readyState === WebSocket.OPEN) {
        sendRef.current({ type: "get_all_users" });
      }
    }, [socket])
  );

  return users;
}
