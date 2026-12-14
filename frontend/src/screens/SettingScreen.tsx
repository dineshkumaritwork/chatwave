import React, { useContext, useLayoutEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StatusBar,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { ThemeOption, useTheme } from "../theme/ThemeProvider";
import { AuthContext } from "../components/AuthProvider";
import { deleteAccount } from "../api/UserService";

const options: { value: ThemeOption; label: string; icon: string; desc: string }[] = [
  { value: "light", label: "Light", icon: "sunny", desc: "Always use light mode" },
  { value: "dark", label: "Dark", icon: "moon", desc: "Always use dark mode" },
  { value: "system", label: "System", icon: "phone-portrait", desc: "Follow device setting" },
];

export default function SettingScreen() {
  const { preference, applied, setPreference } = useTheme();
  const isDark = applied === "dark";
  const navigation = useNavigation();
  const auth = useContext(AuthContext);
  const [deleting, setDeleting] = useState(false);

  useLayoutEffect(() => {
    navigation.setOptions({ headerShown: false });
  }, [navigation]);

  const bg = isDark ? "#18181b" : "#f8fafc";
  const headerBg = isDark ? "#1c1c1f" : "#ffffff";
  const cardBg = isDark ? "#27272a" : "#ffffff";
  const border = isDark ? "#3f3f46" : "#e2e8f0";
  const text = isDark ? "#fafafa" : "#0f172a";
  const muted = isDark ? "#a1a1aa" : "#64748b";
  const rowBg = isDark ? "#3f3f46" : "#f8fafc";
  const iconBg = isDark ? "#3f3f46" : "#f1f5f9";

  const confirmLogout = () => {
    Alert.alert("Log out", "Do you want to log out of ChatWave?", [
      { text: "Cancel", style: "cancel" },
      { text: "Log out", onPress: () => auth?.signOut() },
    ]);
  };

  const confirmDelete = () => {
    Alert.alert(
      "Delete account?",
      "This permanently deletes your profile, chats, statuses and uploaded photos. This cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete forever",
          style: "destructive",
          onPress: async () => {
            if (!auth?.userId) return;
            try {
              setDeleting(true);
              const res = await deleteAccount(auth.userId);
              if (res?.status) {
                await auth.signOut();
              } else {
                Alert.alert("Could not delete account", res?.message || "Please try again.");
              }
            } catch (e) {
              Alert.alert("Error", "Network problem. Please try again.");
            } finally {
              setDeleting(false);
            }
          },
        },
      ]
    );
  };

  const cardStyle = {
    padding: 20,
    borderRadius: 20,
    marginBottom: 16,
    backgroundColor: cardBg,
    borderWidth: 1,
    borderColor: border,
  } as const;

  const SectionTitle = ({ icon, title, subtitle }: { icon: any; title: string; subtitle?: string }) => (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 16 }}>
      <View style={{ padding: 8, borderRadius: 20, backgroundColor: iconBg }}>
        <Ionicons name={icon} size={20} color={muted} />
      </View>
      <View>
        <Text style={{ fontSize: 16, fontWeight: "700", color: text }}>{title}</Text>
        {subtitle ? (
          <Text style={{ fontSize: 12, color: muted, marginTop: 1 }}>{subtitle}</Text>
        ) : null}
      </View>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: bg }}>
      <StatusBar backgroundColor={headerBg} barStyle={isDark ? "light-content" : "dark-content"} />

      <SafeAreaView edges={["top"]} style={{ backgroundColor: headerBg }}>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            paddingHorizontal: 16,
            paddingVertical: 14,
            backgroundColor: headerBg,
            borderBottomWidth: 1,
            borderBottomColor: border,
          }}
        >
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={{ marginRight: 16, padding: 6, marginLeft: -6 }}
          >
            <Ionicons name="arrow-back" size={24} color={text} />
          </TouchableOpacity>
          <Text style={{ fontSize: 20, fontWeight: "700", color: text }}>Settings</Text>
        </View>
      </SafeAreaView>

      {/* Scrollable content */}
      <ScrollView
        contentContainerStyle={{ padding: 20, paddingBottom: 48 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Appearance */}
        <View style={cardStyle}>
          <SectionTitle icon="color-palette" title="Appearance" subtitle="Choose your preferred theme" />
          <View style={{ gap: 10 }}>
            {options.map((opt) => {
              const isSelected = preference === opt.value;
              return (
                <TouchableOpacity
                  key={opt.value}
                  onPress={() => setPreference(opt.value)}
                  activeOpacity={0.7}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    padding: 14,
                    borderRadius: 14,
                    backgroundColor: isSelected ? (isDark ? "#052e16" : "#ecfdf5") : rowBg,
                    borderWidth: 1.5,
                    borderColor: isSelected ? "#10b981" : "transparent",
                  }}
                >
                  <View
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 20,
                      backgroundColor: isSelected ? "#10b981" : isDark ? "#52525b" : "#e2e8f0",
                      alignItems: "center",
                      justifyContent: "center",
                      marginRight: 14,
                    }}
                  >
                    <Ionicons name={opt.icon as any} size={20} color={isSelected ? "#fff" : muted} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text
                      style={{
                        fontSize: 15,
                        fontWeight: "600",
                        color: isSelected ? (isDark ? "#6ee7b7" : "#059669") : text,
                      }}
                    >
                      {opt.label}
                    </Text>
                    <Text style={{ fontSize: 12, color: muted, marginTop: 1 }}>{opt.desc}</Text>
                  </View>
                  {isSelected && (
                    <View
                      style={{
                        width: 24,
                        height: 24,
                        borderRadius: 12,
                        backgroundColor: "#10b981",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Ionicons name="checkmark" size={15} color="#fff" />
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Account */}
        <View style={cardStyle}>
          <SectionTitle icon="person-circle" title="Account" subtitle="Manage your ChatWave account" />

          <TouchableOpacity
            onPress={confirmLogout}
            activeOpacity={0.7}
            style={{
              flexDirection: "row",
              alignItems: "center",
              padding: 14,
              borderRadius: 14,
              backgroundColor: rowBg,
              marginBottom: 10,
            }}
          >
            <Ionicons name="log-out-outline" size={20} color={text} style={{ marginRight: 12 }} />
            <Text style={{ fontSize: 15, fontWeight: "600", color: text }}>Log out</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={confirmDelete}
            disabled={deleting}
            activeOpacity={0.7}
            style={{
              flexDirection: "row",
              alignItems: "center",
              padding: 14,
              borderRadius: 14,
              backgroundColor: isDark ? "#450a0a" : "#fef2f2",
              borderWidth: 1,
              borderColor: isDark ? "#7f1d1d" : "#fecaca",
            }}
          >
            {deleting ? (
              <ActivityIndicator color="#ef4444" style={{ marginRight: 12 }} />
            ) : (
              <Ionicons name="trash-outline" size={20} color="#ef4444" style={{ marginRight: 12 }} />
            )}
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 15, fontWeight: "700", color: "#ef4444" }}>Delete account</Text>
              <Text style={{ fontSize: 12, color: muted, marginTop: 1 }}>
                Permanently remove your data
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* About */}
        <View style={{ ...cardStyle, marginBottom: 0 }}>
          <SectionTitle icon="information-circle" title="About" />
          <View style={{ gap: 10 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <Text style={{ fontSize: 14, color: muted }}>Version</Text>
              <Text style={{ fontSize: 14, fontWeight: "600", color: text }}>
                {process.env.EXPO_PUBLIC_APP_VERSION || "1.0.0"}
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}