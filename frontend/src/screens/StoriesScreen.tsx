import { NativeStackScreenProps } from "@react-navigation/native-stack";
import React, { useEffect, useRef, useState, useContext, useMemo } from "react";
import {
  Image,
  StatusBar,
  Text,
  TouchableOpacity,
  View,
  Dimensions,
  Animated,
  TextInput,
  Alert,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { RootStack } from "../../App";
import { Ionicons } from "@expo/vector-icons";
import { useColorScheme } from "nativewind";
import { useStories } from "../socket/UseStories";
import { useWebSocket } from "../socket/WebSocketProvider";
import { AuthContext } from "../components/AuthProvider";

type StoriesScreenProps = NativeStackScreenProps<RootStack, "StoriesScreen">;

const { width, height } = Dimensions.get("window");

export default function StoriesScreen({ route, navigation }: StoriesScreenProps) {
  const { stories, initialIndex, userName, userImage, isMyStory: routeIsMyStory } = route.params;
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [isPaused, setIsPaused] = useState(false);
  const [replyText, setReplyText] = useState("");
  const [showReplyInput, setShowReplyInput] = useState(false);
  const [imageLoading, setImageLoading] = useState(true);
  const [imageError, setImageError] = useState(false);

 
  const progressAnims = useMemo(
    () => stories.map(() => new Animated.Value(0)),
    [] 
  );

  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";
  const { deleteStory } = useStories();
  const { sendMessage } = useWebSocket();
  const auth = useContext(AuthContext);
  const myUserId = auth?.userId;

  const currentStory = stories[currentIndex];
  const storyDuration = Math.max(1000, (currentStory?.duration ?? 5) * 1000);

  const isMyCurrentStory = myUserId
    ? currentStory?.userId === Number(myUserId) ||
      currentStory?.user?.id === Number(myUserId)
    : false;

  
  const shouldWaitForImage =
    currentStory?.contentType === "IMAGE" && imageLoading && !imageError;

  useEffect(() => {
    if (isPaused) return;
    if (shouldWaitForImage) return;

    if (currentStory?.contentType === "IMAGE") {
      setImageLoading(true);
      setImageError(false);
    }

    const animation = Animated.timing(progressAnims[currentIndex], {
      toValue: 1,
      duration: storyDuration,
      useNativeDriver: false,
    });

    animation.start(({ finished }) => {
      if (finished) handleNext();
    });

    return () => {
      animation.stop();
    };
  }, [currentIndex, isPaused, shouldWaitForImage]);

  const handleNext = () => {
    if (currentIndex < stories.length - 1) {
      progressAnims[currentIndex].setValue(1);
      setCurrentIndex((i) => i + 1);
    } else {
      navigation.goBack();
    }
  };

  const handlePrevious = () => {
    if (currentIndex > 0) {
      progressAnims[currentIndex].setValue(0);
      progressAnims[currentIndex - 1].setValue(0);
      setCurrentIndex((i) => i - 1);
    }
  };

  const handleDeleteStory = () => {
    if (!isMyCurrentStory) {
      Alert.alert("Error", "You can only delete your own stories");
      return;
    }
    Alert.alert(
      "Delete Story",
      "Are you sure you want to delete this story?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => {
            deleteStory(currentStory.id);
            navigation.goBack();
          },
        },
      ]
    );
  };

  const handleSendReply = () => {
    const text = replyText.trim();
    if (!text) return;

    const toUserId = currentStory?.userId ?? currentStory?.user?.id;
    if (!toUserId) {
      Alert.alert("Error", "Could not identify story author");
      return;
    }

    sendMessage({
      type: "send_message",
      toUserId,
      message: text,
    });

    setReplyText("");
    setShowReplyInput(false);
  };

  const getTimeAgo = (createdAt: string) => {
    const diffMs = Date.now() - new Date(createdAt).getTime();
    const mins = Math.floor(diffMs / 60000);
    if (mins < 1) return "Just now";
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return "Yesterday";
  };

  const handleImageLoad = () => {
    setImageLoading(false);
    setImageError(false);
  };

  const handleImageError = (e: any) => {
    console.error("Image failed to load:", currentStory?.mediaUrl, e.nativeEvent?.error);
    setImageLoading(false);
    setImageError(true);
  };

  useEffect(() => {
    if (currentStory?.contentType === "IMAGE") {
      setImageLoading(true);
      setImageError(false);
    }
  }, [currentIndex]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#000" }} edges={["top"]}>
      <StatusBar barStyle="light-content" backgroundColor="#000" translucent={false} />

      <View style={{ flex: 1 }}>
        {/* Story Content */}
        {currentStory?.contentType === "TEXT" ? (
          <LinearGradient
            colors={["#667eea", "#764ba2"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 32 }}
          >
            <Text style={{ color: "white", fontSize: 32, fontWeight: "bold", textAlign: "center", lineHeight: 42 }}>
              {currentStory.contentText}
            </Text>
          </LinearGradient>
        ) : currentStory?.contentType === "IMAGE" ? (
          <View style={{ flex: 1, backgroundColor: "#000", justifyContent: "center", alignItems: "center" }}>
            {imageError ? (
              <View style={{ alignItems: "center" }}>
                <Ionicons name="image-outline" size={80} color="#64748b" />
                <Text style={{ color: "#94a3b8", marginTop: 16, fontSize: 16 }}>
                  Failed to load image
                </Text>
              </View>
            ) : (
              <>
                {imageLoading && (
                  <View style={{ position: "absolute", zIndex: 10 }}>
                    <ActivityIndicator size="large" color="#10b981" />
                  </View>
                )}
                <Image
                  source={{ uri: currentStory.mediaUrl }}
                  style={{ width: "100%", height: "100%" }}
                  resizeMode="contain"
                  onLoad={handleImageLoad}
                  onError={handleImageError}
                />
              </>
            )}
          </View>
        ) : (
          <View style={{ flex: 1, backgroundColor: "#000", alignItems: "center", justifyContent: "center" }}>
            <Ionicons name="play-circle" size={80} color="white" />
            <Text style={{ color: "white", marginTop: 16, fontSize: 16 }}>Video Story</Text>
          </View>
        )}

        {/* Touch Areas for Navigation */}
        <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, flexDirection: "row" }}>
          <TouchableOpacity
            style={{ flex: 1 }}
            activeOpacity={1}
            onPress={handlePrevious}
            onLongPress={() => setIsPaused(true)}
            onPressOut={() => setIsPaused(false)}
          />
          <TouchableOpacity
            style={{ flex: 1 }}
            activeOpacity={1}
            onPress={handleNext}
            onLongPress={() => setIsPaused(true)}
            onPressOut={() => setIsPaused(false)}
          />
        </View>

        {/* Progress Bars */}
        <View style={{ position: "absolute", top: 12, left: 12, right: 12, flexDirection: "row", gap: 4 }}>
          {stories.map((_, index) => (
            <View
              key={index}
              style={{
                flex: 1,
                height: 3,
                backgroundColor: "rgba(255,255,255,0.3)",
                borderRadius: 2,
                overflow: "hidden",
              }}
            >
              <Animated.View
                style={{
                  height: "100%",
                  backgroundColor: "white",
                  width: progressAnims[index]?.interpolate({
                    inputRange: [0, 1],
                    outputRange: ["0%", "100%"],
                  }),
                }}
              />
            </View>
          ))}
        </View>

        {/* Header */}
        <View
          style={{
            position: "absolute",
            top: 24,
            left: 0,
            right: 0,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            paddingHorizontal: 16,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12, flex: 1 }}>
            <Image
              source={{ uri: userImage }}
              style={{ width: 44, height: 44, borderRadius: 22, borderWidth: 2, borderColor: "white" }}
            />
            <View style={{ flex: 1 }}>
              <Text style={{ color: "white", fontWeight: "bold", fontSize: 16 }}>
                {userName}
              </Text>
              <Text style={{ color: "rgba(255,255,255,0.8)", fontSize: 13 }}>
                {getTimeAgo(currentStory?.createdAt)}
              </Text>
            </View>
          </View>

          <View style={{ flexDirection: "row", gap: 12 }}>
            {isMyCurrentStory && (
              <TouchableOpacity onPress={handleDeleteStory}>
                <Ionicons name="trash-outline" size={24} color="white" />
              </TouchableOpacity>
            )}
            <TouchableOpacity onPress={() => navigation.goBack()}>
              <Ionicons name="close" size={28} color="white" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Bottom Reply Bar (only for other users' stories) */}
        {!isMyCurrentStory && (
          showReplyInput ? (
            <View
              style={{
                position: "absolute",
                bottom: 0,
                left: 0,
                right: 0,
                backgroundColor: "rgba(0,0,0,0.8)",
                paddingHorizontal: 16,
                paddingVertical: 12,
              }}
            >
              <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                <TouchableOpacity onPress={() => setShowReplyInput(false)}>
                  <Ionicons name="close" size={24} color="white" />
                </TouchableOpacity>
                <TextInput
                  value={replyText}
                  onChangeText={setReplyText}
                  placeholder="Send a reply..."
                  placeholderTextColor="rgba(255,255,255,0.5)"
                  style={{
                    flex: 1,
                    height: 44,
                    backgroundColor: "rgba(255,255,255,0.15)",
                    borderRadius: 22,
                    paddingHorizontal: 16,
                    color: "white",
                    fontSize: 15,
                  }}
                  autoFocus
                  onSubmitEditing={handleSendReply}
                  returnKeyType="send"
                />
                <TouchableOpacity
                  onPress={handleSendReply}
                  disabled={!replyText.trim()}
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 22,
                    backgroundColor: replyText.trim() ? "#10b981" : "rgba(255,255,255,0.15)",
                    justifyContent: "center",
                    alignItems: "center",
                  }}
                >
                  <Ionicons
                    name="send"
                    size={20}
                    color={replyText.trim() ? "white" : "rgba(255,255,255,0.5)"}
                  />
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <View
              style={{
                position: "absolute",
                bottom: 32,
                left: 0,
                right: 0,
                paddingHorizontal: 16,
              }}
            >
              <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                <TouchableOpacity
                  onPress={() => { setIsPaused(true); setShowReplyInput(true); }}
                  style={{
                    flex: 1,
                    height: 48,
                    backgroundColor: "rgba(255,255,255,0.2)",
                    borderRadius: 24,
                    paddingHorizontal: 20,
                    justifyContent: "center",
                  }}
                >
                  <Text style={{ color: "rgba(255,255,255,0.7)", fontSize: 15 }}>
                    Reply to story...
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={{
                    width: 48,
                    height: 48,
                    backgroundColor: "rgba(255,255,255,0.2)",
                    borderRadius: 24,
                    justifyContent: "center",
                    alignItems: "center",
                  }}
                >
                  <Ionicons name="heart-outline" size={26} color="white" />
                </TouchableOpacity>

                <TouchableOpacity
                  style={{
                    width: 48,
                    height: 48,
                    backgroundColor: "rgba(255,255,255,0.2)",
                    borderRadius: 24,
                    justifyContent: "center",
                    alignItems: "center",
                  }}
                >
                  <Ionicons name="paper-plane-outline" size={24} color="white" />
                </TouchableOpacity>
              </View>
            </View>
          )
        )}
      </View>
    </SafeAreaView>
  );
}
