import { API_BASE } from "../config";
import { useState, useContext, useRef, useCallback } from "react";
import { useWebSocket } from "./WebSocketProvider";
import * as ImagePicker from "expo-image-picker";
import * as DocumentPicker from "expo-document-picker";
import { ALERT_TYPE, Toast } from "react-native-alert-notification";
import { AuthContext } from "../components/AuthProvider";

const API_URL = API_BASE;

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatFileSize(bytes: number): string {
  if (!bytes || bytes <= 0) return "0 KB";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getMimeType(
  fileName: string,
  mediaCategory: "image" | "video" | "document"
): string {
  const name = fileName.toLowerCase();
  if (mediaCategory === "image") {
    if (name.endsWith(".png")) return "image/png";
    if (name.endsWith(".gif")) return "image/gif";
    if (name.endsWith(".webp")) return "image/webp";
    return "image/jpeg";
  }
  if (mediaCategory === "video") {
    if (name.endsWith(".mov")) return "video/quicktime";
    if (name.endsWith(".webm")) return "video/webm";
    if (name.endsWith(".avi")) return "video/x-msvideo";
    return "video/mp4";
  }
  // document / generic
  if (name.endsWith(".pdf")) return "application/pdf";
  if (name.endsWith(".doc")) return "application/msword";
  if (name.endsWith(".docx"))
    return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  if (name.endsWith(".xls")) return "application/vnd.ms-excel";
  if (name.endsWith(".xlsx"))
    return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
  if (name.endsWith(".txt")) return "text/plain";
  return "application/octet-stream";
}

// ─── Upload result type ───────────────────────────────

interface UploadResult {
  success: boolean;
  mediaUrl?: string;   // server-side remote URL
  fileName?: string;
  fileSize?: string;
}

// ─── Hook ──────────────────────────────────

export function useMediaUpload() {
  const { sendMessage } = useWebSocket();
  const auth = useContext(AuthContext);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  // Guard against calling setState after unmount
  const mountedRef = useRef(true);
  const safeSetUploading = (v: boolean) => {
    if (mountedRef.current) setUploading(v);
  };

  // ── Core upload ───────────────────────────────────────
  const uploadToServer = async (
    uri: string,
    mediaCategory: "image" | "video" | "document",
    fileName: string,
    fileSize: number
  ): Promise<UploadResult> => {
    try {
      const formData = new FormData();

      const mimeType = getMimeType(fileName, mediaCategory);
      const file = { uri, type: mimeType, name: fileName } as any;

      formData.append("file", file);
    
      formData.append(
        "type",
        mediaCategory === "document" ? "file" : mediaCategory
      );
      formData.append("userId", auth?.userId?.toString() ?? "0");

      console.log(
        `Uploading ${mediaCategory} → ${API_URL}/MediaUploadServlet`
      );

   
      const response = await fetch(`${API_URL}/MediaUploadServlet`, {
        method: "POST",
        body: formData,
        headers: { Accept: "application/json" },
      });

      console.log("Upload response status:", response.status);
      const responseText = await response.text();
      console.log("Upload response body:", responseText);

      if (!response.ok) {
        console.error("Server error:", response.status, responseText);
        return { success: false };
      }

      try {
        const data = JSON.parse(responseText);

        // Normalise fileSize to a human-readable string
        if (data.success && typeof data.fileSize === "number") {
          data.fileSize = formatFileSize(data.fileSize);
        }
        if (data.success && !data.fileSize) {
          data.fileSize = formatFileSize(fileSize);
        }

        return data as UploadResult;
      } catch (parseError) {
        console.error("JSON parse error:", parseError, "Body:", responseText);
        return { success: false };
      }
    } catch (error) {
      console.error("Network/upload error:", error);
      return { success: false };
    }
  };

  // ── uploadImage ────────────────────────────────────
  const uploadImage = async (
    toUserId: number,
    caption?: string,
    onLocalUriAvailable?: (uri: string) => void
  ) => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: false,
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];

        if (onLocalUriAvailable) onLocalUriAvailable(asset.uri);

        safeSetUploading(true);
        const uploadResult = await uploadToServer(
          asset.uri,
          "image",
          asset.fileName || "photo.jpg",
          asset.fileSize || 0
        );
        safeSetUploading(false);

        if (uploadResult.success && uploadResult.mediaUrl) {
          sendMessage({
            type: "send_message",
            toUserId,
            message: caption || "",
            mediaUrl: uploadResult.mediaUrl,
            fileName: uploadResult.fileName || "photo.jpg",
            fileSize:
              uploadResult.fileSize ||
              formatFileSize(asset.fileSize || 0),
            mediaType: "image",
          });

          Toast.show({
            type: ALERT_TYPE.SUCCESS,
            title: "Sent",
            textBody: "Image sent successfully",
          });
          return { success: true, localUri: asset.uri };
        } else {
          Toast.show({
            type: ALERT_TYPE.DANGER,
            title: "Error",
            textBody: "Failed to upload image",
          });
          return { success: false, localUri: asset.uri };
        }
      }
      return { success: false };
    } catch (error) {
      safeSetUploading(false);
      console.error("Image upload error:", error);
      Toast.show({
        type: ALERT_TYPE.DANGER,
        title: "Error",
        textBody: "Failed to send image",
      });
      return { success: false };
    }
  };

  // ────────── uploadVideo ───────────────────────────────────────────────────────────
  const uploadVideo = async (
    toUserId: number,
    caption?: string,
    onLocalUriAvailable?: (uri: string) => void
  ) => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["videos"],
        allowsEditing: false,
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];

        if (onLocalUriAvailable) onLocalUriAvailable(asset.uri);

        safeSetUploading(true);
        const uploadResult = await uploadToServer(
          asset.uri,
          "video",
          asset.fileName || "video.mp4",
          asset.fileSize || 0
        );
        safeSetUploading(false);

        if (uploadResult.success && uploadResult.mediaUrl) {
          sendMessage({
            type: "send_message",
            toUserId,
            message: caption || "",
            mediaUrl: uploadResult.mediaUrl,
            fileName:
              uploadResult.fileName || asset.fileName || "video.mp4",
            fileSize:
              uploadResult.fileSize ||
              formatFileSize(asset.fileSize || 0),
            duration: asset.duration
              ? Math.round(asset.duration / 1000)
              : 0,
            mediaType: "video",
          });

          Toast.show({
            type: ALERT_TYPE.SUCCESS,
            title: "Sent",
            textBody: "Video sent successfully",
          });
          return { success: true, localUri: asset.uri, isVideo: true };
        } else {
          Toast.show({
            type: ALERT_TYPE.DANGER,
            title: "Error",
            textBody: "Failed to upload video",
          });
          return { success: false, localUri: asset.uri, isVideo: true };
        }
      }
      return { success: false };
    } catch (error) {
      safeSetUploading(false);
      console.error("Video upload error:", error);
      Toast.show({
        type: ALERT_TYPE.DANGER,
        title: "Error",
        textBody: "Failed to send video",
      });
      return { success: false };
    }
  };

  // ── uploadDocument ────────────────────────────────────────────────────────
  const uploadDocument = async (
    toUserId: number,
    caption?: string,
    onLocalUriAvailable?: (uri: string) => void
  ) => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: "*/*",
        copyToCacheDirectory: true,
      });

      if (!result.canceled) {
        const file =
          (result.assets && result.assets[0]) || (result as any);

        if (!file?.uri) {
          Toast.show({
            type: ALERT_TYPE.WARNING,
            title: "No file",
            textBody: "No file was selected.",
          });
          return { success: false };
        }

        // Show local preview immediately
        if (onLocalUriAvailable) onLocalUriAvailable(file.uri);

        safeSetUploading(true);
        const uploadResult = await uploadToServer(
          file.uri,
          "document",
          file.name || "document",
          file.size || 0
        );
        safeSetUploading(false);

        if (uploadResult.success && uploadResult.mediaUrl) {
          sendMessage({
            type: "send_message",
            toUserId,
            message: caption || "",
            mediaUrl: uploadResult.mediaUrl,
            fileName:
              uploadResult.fileName || file.name || "document",
            fileSize:
              uploadResult.fileSize || formatFileSize(file.size || 0),
            
            mediaType: "file",
          });

          Toast.show({
            type: ALERT_TYPE.SUCCESS,
            title: "Sent",
            textBody: "Document sent successfully",
          });
          return { success: true, localUri: file.uri };
        } else {
          Toast.show({
            type: ALERT_TYPE.DANGER,
            title: "Error",
            textBody: "Failed to upload document",
          });
          return { success: false, localUri: file.uri };
        }
      }
      return { success: false };
    } catch (error) {
      safeSetUploading(false);
      console.error("Document upload error:", error);
      Toast.show({
        type: ALERT_TYPE.DANGER,
        title: "Error",
        textBody: "Failed to send document",
      });
      return { success: false };
    }
  };

  // ── takePhoto (camera) ────────────────────────────
  const takePhoto = async (
    toUserId: number,
    caption?: string,
    onLocalUriAvailable?: (uri: string) => void
  ) => {
    try {
      const { granted } =
        await ImagePicker.requestCameraPermissionsAsync();

      if (!granted) {
        Toast.show({
          type: ALERT_TYPE.WARNING,
          title: "Permission Required",
          textBody: "Camera permission is required to take photos",
        });
        return { success: false };
      }

      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: false,
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];

        if (onLocalUriAvailable) onLocalUriAvailable(asset.uri);

        safeSetUploading(true);
        const uploadResult = await uploadToServer(
          asset.uri,
          "image",
          
          asset.fileName || `photo_${Date.now()}.jpg`,
          asset.fileSize || 0
        );
        safeSetUploading(false);

        if (uploadResult.success && uploadResult.mediaUrl) {
          sendMessage({
            type: "send_message",
            toUserId,
            message: caption || "",
            mediaUrl: uploadResult.mediaUrl,
            fileName: uploadResult.fileName || "photo.jpg",
            fileSize:
              uploadResult.fileSize ||
              formatFileSize(asset.fileSize || 0),
            mediaType: "image",
          });

          Toast.show({
            type: ALERT_TYPE.SUCCESS,
            title: "Sent",
            textBody: "Photo sent successfully",
          });
          return { success: true, localUri: asset.uri };
        } else {
          Toast.show({
            type: ALERT_TYPE.DANGER,
            title: "Error",
            textBody: "Failed to upload photo",
          });
          return { success: false, localUri: asset.uri };
        }
      }
      return { success: false };
    } catch (error) {
      safeSetUploading(false);
      console.error("Camera error:", error);
      Toast.show({
        type: ALERT_TYPE.DANGER,
        title: "Error",
        textBody: "Failed to take photo",
      });
      return { success: false };
    }
  };

  return {
    uploading,
    uploadProgress,
    uploadImage,
    uploadVideo,
    uploadDocument,
    takePhoto,
  };
}