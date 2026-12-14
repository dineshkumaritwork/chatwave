import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import ChatScreen from "./ChatsScreen";
import StoriesTabScreen from "./StoriesTabScreen";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../theme/ThemeProvider";
import { Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const Tabs = createBottomTabNavigator();

export default function HomeTabs() {
  const { applied } = useTheme();
  const insets = useSafeAreaInsets(); 

  return (
    <Tabs.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ color, focused }) => {
          let iconName = route.name === "Chats" ? "chatbubble-ellipses" : "albums";
          return (
            <Ionicons
              name={iconName as any}
              size={focused ? 30 : 26}
              color={color}
            />
          );
        },
        tabBarLabelStyle: {
          fontSize: 14,
          fontWeight: "600",
          marginBottom: Platform.OS === "ios" ? 0 : 4,
        },
        tabBarActiveTintColor: applied === "dark" ? "#10b981" : "#059669",
        tabBarInactiveTintColor: applied === "dark" ? "#a1a1aa" : "#94a3b8",
        tabBarStyle: {
          height: 60 + insets.bottom, 
          backgroundColor: applied === "dark" ? "#1c1c1f" : "#ffffff",
          borderTopWidth: 1,
          borderTopColor: applied === "dark" ? "#3f3f46" : "#e2e8f0",
          paddingBottom: insets.bottom, 
          paddingTop: 8,
        },
        headerStyle: {
          backgroundColor: applied === "dark" ? "#1c1c1f" : "#ffffff",
          elevation: 0,
          shadowOpacity: 0,
          borderBottomWidth: 1,
          borderBottomColor: applied === "dark" ? "#3f3f46" : "#e2e8f0",
        },
        headerTitleStyle: {
          fontSize: 20,
          fontWeight: "bold",
          color: applied === "dark" ? "#fafafa" : "#0f172a",
        },
      })}
    >
      <Tabs.Screen
        name="Chats"
        component={ChatScreen}
        options={{ headerShown: false }}
      />
      <Tabs.Screen
        name="Stories"
        component={StoriesTabScreen}
        options={{ headerShown: false }}
      />
    </Tabs.Navigator>
  );
}
