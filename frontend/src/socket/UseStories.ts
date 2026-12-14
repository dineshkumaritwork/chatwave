import { useCallback, useEffect, useRef, useState } from "react";
import { useWebSocket } from "./WebSocketProvider";
import { Story, WSResponse } from "./chat";
import { ALERT_TYPE, Toast } from "react-native-alert-notification";

export function useStories() {
  
  const { socket, sendMessage } = useWebSocket();
  const [stories, setStories] = useState<Story[]>([]);
  const [loading, setLoading] = useState(true);


  // Track whether we've already requested stories for this socket instance
  // so reconnects don't fire duplicate requests
  const requestedRef = useRef(false);
  const loadingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Stable refresh helper — can be called from outside
  const refreshStories = useCallback(() => {
    sendMessage({ type: "get_stories" });
  }, [sendMessage]);

  useEffect(() => {
    if (!socket) {
      // Socket gone (reconnecting): reset so we request again on reconnect
      requestedRef.current = false;
      return;
    }

    // Only fire the initial request once per socket instance
    if (!requestedRef.current) {
      console.log("Requesting stories from server...");
      requestedRef.current = true;
      setLoading(true);
      sendMessage({ type: "get_stories" });

      if (loadingTimeoutRef.current) clearTimeout(loadingTimeoutRef.current);
      loadingTimeoutRef.current = setTimeout(() => {
        console.warn("Stories loading timeout — no server response in 10s");
        setLoading(false);
      }, 10000);
    }

    const onMessage = (event: MessageEvent) => {
      try {
        const response: WSResponse = JSON.parse(event.data);

        switch (response.type) {
          case "stories_list": {
            console.log("Received stories list:", response.payload?.length ?? 0);

            if (loadingTimeoutRef.current) {
              clearTimeout(loadingTimeoutRef.current);
              loadingTimeoutRef.current = null;
            }

            setStories(response.payload || []);
            setLoading(false);
            break;
          }

          case "new_story_notification": {
            console.log("New story notification — refreshing...");
            refreshStories();
            Toast.show({
              type: ALERT_TYPE.INFO,
              title: "New Story",
              textBody: "Someone posted a new story!",
            });
            break;
          }

          case "story_upload_response": {
            console.log("Story upload response:", response.payload);

            if (response.payload?.success) {
              Toast.show({
                type: ALERT_TYPE.SUCCESS,
                title: "Success",
                textBody: "Story posted successfully!",
              });
              // Small delay so the server finishes saving before we re-fetch
              setTimeout(refreshStories, 600);
            } else {
              console.error("Story upload failed:", response.payload?.message);
              Toast.show({
                type: ALERT_TYPE.DANGER,
                title: "Upload Failed",
                textBody: response.payload?.message || "Failed to post story",
              });
            }
            break;
          }

          case "story_deleted": {
            console.log("Story deleted:", response.payload);
            if (response.payload?.success) {
              setStories((prev) =>
                prev.filter((s) => s.id !== response.payload.storyId)
              );
              Toast.show({
                type: ALERT_TYPE.SUCCESS,
                title: "Deleted",
                textBody: "Story deleted successfully",
              });
            }
            break;
          }
        }
      } catch (error) {
        console.error("Error handling story message:", error);
      }
    };

    socket.addEventListener("message", onMessage);
    return () => {
      socket.removeEventListener("message", onMessage);
    };
  }, [socket, sendMessage, refreshStories]);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (loadingTimeoutRef.current) clearTimeout(loadingTimeoutRef.current);
    };
  }, []);

  const uploadStory = useCallback(
    (
      contentType: "TEXT" | "IMAGE" | "VIDEO",
      contentText?: string,
      mediaUrl?: string,
      duration?: number
    ) => {
      console.log("Uploading story via WebSocket:", { contentType, contentText, mediaUrl, duration });
      sendMessage({
        type: "upload_story",
        contentType,
        contentText,
        mediaUrl,
        duration: Math.max(1, duration || 5),
      });
    },
    [sendMessage]
  );

  const deleteStory = useCallback(
    (storyId: number) => {
      console.log("Deleting story:", storyId);
      sendMessage({ type: "delete_story", storyId });
    },
    [sendMessage]
  );

  const viewStory = useCallback(
    (storyId: number) => {
      console.log("Viewing story:", storyId);
      sendMessage({ type: "view_story", storyId });
    },
    [sendMessage]
  );

  return {
    stories,
    loading,
    uploadStory,
    deleteStory,
    viewStory,
    refreshStories,
  };
}
