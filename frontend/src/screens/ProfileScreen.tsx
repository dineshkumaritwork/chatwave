import React, { useLayoutEffect, useState, useContext, useCallback } from "react";
import {
  Image,
  Text,
  TouchableOpacity,
  View,
  ActivityIndicator,
  StatusBar,
  Alert,
} from "react-native";
import { RootStack } from "../../App";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useNavigation } from "@react-navigation/native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather, Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useUserProfile } from "../socket/UseUserProfile";
import { uploadProfileImage } from "../api/UserService";
import { useColorScheme } from "nativewind";
import { AuthContext } from "../components/AuthProvider";
import { ALERT_TYPE, Toast } from "react-native-alert-notification";

type ProfileScreenProp = NativeStackNavigationProp<RootStack, "ProfileScreen">;

export default function ProfileScreen() {
  const navigation = useNavigation<ProfileScreenProp>();
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";
  const { userProfile, refresh: refreshProfile } = useUserProfile();
  const auth = useContext(AuthContext);

  // localUri is the freshly picked image shown immediately (optimistic)
  const [localUri, setLocalUri] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  // cacheBust is appended to the server URL to force a reload after upload
  const [cacheBust, setCacheBust] = useState(Date.now());

  useLayoutEffect(() => {
    navigation.setOptions({ headerShown: false });
  }, [navigation]);

  const pickImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.9,
      });

      if (!result.canceled) {
        const newUri = result.assets[0].uri;

        // Show immediately (optimistic update)
        setLocalUri(newUri);
        setUploading(true);

        try {
          const userId = String(auth ? auth.userId : 0);
          const response = await uploadProfileImage(userId, newUri);

         
          if (response && response.status) {
            setCacheBust(Date.now()); // force server image reload
            refreshProfile();         // re-sync profile from WebSocket
            Toast.show({
              type: ALERT_TYPE.SUCCESS,
              title: "Updated!",
              textBody: "Profile photo updated successfully.",
            });
          } else {
            // Revert optimistic update on failure
            setLocalUri(null);
            Toast.show({
              type: ALERT_TYPE.DANGER,
              title: "Upload Failed",
              textBody: response?.message || "Could not update profile photo. Please try again.",
            });
          }
        } catch (uploadError) {
          console.error("Profile upload error:", uploadError);
          setLocalUri(null);
          Toast.show({
            type: ALERT_TYPE.DANGER,
            title: "Error",
            textBody: "Something went wrong uploading your photo.",
          });
        } finally {
          setUploading(false);
        }
      }
    } catch (error) {
      console.error("Image picker error:", error);
      setUploading(false);
    }
  };


  const getProfileImage = useCallback(() => {
    if (localUri) return localUri;

    if (
      userProfile?.profileImage &&
      userProfile.profileImage.trim() !== "" &&
      !userProfile.profileImage.includes("undefined") &&
      !userProfile.profileImage.includes("null")
    ) {
      return `${userProfile.profileImage}?t=${cacheBust}`;
    }

    const displayName = userProfile
      ? `${userProfile.firstName || ""} ${userProfile.lastName || ""}`.trim()
      : "User";
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(displayName)}&background=6366f1&color=fff&bold=true&size=200`;
  }, [localUri, userProfile, cacheBust]);

  // ── colors ────────────────────────────────────────────────────────────────
  const bg         = isDark ? "#18181b" : "#f8fafc";
  const cardBg     = isDark ? "#27272a" : "#ffffff";
  const headerBg   = isDark ? "#1c1c1f" : "#ffffff";
  const border     = isDark ? "#3f3f46" : "#e2e8f0";
  const labelColor = isDark ? "#a1a1aa" : "#64748b";
  const textColor  = isDark ? "#fafafa" : "#0f172a";
  const iconBg     = isDark ? "#3f3f46" : "#f1f5f9";

  if (!userProfile) {
    return (
      <View style={{ flex: 1, backgroundColor: bg }}>
        <StatusBar barStyle={isDark ? "light-content" : "dark-content"} />
        <SafeAreaView style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <ActivityIndicator size="large" color="#10b981" />
          <Text style={{ marginTop: 16, color: labelColor }}>Loading profile…</Text>
        </SafeAreaView>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: bg }}>
      <StatusBar
        backgroundColor={headerBg}
        barStyle={isDark ? "light-content" : "dark-content"}
      />

      {/* Header */}
      <SafeAreaView edges={["top"]} style={{ backgroundColor: headerBg }}>
        <View style={{
          flexDirection: "row", alignItems: "center", justifyContent: "space-between",
          paddingHorizontal: 16, paddingVertical: 14,
          backgroundColor: headerBg,
          borderBottomWidth: 1, borderBottomColor: border,
        }}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={{ padding: 6, marginLeft: -6 }}>
            <Ionicons name="arrow-back" size={24} color={textColor} />
          </TouchableOpacity>
          <Text style={{ fontSize: 20, fontWeight: "700", color: textColor }}>My Profile</Text>
          <View style={{ width: 36 }} />
        </View>
      </SafeAreaView>

      <View style={{ flex: 1, paddingHorizontal: 20 }}>
        {/* Avatar section */}
        <View style={{ alignItems: "center", marginTop: 36, marginBottom: 28 }}>
          <View style={{ position: "relative" }}>
            <View style={{
              width: 140, height: 140, borderRadius: 70,
              borderWidth: 3, borderColor: "#10b981",
              overflow: "hidden",
            }}>
              <Image
                key={cacheBust}
                source={{ uri: getProfileImage() }}
                style={{ width: "100%", height: "100%" }}
                resizeMode="cover"
              />
            </View>
            {uploading && (
              <View style={{
                position: "absolute", top: 0, left: 0, right: 0, bottom: 0,
                backgroundColor: "rgba(0,0,0,0.55)",
                borderRadius: 70,
                alignItems: "center", justifyContent: "center",
              }}>
                <ActivityIndicator size="large" color="#fff" />
              </View>
            )}
          </View>

          {/* Name under avatar */}
          <Text style={{
            marginTop: 14, fontSize: 22, fontWeight: "700", color: textColor,
          }}>
            {userProfile?.firstName || ""} {userProfile?.lastName || ""}
          </Text>
        </View>

        {/* Change photo button */}
        <View style={{ marginBottom: 24 }}>
          <TouchableOpacity
            style={{
              height: 50, borderRadius: 16,
              backgroundColor: uploading ? (isDark ? "#3f3f46" : "#e2e8f0") : "#10b981",
              alignItems: "center", justifyContent: "center",
              flexDirection: "row", gap: 8,
              shadowColor: uploading ? "transparent" : "#10b981",
              shadowOpacity: 0.35, shadowRadius: 10, elevation: 4,
            }}
            onPress={pickImage}
            disabled={uploading}
            activeOpacity={0.8}
          >
            <Ionicons
              name="camera"
              size={20}
              color={uploading ? (isDark ? "#71717a" : "#94a3b8") : "#fff"}
            />
            <Text style={{
              fontWeight: "700", fontSize: 15,
              color: uploading ? (isDark ? "#71717a" : "#94a3b8") : "#fff",
            }}>
              {uploading ? "Uploading…" : "Change Profile Photo"}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Info cards */}
        <View style={{
          padding: 20, borderRadius: 20, marginBottom: 12,
          backgroundColor: cardBg, borderWidth: 1, borderColor: border,
        }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 8 }}>
            <View style={{ padding: 8, borderRadius: 20, backgroundColor: iconBg }}>
              <Feather name="user" size={18} color={labelColor} />
            </View>
            <Text style={{ fontSize: 13, fontWeight: "600", color: labelColor }}>Full Name</Text>
          </View>
          <Text style={{ fontSize: 17, fontWeight: "700", color: textColor, marginLeft: 44 }}>
            {userProfile?.firstName || "Not set"} {userProfile?.lastName || ""}
          </Text>
        </View>

        <View style={{
          padding: 20, borderRadius: 20,
          backgroundColor: cardBg, borderWidth: 1, borderColor: border,
        }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 8 }}>
            <View style={{ padding: 8, borderRadius: 20, backgroundColor: iconBg }}>
              <Feather name="phone" size={18} color={labelColor} />
            </View>
            <Text style={{ fontSize: 13, fontWeight: "600", color: labelColor }}>Phone Number</Text>
          </View>
          <Text style={{ fontSize: 17, fontWeight: "700", color: textColor, marginLeft: 44 }}>
            {userProfile?.countryCode || ""} {userProfile?.contactNo || "Not set"}
          </Text>
        </View>
      </View>
    </View>
  );
}