import {
  ActivityIndicator,
  Animated,
  Image,
  Pressable,
  ScrollView,
  StatusBar,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import * as FileSystem from "expo-file-system";
import { useContext, useState, useEffect, useRef } from "react";
import { useUserRegistration } from "../components/UserContext";
import { validateProfileImage } from "../util/Validation";
import { ALERT_TYPE, Toast } from "react-native-alert-notification";
import { uploadInitialProfileImage } from "../api/UserService";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStack } from "../../App";
import { useNavigation, CommonActions } from "@react-navigation/native";
import { AuthContext } from "../components/AuthProvider";
import { useTheme } from "../theme/ThemeProvider";

type AvatarScreenProps = NativeStackNavigationProp<RootStack, "AvatarScreen">;

const AVATAR_SOURCES = [
  require("../../assets/avatar/avatar_1.jpg"),
  require("../../assets/avatar/avatar_2.jpg"),
  require("../../assets/avatar/avatar_3.jpg"),
  require("../../assets/avatar/avatar_4.jpg"),
  require("../../assets/avatar/avatar_5.jpg"),
  require("../../assets/avatar/avatar_6.jpg"),
];

const GREEN = "#10b981";

export default function AvatarScreen() {
  const navigation = useNavigation<AvatarScreenProps>();
  const { applied } = useTheme();
  const isDark = applied === "dark";

  const [loading, setLoading] = useState(false);
  const [previewUri, setPreviewUri] = useState<string | null>(null);
  const [selectedAvatarIndex, setSelectedAvatarIndex] = useState<number | null>(null);
  const [selectedImageUri, setSelectedImageUri] = useState<string | null>(null);

  const { userData, setUserData } = useUserRegistration();
  const auth = useContext(AuthContext);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(24)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
      Animated.spring(slideAnim, { toValue: 0, friction: 8, tension: 40, useNativeDriver: true }),
    ]).start();
  }, []);

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.9,
    });
    if (!result.canceled) {
      const uri = result.assets[0].uri;
      setPreviewUri(uri);
      setSelectedImageUri(uri);
      setSelectedAvatarIndex(null);
      setUserData((previous) => ({ ...previous, profileImage: uri }));
    }
  };

  // A bundled asset can't be uploaded as multipart directly on device builds,
  // so copy it to the cache directory first to get a real file:// URI.
  const handleSelectAvatar = async (index: number) => {
    try {
      const asset = Image.resolveAssetSource(AVATAR_SOURCES[index]);
      const destUri = `${FileSystem.Paths.cache}preset_avatar_${index}.jpg`;
      await FileSystem.copyAsync({ from: asset.uri, to: destUri });

      setPreviewUri(destUri);
      setSelectedImageUri(destUri);
      setSelectedAvatarIndex(index);
      setUserData((previous) => ({ ...previous, profileImage: destUri }));
    } catch (err) {
      console.warn("Avatar copy error:", err);
      const asset = Image.resolveAssetSource(AVATAR_SOURCES[index]);
      setPreviewUri(asset.uri);
      setSelectedImageUri(asset.uri);
      setSelectedAvatarIndex(index);
      setUserData((previous) => ({ ...previous, profileImage: asset.uri }));
    }
  };

  const clearSelection = () => {
    setPreviewUri(null);
    setSelectedImageUri(null);
    setSelectedAvatarIndex(null);
    setUserData((previous) => ({ ...previous, profileImage: null }));
  };

  const handleCreateAccount = async () => {
    if (!selectedImageUri) {
      Toast.show({
        type: ALERT_TYPE.WARNING,
        title: "Profile Photo Required",
        textBody: "Please choose a profile photo or pick an avatar to continue.",
      });
      return;
    }

    const validProfile = validateProfileImage({
      uri: selectedImageUri,
      type: "image/jpeg",
      fileSize: 0,
    });
    if (validProfile) {
      Toast.show({ type: ALERT_TYPE.WARNING, title: "Warning", textBody: validProfile });
      return;
    }

    if (!userData.userId) {
      Toast.show({
        type: ALERT_TYPE.DANGER,
        title: "Error",
        textBody: "User ID not found. Please start registration again.",
      });
      setUserData({
        firstName: "",
        lastName: "",
        contactNo: "",
        countryCode: "",
        profileImage: null,
      });
      navigation.dispatch(
        CommonActions.reset({ index: 0, routes: [{ name: "SignUpScreen" }] })
      );
      return;
    }

    try {
      setLoading(true);
      const response = await uploadInitialProfileImage(
        String(userData.userId),
        selectedImageUri
      );
      console.log("Profile upload response:", response);

      if (response.status) {
        Toast.show({
          type: ALERT_TYPE.SUCCESS,
          title: "Success!",
          textBody: "Your account has been created successfully!",
        });
        if (auth) {
          await auth.signUp(String(userData.userId));
        }
      } else {
        Toast.show({
          type: ALERT_TYPE.DANGER,
          title: "Error",
          textBody: response.message || "Failed to upload profile image",
        });
      }
    } catch (error) {
      console.error("Profile upload error:", error);
      Toast.show({
        type: ALERT_TYPE.DANGER,
        title: "Error",
        textBody: "Something went wrong. Please try again.",
      });
    } finally {
      setLoading(false);
    }
  };

  const getInitials = () => {
    const first = userData.firstName?.[0] || "";
    const last = userData.lastName?.[0] || "";
    return `${first}${last}`.toUpperCase();
  };

  const goToFirstStep = () => {
    navigation.dispatch(
      CommonActions.reset({ index: 0, routes: [{ name: "SignUpScreen" }] })
    );
  };

  const surface = isDark ? "#27272a" : "#ffffff";
  const border = isDark ? "#3f3f46" : "#e2e8f0";
  const textMain = isDark ? "#fafafa" : "#0f172a";
  const textMuted = isDark ? "#a1a1aa" : "#64748b";
  const canSubmit = !!selectedImageUri;

  // ---- small step dot used in the header ----
  const StepDot = ({
    state,
    label,
    onPress,
  }: {
    state: "done" | "active";
    label: string;
    onPress?: () => void;
  }) => (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={{
        width: 30,
        height: 30,
        borderRadius: 15,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: state === "done" ? "#ffffff" : "transparent",
        borderWidth: 2,
        borderColor: "#ffffff",
      }}
    >
      {state === "done" ? (
        <Ionicons name="checkmark" size={16} color="#0f766e" />
      ) : (
        <Text style={{ color: "#fff", fontWeight: "800", fontSize: 13 }}>{label}</Text>
      )}
    </Pressable>
  );

  return (
    <View style={{ flex: 1, backgroundColor: isDark ? "#18181b" : "#f1f5f9" }}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />

      <ScrollView
        contentContainerStyle={{ flexGrow: 1, paddingBottom: 130 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Branded header (same gradient + logo as the splash screen) */}
        <LinearGradient
          colors={["#0f2f2b", "#0f766e", "#10b981"]}
          start={{ x: 0.1, y: 0 }}
          end={{ x: 0.9, y: 1 }}
          style={{
            paddingTop: 56,
            paddingBottom: 72,
            alignItems: "center",
            borderBottomLeftRadius: 36,
            borderBottomRightRadius: 36,
          }}
        >
          <Animated.View style={{ opacity: fadeAnim, alignItems: "center" }}>
            <View
              style={{
                width: 84,
                height: 84,
                borderRadius: 42,
                backgroundColor: "#ffffff",
                alignItems: "center",
                justifyContent: "center",
                shadowColor: "#000",
                shadowOffset: { width: 0, height: 8 },
                shadowOpacity: 0.2,
                shadowRadius: 14,
                elevation: 8,
              }}
            >
              <Image
                source={require("../../assets/icon-mark.png")}
                style={{ width: 46, height: 46 }}
                resizeMode="contain"
              />
            </View>

            <Text style={{ marginTop: 14, fontSize: 26, fontWeight: "800", color: "#fff" }}>
              Almost there!
            </Text>
            <Text
              style={{
                marginTop: 4,
                fontSize: 13,
                color: "rgba(255,255,255,0.85)",
                textAlign: "center",
                paddingHorizontal: 40,
              }}
            >
              Add a profile photo so your friends can recognise you
            </Text>

            {/* Step indicator */}
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                marginTop: 20,
                width: 200,
              }}
            >
              <StepDot state="done" label="1" onPress={goToFirstStep} />
              <View style={{ flex: 1, height: 2, backgroundColor: "rgba(255,255,255,0.9)" }} />
              <StepDot state="done" label="2" onPress={() => navigation.goBack()} />
              <View style={{ flex: 1, height: 2, backgroundColor: "rgba(255,255,255,0.9)" }} />
              <StepDot state="active" label="3" />
            </View>
          </Animated.View>
        </LinearGradient>

        {/* Card overlapping the header */}
        <Animated.View
          style={{
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }],
            marginHorizontal: 20,
            marginTop: -44,
            backgroundColor: surface,
            borderRadius: 28,
            padding: 22,
            borderWidth: 1,
            borderColor: border,
            shadowColor: "#000",
            shadowOpacity: 0.08,
            shadowRadius: 16,
            elevation: 4,
          }}
        >
          {/* Preview */}
          <View style={{ alignItems: "center" }}>
            <Pressable
              onPress={pickImage}
              style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}
            >
              <View
                style={{
                  width: 148,
                  height: 148,
                  borderRadius: 74,
                  padding: 4,
                  borderWidth: 3,
                  borderStyle: previewUri ? "solid" : "dashed",
                  borderColor: previewUri ? GREEN : isDark ? "#52525b" : "#cbd5e1",
                }}
              >
                <View
                  style={{
                    flex: 1,
                    borderRadius: 70,
                    overflow: "hidden",
                    backgroundColor: isDark ? "#3f3f46" : "#e2e8f0",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  {previewUri ? (
                    <Image
                      source={{ uri: previewUri }}
                      style={{ width: "100%", height: "100%" }}
                      resizeMode="cover"
                    />
                  ) : getInitials() ? (
                    <Text style={{ fontSize: 40, fontWeight: "800", color: textMuted }}>
                      {getInitials()}
                    </Text>
                  ) : (
                    <Ionicons name="person" size={56} color={isDark ? "#71717a" : "#94a3b8"} />
                  )}
                </View>
              </View>

              <View
                style={{
                  position: "absolute",
                  bottom: 4,
                  right: 4,
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  backgroundColor: GREEN,
                  alignItems: "center",
                  justifyContent: "center",
                  borderWidth: 3,
                  borderColor: surface,
                }}
              >
                <Ionicons name="camera" size={18} color="#fff" />
              </View>
            </Pressable>

            <Text style={{ marginTop: 12, fontSize: 13, color: textMuted, fontWeight: "600" }}>
              {previewUri ? "Looking good! Tap to change" : "Tap to upload from your gallery"}
            </Text>

            {previewUri && (
              <TouchableOpacity onPress={clearSelection} style={{ marginTop: 6 }}>
                <Text style={{ fontSize: 12, color: "#ef4444", fontWeight: "600" }}>Remove</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Divider */}
          <View style={{ flexDirection: "row", alignItems: "center", marginVertical: 20 }}>
            <View style={{ flex: 1, height: 1, backgroundColor: border }} />
            <Text
              style={{
                marginHorizontal: 12,
                fontSize: 11,
                fontWeight: "700",
                letterSpacing: 1.2,
                color: isDark ? "#71717a" : "#94a3b8",
              }}
            >
              OR PICK AN AVATAR
            </Text>
            <View style={{ flex: 1, height: 1, backgroundColor: border }} />
          </View>

          <View
            style={{
              flexDirection: "row",
              flexWrap: "wrap",
              justifyContent: "space-between",
              rowGap: 14,
            }}
          >
            {AVATAR_SOURCES.map((src, index) => {
              const selected = selectedAvatarIndex === index;
              return (
                <TouchableOpacity
                  key={index}
                  onPress={() => handleSelectAvatar(index)}
                  activeOpacity={0.8}
                  style={{ width: "30%", aspectRatio: 1 }}
                >
                  <View
                    style={{
                      flex: 1,
                      borderRadius: 100,
                      overflow: "hidden",
                      borderWidth: selected ? 3 : 2,
                      borderColor: selected ? GREEN : border,
                      opacity: selectedAvatarIndex !== null && !selected ? 0.55 : 1,
                    }}
                  >
                    <Image source={src} style={{ width: "100%", height: "100%" }} resizeMode="cover" />
                  </View>
                  {selected && (
                    <View
                      style={{
                        position: "absolute",
                        top: 0,
                        right: 0,
                        width: 24,
                        height: 24,
                        borderRadius: 12,
                        backgroundColor: GREEN,
                        alignItems: "center",
                        justifyContent: "center",
                        borderWidth: 2,
                        borderColor: surface,
                      }}
                    >
                      <Ionicons name="checkmark" size={14} color="#fff" />
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        </Animated.View>
      </ScrollView>


      <SafeAreaView
        edges={["bottom"]}
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          paddingHorizontal: 20,
          paddingTop: 12,
          backgroundColor: isDark ? "#18181b" : "#f1f5f9",
          borderTopWidth: 1,
          borderTopColor: border,
        }}
      >
       <Pressable
          disabled={loading}
          onPress={handleCreateAccount}
          style={({ pressed }) => ({
            height: 56,
            borderRadius: 18,
            alignItems: "center",
            justifyContent: "center",
            flexDirection: "row",
            backgroundColor: canSubmit ? "#047857" : isDark ? "#27272a" : "#e2e8f0",
            opacity: pressed || loading ? 0.85 : 1,
            transform: [{ scale: pressed ? 0.98 : 1 }],
          })}
        >
          {loading ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <>
              <Text
                style={{
                  fontWeight: "800",
                  fontSize: 17,
                  color: canSubmit ? "#fff" : isDark ? "#71717a" : "#94a3b8",
                }}
              >
                Create Account
              </Text>
              {canSubmit && (
                <Ionicons name="arrow-forward" size={20} color="#fff" style={{ marginLeft: 8 }} />
              )}
            </>
          )}
        </Pressable>
        <Text
          style={{
            textAlign: "center",
            fontSize: 12,
            color: isDark ? "#71717a" : "#94a3b8",
            marginTop: 8,
            marginBottom: 6,
          }}
        >
          You can change your photo later in Settings
        </Text>
      </SafeAreaView>
    </View>
  );
}
