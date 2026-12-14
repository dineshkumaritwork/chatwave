import { API_BASE } from "../config";
import React, { useEffect, useState, useContext } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Modal,
  TextInput,
  Pressable,
  Alert,
  StatusBar,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStack } from "../../App";
import { useColorScheme } from "nativewind";
import { Ionicons } from "@expo/vector-icons";
import { useStories } from "../socket/UseStories";
import * as ImagePicker from "expo-image-picker";
import { AuthContext } from "../components/AuthProvider";

interface StoryGroup {
  userId: number;
  userName: string;
  userImage: string;
  stories: any[];
  isMyStory: boolean;
}

export default function StoriesTabScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStack, "StoriesScreen">>();
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";
  const insets = useSafeAreaInsets();
  const auth = useContext(AuthContext);
  const myUserId = auth?.userId;

  const { stories, loading, uploadStory } = useStories();

  const [showUploadModal, setShowUploadModal] = useState(false);
  const [textStoryContent, setTextStoryContent] = useState("");
  const [storyGroups, setStoryGroups] = useState<StoryGroup[]>([]);
  const [uploading, setUploading] = useState(false);


  useEffect(() => {
    if (!stories || stories.length === 0) {
      setStoryGroups([]);
      return;
    }

    const grouped = new Map<number, StoryGroup>();

    stories.forEach((story) => {
      const userId: number = story.user?.id ?? story.userId;

      const isMyStory = myUserId != null && userId === Number(myUserId);

      if (!grouped.has(userId)) {
        const firstName = story.user?.firstName ?? "User";
        const lastName = story.user?.lastName ?? "";
        grouped.set(userId, {
          userId,
          userName: `${firstName} ${lastName}`.trim(),
          userImage:
            story.user?.profileImage ||
            `https://ui-avatars.com/api/?name=${encodeURIComponent(firstName)}&background=random&bold=true`,
          stories: [],
          isMyStory,
        });
      }

      if (myUserId != null) {
        grouped.get(userId)!.isMyStory = userId === Number(myUserId);
      }

      grouped.get(userId)!.stories.push(story);
    });

    grouped.forEach((group) => {
      group.stories.sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    });

    const groupedArray = Array.from(grouped.values()).sort((a, b) => {
      if (a.isMyStory && !b.isMyStory) return -1;
      if (!a.isMyStory && b.isMyStory) return 1;
      return (
        new Date(b.stories[0].createdAt).getTime() -
        new Date(a.stories[0].createdAt).getTime()
      );
    });

    setStoryGroups(groupedArray);
  }, [stories, myUserId]);

  const openStoryViewer = (group: StoryGroup, index = 0) => {
    navigation.navigate("StoriesScreen", {
      stories: group.stories,
      initialIndex: index,
      userName: group.isMyStory ? "Your Story" : group.userName,
      userImage: group.userImage,
      isMyStory: group.isMyStory,
    });
  };

  const handleMyStoryPress = (group: StoryGroup) => {
    Alert.alert("Your Story", "What would you like to do?", [
      { text: "View Story", onPress: () => openStoryViewer(group) },
      { text: "Add New Story", onPress: () => setShowUploadModal(true) },
      { text: "Cancel", style: "cancel" },
    ]);
  };

  const handleUploadTextStory = () => {
    if (!textStoryContent.trim()) {
      Alert.alert("Error", "Please enter some text for your story");
      return;
    }
    uploadStory("TEXT", textStoryContent.trim(), undefined, 5);
    setTextStoryContent("");
    setShowUploadModal(false);
  };

  const uploadImageToServer = async (
    asset: ImagePicker.ImagePickerAsset
  ): Promise<string | null> => {
    const formData = new FormData();
    formData.append("file", { uri: asset.uri, type: "image/jpeg", name: asset.fileName || "story.jpg" } as any);
    formData.append("type", "image");
    formData.append("userId", String(myUserId ?? 0));

    const API_URL = API_BASE;
    const response = await fetch(`${API_URL}/StoryUploadServlet`, {
      method: "POST",
      body: formData,
      headers: { Accept: "application/json" },
    });
    const data = await response.json();
    if (data.success && data.mediaUrl) return data.mediaUrl as string;
    throw new Error(data.message || "Upload failed");
  };

  const handleUploadImageStory = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        quality: 0.8,
      });
      if (!result.canceled && result.assets[0]) {
        setShowUploadModal(false);
        setUploading(true);
        try {
          const mediaUrl = await uploadImageToServer(result.assets[0]);
          if (mediaUrl) uploadStory("IMAGE", undefined, mediaUrl, 5);
        } catch (err: any) {
          Alert.alert("Upload Error", err.message || "Failed to upload image");
        } finally {
          setUploading(false);
        }
      }
    } catch (error: any) {
      setUploading(false);
      Alert.alert("Error", "Failed to open gallery: " + error.message);
    }
  };

  const handleTakePhotoStory = async () => {
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        Alert.alert("Permission Required", "Camera permission is required to take photos");
        return;
      }
      const result = await ImagePicker.launchCameraAsync({ allowsEditing: true, quality: 0.8 });
      if (!result.canceled && result.assets[0]) {
        setShowUploadModal(false);
        setUploading(true);
        try {
          const mediaUrl = await uploadImageToServer(result.assets[0]);
          if (mediaUrl) uploadStory("IMAGE", undefined, mediaUrl, 5);
        } catch (err: any) {
          Alert.alert("Upload Error", err.message || "Failed to upload photo");
        } finally {
          setUploading(false);
        }
      }
    } catch (error: any) {
      setUploading(false);
      Alert.alert("Error", "Failed to open camera: " + error.message);
    }
  };

  const renderStoryGroup = ({ item }: { item: StoryGroup }) => (
    <TouchableOpacity
      style={{ marginRight: 16, alignItems: "center" }}
      onPress={() => item.isMyStory ? handleMyStoryPress(item) : openStoryViewer(item)}
    >
      <View style={{
        width: 80, height: 80, borderRadius: 40,
        borderWidth: 3,
        borderColor: item.isMyStory ? "#22c55e" : "#10b981",
        padding: 3,
        overflow: "hidden",
      }}>
        <Image
          source={{ uri: item.userImage }}
          style={{ width: "100%", height: "100%", borderRadius: 37 }}
        />
      </View>
      <Text style={{
        fontSize: 12, marginTop: 6,
        color: isDark ? "#e2e8f0" : "#475569",
        fontWeight: item.isMyStory ? "700" : "500",
        maxWidth: 80,
      }} numberOfLines={1}>
        {item.isMyStory ? "Your Story" : item.userName}
      </Text>
      {item.isMyStory && (
        <View style={{
          position: "absolute", bottom: 22, right: 0,
          width: 24, height: 24, borderRadius: 12,
          backgroundColor: "#22c55e",
          justifyContent: "center", alignItems: "center",
          borderWidth: 2, borderColor: isDark ? "#18181b" : "#ffffff",
        }}>
          <Ionicons name="add" size={16} color="white" />
        </View>
      )}
    </TouchableOpacity>
  );

  if (loading) {
    return (
      // FIX: SafeAreaView so spinner also respects status bar
      <SafeAreaView style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: isDark ? "#18181b" : "#f8fafc" }} edges={["top"]}>
        <StatusBar barStyle={isDark ? "light-content" : "dark-content"} backgroundColor={isDark ? "#18181b" : "#ffffff"} />
        <ActivityIndicator size="large" color="#10b981" />
        <Text style={{ marginTop: 16, color: isDark ? "#a1a1aa" : "#64748b", fontSize: 16 }}>
          Loading Stories...
        </Text>
      </SafeAreaView>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: isDark ? "#18181b" : "#f8fafc" }}>
      <StatusBar
        barStyle={isDark ? "light-content" : "dark-content"}
        backgroundColor={isDark ? "#18181b" : "#ffffff"}
      />

      <SafeAreaView edges={["top"]} style={{ backgroundColor: isDark ? "#18181b" : "#ffffff" }}>
        <View style={{
          paddingHorizontal: 16,
          paddingTop: 12,
          paddingBottom: 12,
          borderBottomWidth: 1,
          borderBottomColor: isDark ? "#3f3f46" : "#e2e8f0",
        }}>
          <Text style={{ fontSize: 24, fontWeight: "bold", color: isDark ? "white" : "#1e293b", marginBottom: 2 }}>
            Stories
          </Text>
          <Text style={{ fontSize: 14, color: isDark ? "#a1a1aa" : "#64748b" }}>
            {stories.length > 0
              ? `${stories.length} active ${stories.length === 1 ? "story" : "stories"}`
              : "Share your moments"}
          </Text>
        </View>
      </SafeAreaView>

      <View style={{
        paddingHorizontal: 16, paddingVertical: 16,
        backgroundColor: isDark ? "#18181b" : "#ffffff",
      }}>
        <TouchableOpacity
          onPress={() => setShowUploadModal(true)}
          style={{
            flexDirection: "row", alignItems: "center",
            backgroundColor: isDark ? "#3f3f46" : "#f1f5f9",
            borderRadius: 16, padding: 16,
            borderWidth: 2, borderColor: "#10b981", borderStyle: "dashed",
          }}
        >
          <View style={{
            width: 60, height: 60, borderRadius: 30,
            backgroundColor: "#10b981",
            justifyContent: "center", alignItems: "center", marginRight: 16,
          }}>
            <Ionicons name="add" size={32} color="white" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 16, fontWeight: "600", color: isDark ? "white" : "#1e293b", marginBottom: 4 }}>
              Create Story
            </Text>
            <Text style={{ fontSize: 14, color: isDark ? "#a1a1aa" : "#64748b" }}>
              Share a photo or text
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={24} color={isDark ? "#a1a1aa" : "#64748b"} />
        </TouchableOpacity>
      </View>

      {/* Stories horizontal list */}
      {storyGroups.length > 0 ? (
        <View style={{ paddingVertical: 16 }}>
          <FlatList
            data={storyGroups}
            horizontal
            showsHorizontalScrollIndicator={false}
            keyExtractor={(item) => item.userId.toString()}
            renderItem={renderStoryGroup}
            contentContainerStyle={{ paddingHorizontal: 16 }}
          />
        </View>
      ) : (
        <View style={{ flex: 1, justifyContent: "center", alignItems: "center", paddingHorizontal: 32 }}>
          <Ionicons name="images-outline" size={80} color={isDark ? "#52525b" : "#cbd5e1"} />
          <Text style={{ fontSize: 18, fontWeight: "600", color: isDark ? "#a1a1aa" : "#64748b", marginTop: 16, textAlign: "center" }}>
            No Stories Yet
          </Text>
          <Text style={{ fontSize: 14, color: isDark ? "#a1a1aa" : "#94a3b8", marginTop: 8, textAlign: "center" }}>
            Be the first to share a story!
          </Text>
        </View>
      )}

      {/* Upload Modal */}
      <Modal
        visible={showUploadModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowUploadModal(false)}
      >
        <Pressable
          style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "flex-end" }}
          onPress={() => setShowUploadModal(false)}
        >
          <Pressable onPress={(e) => e.stopPropagation()}>
            <View style={{
              backgroundColor: isDark ? "#18181b" : "#ffffff",
              borderTopLeftRadius: 24, borderTopRightRadius: 24,
              paddingHorizontal: 20, paddingTop: 12,
              // FIX: use insets.bottom so content doesn't hide behind home indicator
              paddingBottom: Math.max(insets.bottom, 16) + 16,
            }}>
              <View style={{ height: 4, width: 40, backgroundColor: isDark ? "#71717a" : "#cbd5e1", borderRadius: 2, alignSelf: "center", marginBottom: 20 }} />

              <Text style={{ fontSize: 20, fontWeight: "700", marginBottom: 24, color: isDark ? "white" : "#1e293b" }}>
                Create Story
              </Text>

              {/* Text Story */}
              <View style={{ backgroundColor: isDark ? "#3f3f46" : "#f1f5f9", borderRadius: 16, padding: 16, marginBottom: 12 }}>
                <Text style={{ fontSize: 14, fontWeight: "600", color: isDark ? "white" : "#1e293b", marginBottom: 12 }}>
                  Text Story
                </Text>
                <TextInput
                  value={textStoryContent}
                  onChangeText={setTextStoryContent}
                  placeholder="What's on your mind?"
                  placeholderTextColor={isDark ? "#a1a1aa" : "#94a3b8"}
                  multiline
                  style={{
                    backgroundColor: isDark ? "#18181b" : "#ffffff",
                    borderRadius: 12, padding: 12,
                    color: isDark ? "white" : "#1e293b",
                    minHeight: 80, marginBottom: 12,
                  }}
                />
                <TouchableOpacity
                  onPress={handleUploadTextStory}
                  disabled={!textStoryContent.trim()}
                  style={{
                    backgroundColor: textStoryContent.trim() ? "#10b981" : isDark ? "#52525b" : "#e2e8f0",
                    borderRadius: 12, padding: 14, alignItems: "center",
                  }}
                >
                  <Text style={{ color: textStoryContent.trim() ? "white" : isDark ? "#a1a1aa" : "#94a3b8", fontWeight: "600", fontSize: 15 }}>
                    Share Text Story
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Photo options */}
              <View style={{ gap: 12 }}>
                <TouchableOpacity
                  onPress={handleTakePhotoStory}
                  style={{ flexDirection: "row", alignItems: "center", padding: 16, borderRadius: 14, backgroundColor: isDark ? "#3f3f46" : "#f1f5f9" }}
                >
                  <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: "#ef4444", justifyContent: "center", alignItems: "center", marginRight: 14 }}>
                    <Ionicons name="camera" size={24} color="white" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontWeight: "600", fontSize: 15, color: isDark ? "white" : "#1e293b" }}>Camera</Text>
                    <Text style={{ fontSize: 13, color: isDark ? "#a1a1aa" : "#64748b", marginTop: 2 }}>Take a photo</Text>
                  </View>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={handleUploadImageStory}
                  style={{ flexDirection: "row", alignItems: "center", padding: 16, borderRadius: 14, backgroundColor: isDark ? "#3f3f46" : "#f1f5f9" }}
                >
                  <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: "#a855f7", justifyContent: "center", alignItems: "center", marginRight: 14 }}>
                    <Ionicons name="images" size={24} color="white" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontWeight: "600", fontSize: 15, color: isDark ? "white" : "#1e293b" }}>Gallery</Text>
                    <Text style={{ fontSize: 13, color: isDark ? "#a1a1aa" : "#64748b", marginTop: 2 }}>Choose from photos</Text>
                  </View>
                </TouchableOpacity>
              </View>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Uploading overlay */}
      {uploading && (
        <View style={{
          position: "absolute", top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: "rgba(0,0,0,0.7)",
          justifyContent: "center", alignItems: "center",
        }}>
          <View style={{ backgroundColor: isDark ? "#3f3f46" : "#ffffff", padding: 24, borderRadius: 16, alignItems: "center" }}>
            <ActivityIndicator size="large" color="#10b981" />
            <Text style={{ marginTop: 16, color: isDark ? "white" : "#1e293b", fontSize: 16, fontWeight: "600" }}>
              Uploading Story...
            </Text>
          </View>
        </View>
      )}
    </View>
  );
}