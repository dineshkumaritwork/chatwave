import { useEffect, useRef, useState } from "react";
import { useWebSocket } from "./WebSocketProvider";
import { Chat, User, WSResponse } from "./chat";

// ---------helpers

function isValidMediaUrl(url: any): boolean {
  if (!url) return false;
  const s = String(url).trim();
  return s !== "" && s !== "null" && s !== "undefined";
}

function hasContent(msg: any): boolean {
  const hasText = msg.message != null && String(msg.message).trim() !== "";
  const hasMedia = isValidMediaUrl(msg.mediaUrl);
  return hasText || hasMedia;
}

function mapMessage(msg: any, friendId: number): Chat {
  return {
    id: msg.id,
    message: msg.message || "",
    mediaUrl: isValidMediaUrl(msg.mediaUrl) ? String(msg.mediaUrl).trim() : "",
    fileName: msg.fileName || "",
    fileSize: msg.fileSize != null ? String(msg.fileSize) : "",
    duration: msg.duration || 0,
    mediaType: msg.mediaType || "",
    status: msg.status || "DELIVERED",
    createdAt: msg.createdAt,
    updatedAt: msg.updatedAt,
    from: msg.from,
    to: msg.to,
    friendId: msg.from?.id === friendId ? msg.from.id : (msg.to?.id ?? friendId),
    friendName:
      msg.from?.id === friendId
        ? `${msg.from.firstName} ${msg.from.lastName}`
        : `${msg.to?.firstName ?? ""} ${msg.to?.lastName ?? ""}`,
    friendFirstName:
      msg.from?.id === friendId ? msg.from.firstName : (msg.to?.firstName ?? ""),
    lastMessage: msg.message || "",
    lastTimeStamp: msg.updatedAt,
    unreadCount: 0,
    profileImage:
      msg.from?.id === friendId
        ? msg.from.profileImage
        : (msg.to?.profileImage ?? ""),
  };
}

// HOOK-----------------------------
export function useSingleChat(friendId: number) {
  const { socket, sendMessage } = useWebSocket();
  const [messages, setMessages] = useState<Chat[]>([]);
  const [friend, setFriend] = useState<User | null>(null);

 
  const loadedForFriendRef = useRef<number | null>(null);

  useEffect(() => {
    if (!socket) {
      
      return;
    }

    console.log("Requesting chat data for friend:", friendId);

    // Only clear messages when switching to a different conversation
    if (loadedForFriendRef.current !== friendId) {
      setMessages([]);
      setFriend(null);
      loadedForFriendRef.current = friendId;
    }

    const requestData = () => {
      sendMessage({ type: "get_single_chat", friendId });
      sendMessage({ type: "get_friend_data", friendId });
    };

    if (socket.readyState === WebSocket.OPEN) {
      requestData();
    } else {
      socket.addEventListener("open", requestData, { once: true } as any);
    }

    const onMessage = (event: MessageEvent) => {
      try {
        const response: WSResponse = JSON.parse(event.data);
        console.log("WS received:", response.type);

        if (response.type === "single_chat") {
          if (!Array.isArray(response.payload)) return;
          const valid = response.payload
            .filter((msg: any) => {
              if (!msg.from || !msg.to) return false;
              if (!hasContent(msg)) return false;
              return true;
            })
            .map((msg: any) => mapMessage(msg, friendId));
          console.log(`Loaded ${valid.length} messages`);
          setMessages(valid);
        }

        if (response.type === "friend_data") {
          if (response.payload) setFriend(response.payload);
        }

        if (response.type === "new_message") {
          const newMsg = response.payload;
          if (!newMsg.from || !newMsg.to) return;
          if (newMsg.from.id !== friendId && newMsg.to.id !== friendId) return;
          if (!hasContent(newMsg)) return;

          setMessages((prev) => {
            if (prev.some((m) => m.id === newMsg.id)) return prev;
            return [mapMessage(newMsg, friendId), ...prev];
          });
        }

        if (response.type === "friend_status_update") {
          const s = response.payload;
          if (s.userId === friendId) {
            setFriend((prev) => {
              if (!prev) return null;
              return { ...prev, status: s.status, updatedAt: s.updatedAt || prev.updatedAt };
            });
          }
        }
      } catch (error) {
        console.error("Error processing WS message:", error);
      }
    };

    socket.addEventListener("message", onMessage);
    return () => {
      socket.removeEventListener("message", onMessage);
      socket.removeEventListener("open", requestData);
    };
  }, [socket, friendId, sendMessage]);

  return { messages, friend };
}
