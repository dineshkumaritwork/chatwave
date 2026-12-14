import { useWebSocket } from "./WebSocketProvider";

export function useSendChat() {
  const { sendMessage } = useWebSocket();

  return (toUserId: number, message: string) => {
    sendMessage({
      type: "send_message",
      toUserId,
      message,
    });
  };
}
