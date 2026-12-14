import { useCallback, useEffect, useRef, useState } from "react";
import { useFocusEffect } from "@react-navigation/native";
import { AppState, AppStateStatus } from "react-native";
import { Chat, WSResponse } from "./chat";
import { useWebSocket } from "./WebSocketProvider";

export function useChatList(): Chat[] {
  const { socket, sendMessage } = useWebSocket();
  const [chatList, setChatList] = useState<Chat[]>([]);

  const sendMessageRef = useRef(sendMessage);
  sendMessageRef.current = sendMessage;

  useEffect(() => {
    if (!socket) return;

    const requestList = () => {
      sendMessageRef.current({ type: "get_chat_list" });
    };

    // Initial fetch
    if (socket.readyState === WebSocket.OPEN) {
      requestList();
    } else {
      socket.addEventListener("open", requestList, { once: true } as any);
    }

    const onMessage = (event: MessageEvent) => {
      try {
        const response: WSResponse = JSON.parse(event.data);

        // Update list when server pushes a full refresh
        if (response.type === "friend_list") {
          setChatList(response.payload);
          return;
        }


        if (response.type === "new_message") {
          requestList();
          return;
        }
      } catch (err) {
        console.warn("useChatList parse error:", err);
      }
    };

    socket.addEventListener("message", onMessage);
    return () => {
      socket.removeEventListener("message", onMessage);
      socket.removeEventListener("open", requestList);
    };
  }, [socket]);


  useEffect(() => {
    const handleAppState = (nextState: AppStateStatus) => {
      if (nextState === "active" && socket && socket.readyState === WebSocket.OPEN) {
        sendMessageRef.current({ type: "get_chat_list" });
      }
    };
    const sub = AppState.addEventListener("change", handleAppState);
    return () => sub.remove();
  }, [socket]);

  // Re-request the list every time the screen gains focus (e.g. coming back from a
  // chat), so a conversation started elsewhere is never missing until a reload.
  useFocusEffect(
    useCallback(() => {
      if (socket && socket.readyState === WebSocket.OPEN) {
        sendMessageRef.current({ type: "get_chat_list" });
      }
    }, [socket])
  );

  return chatList;
}
