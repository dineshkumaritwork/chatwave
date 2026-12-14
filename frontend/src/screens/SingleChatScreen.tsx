import { NativeStackScreenProps } from "@react-navigation/native-stack";
import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  FlatList,
  Image,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Modal,
  Pressable,
  Dimensions,
  ActivityIndicator,
  Keyboard,
  Linking,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { RootStack } from "../../App";
import { Ionicons } from "@expo/vector-icons";
import { Chat } from "../socket/chat";
import { formatChatTime } from "../util/DateFormatter";
import { useColorScheme } from "nativewind";
import { useSendChat } from "../socket/UseSendChat";
import { useSingleChat } from "../socket/UseSingleChat";
import { useMediaUpload } from "../socket/UseMediaUploads";
import { useWebSocket } from "../socket/WebSocketProvider";

type SingleChatScreenProps = NativeStackScreenProps<RootStack, "SingleChatScreen">;

const { width, height } = Dimensions.get("window");

// ─── Types ────────────────────────────────────────────────────────────────────

interface OptimisticMessage {
  id: string;
  tempId: string;
  message?: string;
  createdAt: string;
  from: { id: string | number };
  status: "SENDING" | "FAILED";
  mediaUrl?: string;
  localUri?: string;
  fileName?: string;
  fileSize?: string;
  duration?: number;
  mediaType?: "image" | "video" | "file" | "document" | "";
  isLocal?: boolean;
  timestamp: number;
}

type MessageItem = Chat | OptimisticMessage;

// ─── Media type detection ─────────────────────────────────────────────────────

const IMAGE_EXTS = [".jpg", ".jpeg", ".png", ".gif", ".webp", ".bmp"];
const VIDEO_EXTS = [".mp4", ".mov", ".avi", ".webm", ".mkv", ".3gp"];

function detectMediaType(
  mediaUrl: string,
  fileName: string,
  mediaType?: string
): "image" | "video" | "file" | null {
  const url = (mediaUrl || "").trim();
  if (!url || url === "null") return null;

  if (mediaType && mediaType !== "" && mediaType !== "null") {
    const t = mediaType.toLowerCase();
    if (t === "image") return "image";
    if (t === "video") return "video";
    if (t === "file" || t === "document") return "file";
  }

  const name = (fileName || "").toLowerCase();
  const urlLower = url.toLowerCase();

  if (IMAGE_EXTS.some((ext) => name.endsWith(ext) || urlLower.includes(ext))) return "image";
  if (VIDEO_EXTS.some((ext) => name.endsWith(ext) || urlLower.includes(ext))) return "video";
  return "file";
}

// ─── Fullscreen image viewer ──────────────────────────────────────────────────

function ImageViewerModal({
  uri, visible, onClose,
}: {
  uri: string; visible: boolean; onClose: () => void;
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.95)", alignItems: "center", justifyContent: "center" }}>
        <TouchableOpacity onPress={onClose} style={{ position: "absolute", top: 48, right: 20, zIndex: 10, padding: 8, backgroundColor: "rgba(0,0,0,0.5)", borderRadius: 20 }}>
          <Ionicons name="close" size={28} color="white" />
        </TouchableOpacity>
        <Image source={{ uri }} style={{ width, height: height * 0.8 }} resizeMode="contain" />
      </View>
    </Modal>
  );
}

// ─── Main screen ──────────────────────────────────────────────────────────────

export default function SingleChatScreen({ route, navigation }: SingleChatScreenProps) {
  const { chatId, friendName, lastSeenTime, profileImage } = route.params;
  const singleChat = useSingleChat(chatId);
  const messages = singleChat.messages;
  const friend = singleChat.friend;
  const sendMessage = useSendChat();
  const { sendMessage: wsSend } = useWebSocket();
  const { uploading, uploadProgress, uploadImage, uploadVideo, uploadDocument, takePhoto } = useMediaUpload();

  const [input, setInput] = useState("");
  const [showAttachMenu, setShowAttachMenu] = useState(false);
  const [optimisticMessages, setOptimisticMessages] = useState<OptimisticMessage[]>([]);
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";
  const flatListRef = useRef<FlatList>(null);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [viewerUri, setViewerUri] = useState("");
  const [viewerVisible, setViewerVisible] = useState(false);


  useEffect(() => {
    wsSend({ type: "get_chat_list" });
  }, [chatId]);

  // ── Keyboard ──────────────────────────────────────────────────────────────
  useEffect(() => {
    type KBEvent = { endCoordinates: { height: number } | undefined };
    const onShow = (e: KBEvent) => setKeyboardHeight(e.endCoordinates?.height ?? 0);
    const onHide = () => setKeyboardHeight(0);
    const showSub = Keyboard.addListener("keyboardDidShow", onShow as any);
    const hideSub = Keyboard.addListener("keyboardDidHide", onHide);
    return () => { showSub.remove(); hideSub.remove(); };
  }, []);


  const seenServerIdsRef = useRef(new Set<number | string>());

  useEffect(() => {
    if (messages.length === 0) return;

// find new server msgs
    const newServerMessages = messages.filter(
      (m) => !seenServerIdsRef.current.has(m.id)
    );

    // Mark them all as seen
    newServerMessages.forEach((m) => seenServerIdsRef.current.add(m.id));

    if (newServerMessages.length === 0) return;

    setOptimisticMessages((prev) => {
      if (prev.length === 0) return prev;

      const now = Date.now();
      const serverTexts = new Set(
        messages.filter((m) => m.message?.trim()).map((m) => m.message.trim())
      );

      // New server msgs that carry media (confirms our upload)
      const newMediaMessages = newServerMessages.filter(
        (m) => m.mediaUrl && m.mediaUrl.trim() !== ""
      );

      // For each new server media message, we wnna remove one pending
      // isLocal optimistic entry. Track how many we've consumed.
      let mediaConfirmationsLeft = newMediaMessages.length;

      return prev.filter((opt) => {
        // Always expire stale entries
        if (now - opt.timestamp > 60_000) return false;

        // Text: match by content
        if (opt.message?.trim()) {
          if (serverTexts.has(opt.message.trim())) return false;
        }

        // Media (isLocal=true): consume one confirmation per new server media msg
        if (opt.isLocal && mediaConfirmationsLeft > 0) {
          mediaConfirmationsLeft--;
          return false; // drop this optimistic entry
        }

        // Media (isLocal=false, has server URL already): exact URL match
        if (opt.mediaUrl && !opt.isLocal) {
          const serverUrls = new Set(messages.map((m) => m.mediaUrl?.trim()).filter(Boolean));
          if (serverUrls.has(opt.mediaUrl.trim())) return false;
        }

        return true;
      });
    });
  }, [messages]);

  // ── Header helpers ────────────────────────────────────────────────────────
  const getHeaderProfileImage = () => {
    if (friend?.profileImage?.trim() && !friend.profileImage.includes("undefined") && !friend.profileImage.includes("null")) {
      return friend.profileImage;
    }
    if (profileImage?.trim() && !profileImage.includes("undefined") && !profileImage.includes("null") && !profileImage.includes("ui-avatars")) {
      return profileImage;
    }
    const name = friend ? `${friend.firstName || ""} ${friend.lastName || ""}`.trim() : friendName;
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=random&bold=true`;
  };

  const getDisplayName = () =>
    friend ? `${friend.firstName || ""} ${friend.lastName || ""}`.trim() || friendName : friendName;

  const getLastSeen = () => {
    if (friend?.status === "ONLINE") return "Online";
    if (friend?.updatedAt) return `Last seen ${formatChatTime(friend.updatedAt)}`;
    return lastSeenTime || "Offline";
  };

  // ── Send text ─────────────────────────────────────────────────────────────
  const handleSendChat = () => {
    if (!input.trim()) return;
    const messageText = input.trim();
    const timestamp = Date.now();
    const tempId = `temp-${timestamp}`;
    setOptimisticMessages((prev) => [
      {
        id: tempId, tempId, message: messageText,
        createdAt: new Date().toISOString(),
        from: { id: "me" }, status: "SENDING", mediaUrl: "", timestamp,
      },
      ...prev,
    ]);
    setInput("");
    try {
      sendMessage(chatId, messageText);
    } catch (error) {
      console.error("Failed to send:", error);
      setOptimisticMessages((prev) =>
        prev.map((m) => m.tempId === tempId ? { ...m, status: "FAILED" as const } : m)
      );
    }
  };

  // ── Local optimistic preview for media ───────────────────────────────────
  const handleLocalPreview = useCallback(
    (uri: string, type: "image" | "video" | "file" = "image") => {
      const timestamp = Date.now();
      const tempId = `temp-media-${timestamp}`;
      setOptimisticMessages((prev) => [
        {
          id: tempId, tempId, message: "",
          createdAt: new Date().toISOString(),
          from: { id: "me" }, status: "SENDING",
          mediaUrl: uri, localUri: uri,
          fileName: type === "image" ? "photo.jpg" : type === "video" ? "video.mp4" : "document",
          isLocal: true, mediaType: type, timestamp,
        },
        ...prev,
      ]);
    },
    []
  );

  // ── Media handlers ────────────────────────────────────────────────────────
  const pickImageHandler = async () => {
    setShowAttachMenu(false);
    try { await uploadImage(chatId, undefined, (uri) => handleLocalPreview(uri, "image")); }
    catch (e) { console.error("Image upload failed:", e); }
  };
  const pickVideoHandler = async () => {
    setShowAttachMenu(false);
    try { await uploadVideo(chatId, undefined, (uri) => handleLocalPreview(uri, "video")); }
    catch (e) { console.error("Video upload failed:", e); }
  };
  const takePhotoHandler = async () => {
    setShowAttachMenu(false);
    try { await takePhoto(chatId, undefined, (uri) => handleLocalPreview(uri, "image")); }
    catch (e) { console.error("Photo capture failed:", e); }
  };
  const pickDocument = async () => {
    setShowAttachMenu(false);
    try { await uploadDocument(chatId, undefined, (uri) => handleLocalPreview(uri, "file")); }
    catch (e) { console.error("Document upload failed:", e); }
  };

  // ── Retry ─────────────────────────────────────────────────────────────────
  const retryMessage = (tempId: string) => {
    const failed = optimisticMessages.find((m) => m.tempId === tempId);
    if (!failed?.message) return;
    setOptimisticMessages((prev) =>
      prev.map((m) => m.tempId === tempId ? { ...m, status: "SENDING" as const } : m)
    );
    sendMessage(chatId, failed.message);
  };

  // ── Open media ────────────────────────────────────────────────────────────
  const openMedia = (item: MessageItem) => {
    const url = (item.mediaUrl || "").trim();
    if (!url || url === "null") return;
    if ((item as OptimisticMessage).isLocal) return; // still uploading
    const type = detectMediaType(url, (item as any).fileName || "", (item as any).mediaType);
    if (type === "image") { setViewerUri(url); setViewerVisible(true); }
    else Linking.openURL(url).catch((e) => console.error("Cannot open:", e));
  };

  // ── Render image bubble ───────────────────────────────────────────────────
  const renderImageBubble = (item: MessageItem, rawUrl: string, isUploading: boolean) => {
    const THUMB = width * 0.62;
    return (
      <TouchableOpacity
        activeOpacity={isUploading ? 1 : 0.9}
        onPress={() => !isUploading && openMedia(item)}
        style={{ width: THUMB, height: THUMB, borderRadius: 12, overflow: "hidden", backgroundColor: "#18181b" }}
      >
        <Image source={{ uri: rawUrl }} style={{ width: "100%", height: "100%" }} resizeMode="cover" />
        {isUploading && (
          <View style={{
            position: "absolute", top: 0, left: 0, right: 0, bottom: 0,
            backgroundColor: "rgba(0,0,0,0.5)", alignItems: "center", justifyContent: "center",
          }}>
            <ActivityIndicator size="large" color="white" />
            <Text style={{ color: "white", marginTop: 8, fontSize: 13, fontWeight: "600" }}>Uploading…</Text>
          </View>
        )}
      </TouchableOpacity>
    );
  };

  // ── Render video bubble ───────────────────────────────────────────────────
  const renderVideoBubble = (item: MessageItem, isUploading: boolean) => {
    const THUMB = width * 0.62;
    return (
      <TouchableOpacity
        activeOpacity={isUploading ? 1 : 0.85}
        onPress={() => !isUploading && openMedia(item)}
        style={{ width: THUMB, height: THUMB * 0.6, borderRadius: 12, overflow: "hidden", backgroundColor: "#18181b", alignItems: "center", justifyContent: "center" }}
      >
        {isUploading ? (
          <>
            <ActivityIndicator size="large" color="white" />
            <Text style={{ color: "white", marginTop: 8, fontSize: 13, fontWeight: "600" }}>Uploading…</Text>
          </>
        ) : (
          <>
            <Ionicons name="play-circle" size={60} color="white" />
            {(item as any).duration ? (
              <Text style={{ color: "white", marginTop: 8, fontSize: 13 }}>{(item as any).duration}s</Text>
            ) : null}
          </>
        )}
      </TouchableOpacity>
    );
  };

  // ── Render file/document bubble ───────────────────────────────────────────
  const renderFileBubble = (item: MessageItem, isMe: boolean, isUploading: boolean, isSending: boolean, isFailed: boolean) => {
    return (
      <TouchableOpacity
        activeOpacity={isUploading ? 1 : 0.85}
        onPress={() => !isUploading && openMedia(item)}
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 12,
          padding: 14,
          backgroundColor: isMe ? "#10b981" : isDark ? "#27272a" : "#e2e8f0",
          borderRadius: 16,
          borderBottomRightRadius: isMe ? 4 : 16,
          borderBottomLeftRadius: isMe ? 16 : 4,
          maxWidth: width * 0.72,
          opacity: isSending ? 0.9 : isFailed ? 0.5 : 1,
        }}
      >
        {/* Icon */}
        <View style={{
          width: 48, height: 48, borderRadius: 12,
          backgroundColor: isMe ? "rgba(255,255,255,0.2)" : isDark ? "#52525b" : "#cbd5e1",
          alignItems: "center", justifyContent: "center", flexShrink: 0,
        }}>
          {isUploading ? (
            <ActivityIndicator size="small" color={isMe ? "white" : "#10b981"} />
          ) : (
            <Ionicons
              name={((item as any).fileName || "").toLowerCase().endsWith(".pdf") ? "document-text" : "document-attach"}
              size={26}
              color={isMe ? "white" : isDark ? "#a1a1aa" : "#475569"}
            />
          )}
        </View>

        {/* Info */}
        <View style={{ flex: 1 }}>
          <Text
            style={{ color: isMe ? "white" : isDark ? "#f1f5f9" : "#0f172a", fontWeight: "600", fontSize: 14 }}
            numberOfLines={2}
          >
            {(item as any).fileName || "Document"}
          </Text>
          <Text style={{ color: isMe ? "rgba(255,255,255,0.7)" : isDark ? "#a1a1aa" : "#64748b", fontSize: 12, marginTop: 2 }}>
            {isUploading
              ? "Uploading…"
              : (item as any).fileSize
              ? (item as any).fileSize
              : "Tap to open"}
          </Text>
        </View>

        {/* Arrow icon when ready */}
        {!isUploading && (
          <Ionicons
            name="arrow-down-circle-outline"
            size={22}
            color={isMe ? "rgba(255,255,255,0.7)" : isDark ? "#a1a1aa" : "#94a3b8"}
          />
        )}

        {/* Timestamp + status row inside the card */}
        <View style={{ position: "absolute", bottom: 6, right: 10, flexDirection: "row", alignItems: "center", gap: 3 }}>
          <Text style={{ fontSize: 10, color: isMe ? "rgba(255,255,255,0.6)" : isDark ? "#71717a" : "#94a3b8" }}>
            {formatChatTime(item.createdAt)}
          </Text>
          {isMe && (
            <Ionicons
              name={isSending ? "time-outline" : item.status === "READ" || item.status === "DELIVERED" ? "checkmark-done" : "checkmark"}
              size={13}
              color={isMe ? "rgba(255,255,255,0.6)" : "#94a3b8"}
            />
          )}
        </View>
      </TouchableOpacity>
    );
  };

  // ── Render single message row ───────────────────────────────────
  const renderItem = ({ item }: { item: MessageItem }) => {
    const isOptimistic = "tempId" in item && !!item.tempId;
    const isMe = isOptimistic || item.from?.id !== chatId;
    const rawUrl = (item.mediaUrl || "").trim();
    const hasMedia = rawUrl && rawUrl !== "null";
    const hasText = item.message && item.message.trim() !== "";
    const isSending = item.status === "SENDING";
    const isFailed = item.status === "FAILED";
    const isUploading = !!(item as OptimisticMessage).isLocal;

    if (!hasMedia && !hasText) return null;

    const mediaType = hasMedia
      ? detectMediaType(rawUrl, (item as any).fileName || "", (item as any).mediaType)
      : null;

    // File cards render as self-contained
    if (mediaType === "file") {
      return (
        <View style={{ alignSelf: isMe ? "flex-end" : "flex-start", marginVertical: 4 }}>
          {renderFileBubble(item, isMe, isUploading, isSending, isFailed)}
        </View>
      );
    }

    const bubbleBg = isMe ? "#10b981" : isDark ? "#27272a" : "#e2e8f0";

    return (
      <View style={{
        alignSelf: isMe ? "flex-end" : "flex-start",
        maxWidth: "80%",
        marginVertical: 4,
        paddingHorizontal: hasMedia ? 6 : 14,
        paddingVertical: hasMedia ? 6 : 10,
        backgroundColor: bubbleBg,
        borderRadius: 18,
        borderBottomRightRadius: isMe ? 4 : 18,
        borderBottomLeftRadius: isMe ? 18 : 4,
        opacity: isSending ? 0.9 : isFailed ? 0.5 : 1,
      }}>
        {mediaType === "image"
          ? renderImageBubble(item, rawUrl, isUploading)
          : mediaType === "video"
          ? renderVideoBubble(item, isUploading)
          : hasText
          ? (
            <Text style={{ fontSize: 15, color: isMe ? "white" : isDark ? "white" : "#0f172a" }}>
              {item.message}
            </Text>
          )
          : null}

{/* timestamp  */}
        <View style={{ flexDirection: "row", justifyContent: "flex-end", alignItems: "center", marginTop: 4, gap: 4 }}>
          {isFailed ? (
            <TouchableOpacity
              onPress={() => isOptimistic && "tempId" in item && item.tempId && retryMessage(item.tempId)}
              style={{ flexDirection: "row", alignItems: "center", gap: 4 }}
            >
              <Text style={{ fontSize: 11, color: "#f87171" }}>Failed — tap to retry</Text>
              <Ionicons name="refresh" size={14} color="#f87171" />
            </TouchableOpacity>
          ) : (
            <>
              <Text style={{ fontSize: 11, fontStyle: "italic", color: isMe ? "#d1fae5" : isDark ? "#a1a1aa" : "#64748b" }}>
                {formatChatTime(item.createdAt)}
              </Text>
              {isMe && (
                <Ionicons
                  name={isSending ? "time-outline" : item.status === "READ" || item.status === "DELIVERED" ? "checkmark-done" : "checkmark"}
                  size={16}
                  color={isSending ? "#a7f3d0" : item.status === "READ" ? "#6ee7b7" : "#a7f3d0"}
                />
              )}
            </>
          )}
        </View>
      </View>
    );
  };

  // ── Merge optimistic + server messages ────────────────────────────────────
  const allMessages = React.useMemo((): MessageItem[] => {
    const combined: MessageItem[] = [...optimisticMessages, ...messages];
    const seenIds = new Set<string | number>();
    return combined.filter((msg) => {
      const id = "tempId" in msg && msg.tempId ? msg.tempId : (msg as Chat).id;
      if (seenIds.has(id)) return false;
      seenIds.add(id);
      return true;
    });
  }, [optimisticMessages, messages]);

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <View style={{ flex: 1, backgroundColor: isDark ? "#18181b" : "#f8fafc" }}>
      <KeyboardAvoidingView
        style={{ flex: 1, marginBottom: Platform.OS === "android" ? keyboardHeight : 0 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <StatusBar backgroundColor={isDark ? "#18181b" : "#ffffff"} barStyle={isDark ? "light-content" : "dark-content"} />

        {/* Header */}
        <SafeAreaView edges={["top"]} style={{ backgroundColor: isDark ? "#18181b" : "#ffffff" }}>
          <View style={{
            flexDirection: "row", alignItems: "center",
            paddingHorizontal: 16, paddingVertical: 12,
            backgroundColor: isDark ? "#18181b" : "#ffffff",
            borderBottomWidth: 1, borderBottomColor: isDark ? "#3f3f46" : "#e2e8f0",
          }}>
            <TouchableOpacity onPress={() => navigation.goBack()} style={{ marginRight: 12 }}>
              <Ionicons name="arrow-back" size={24} color={isDark ? "#f1f5f9" : "#1e293b"} />
            </TouchableOpacity>

            <TouchableOpacity style={{ flexDirection: "row", alignItems: "center", flex: 1, gap: 12 }}>
              <View style={{ position: "relative" }}>
                <View style={{ height: 44, width: 44, borderRadius: 22, overflow: "hidden", borderWidth: 2, borderColor: isDark ? "#52525b" : "#cbd5e1" }}>
                  <Image source={{ uri: getHeaderProfileImage() }} style={{ height: 44, width: 44 }} />
                </View>
                {friend?.status === "ONLINE" && (
                  <View style={{ position: "absolute", bottom: 0, right: 0, height: 12, width: 12, backgroundColor: "#22c55e", borderRadius: 6, borderWidth: 2, borderColor: isDark ? "#18181b" : "#ffffff" }} />
                )}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: "700", fontSize: 16, color: isDark ? "#f8fafc" : "#0f172a" }} numberOfLines={1}>{getDisplayName()}</Text>
                <Text style={{ fontSize: 12, fontWeight: "500", color: friend?.status === "ONLINE" ? "#22c55e" : isDark ? "#a1a1aa" : "#64748b" }}>{getLastSeen()}</Text>
              </View>
            </TouchableOpacity>

            <View style={{ flexDirection: "row", gap: 20, alignItems: "center" }}>
              <TouchableOpacity><Ionicons name="ellipsis-vertical" size={24} color={isDark ? "#f1f5f9" : "#1e293b"} /></TouchableOpacity>
            </View>
          </View>
        </SafeAreaView>

        {/* Message list */}
        <FlatList
          ref={flatListRef}
          data={allMessages}
          renderItem={renderItem}
          style={{ flex: 1, paddingHorizontal: 12 }}
          inverted
          keyExtractor={(item, index) => {
            if ("tempId" in item && item.tempId) return item.tempId;
            return `${(item as Chat).id}-${index}`;
          }}
          contentContainerStyle={{ paddingBottom: 10, paddingTop: 10 }}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        />

        {/* Global upload overlay */}
        {uploading && (
          <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(0,0,0,0.35)", alignItems: "center", justifyContent: "center", zIndex: 50 }}>
            <View style={{ backgroundColor: isDark ? "#3f3f46" : "#ffffff", padding: 28, borderRadius: 20, alignItems: "center", minWidth: 180 }}>
              <ActivityIndicator size="large" color="#10b981" />
              <Text style={{ marginTop: 16, fontSize: 15, fontWeight: "600", color: isDark ? "#f8fafc" : "#0f172a" }}>
                {uploadProgress > 0 ? `Uploading ${uploadProgress}%` : "Uploading…"}
              </Text>
            </View>
          </View>
        )}

        {/* Input bar */}
        <SafeAreaView edges={["bottom"]}>
          <View style={{ flexDirection: "row", alignItems: "flex-end", padding: 12, backgroundColor: isDark ? "#18181b" : "#ffffff", borderTopWidth: 1, borderTopColor: isDark ? "#3f3f46" : "#e2e8f0" }}>
            <TouchableOpacity style={{ marginRight: 8, marginBottom: 8 }} onPress={() => setShowAttachMenu(true)}>
              <Ionicons name="add-circle" size={30} color="#10b981" />
            </TouchableOpacity>
            <TextInput
              value={input} onChangeText={setInput} multiline
              placeholder="Type a message…" placeholderTextColor={isDark ? "#71717a" : "#94a3b8"}
              style={{ flex: 1, minHeight: 44, maxHeight: 128, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 24, fontSize: 15, backgroundColor: isDark ? "#3f3f46" : "#f1f5f9", color: isDark ? "#f8fafc" : "#0f172a" }}
            />
            <TouchableOpacity
              style={{ width: 48, height: 48, alignItems: "center", justifyContent: "center", borderRadius: 24, marginLeft: 8, backgroundColor: input.trim() ? "#059669" : isDark ? "#3f3f46" : "#e2e8f0" }}
              onPress={handleSendChat} disabled={!input.trim()}
            >
              <Ionicons name="send" size={20} color={input.trim() ? "white" : isDark ? "#71717a" : "#94a3b8"} />
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </KeyboardAvoidingView>

      {/* Attach menu */}
      <Modal animationType="slide" transparent visible={showAttachMenu} onRequestClose={() => setShowAttachMenu(false)}>
        <Pressable style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.5)" }} onPress={() => setShowAttachMenu(false)}>
          <Pressable style={{ position: "absolute", bottom: 0, left: 0, right: 0 }} onPress={(e) => e.stopPropagation()}>
            <View style={{ backgroundColor: isDark ? "#18181b" : "#ffffff", borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: 40 }}>
              <View style={{ height: 4, width: 64, backgroundColor: "#cbd5e1", borderRadius: 2, alignSelf: "center", marginBottom: 24 }} />
              <Text style={{ fontSize: 20, fontWeight: "700", marginBottom: 24, color: isDark ? "#f8fafc" : "#0f172a" }}>Share Media</Text>
              <View style={{ gap: 12 }}>
                <AttachOption icon="camera" color="#ef4444" label="Camera" sublabel="Take a photo" isDark={isDark} onPress={takePhotoHandler} />
                <AttachOption icon="images" color="#a855f7" label="Photos" sublabel="Choose from gallery" isDark={isDark} onPress={pickImageHandler} />
                <AttachOption icon="videocam" color="#f59e0b" label="Video" sublabel="Share a video" isDark={isDark} onPress={pickVideoHandler} />
                <AttachOption icon="document-attach" color="#10b981" label="Document" sublabel="PDF, Word, Excel…" isDark={isDark} onPress={pickDocument} />
              </View>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Fullscreen image viewer */}
      <ImageViewerModal uri={viewerUri} visible={viewerVisible} onClose={() => setViewerVisible(false)} />
    </View>
  );
}

// ─── Attach option row ────────────────────────────────────────────────────────

function AttachOption({ icon, color, label, sublabel, isDark, onPress }: {
  icon: keyof typeof Ionicons.glyphMap;
  color: string; label: string; sublabel: string; isDark: boolean; onPress: () => void;
}) {
  return (
    <TouchableOpacity
      activeOpacity={0.75}
      style={{ flexDirection: "row", alignItems: "center", padding: 16, borderRadius: 16, backgroundColor: isDark ? "#3f3f46" : "#f1f5f9" }}
      onPress={onPress}
    >
      <View style={{ height: 48, width: 48, backgroundColor: color, borderRadius: 24, alignItems: "center", justifyContent: "center", marginRight: 16 }}>
        <Ionicons name={icon} size={24} color="white" />
      </View>
      <View>
        <Text style={{ fontWeight: "600", fontSize: 15, color: isDark ? "#f8fafc" : "#0f172a" }}>{label}</Text>
        <Text style={{ fontSize: 13, color: isDark ? "#a1a1aa" : "#64748b" }}>{sublabel}</Text>
      </View>
    </TouchableOpacity>
  );
}