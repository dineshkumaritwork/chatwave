import React, { useState } from "react";
import Ionicons from "@expo/vector-icons/Ionicons";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StatusBar,
  Text,
  View,
  Animated,
  ScrollView,
} from "react-native";
import { ALERT_TYPE, Toast } from "react-native-alert-notification";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTheme } from "../theme/ThemeProvider";
import { FloatingLabelInput } from "react-native-floating-label-input";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStack } from "../../App";
import { useNavigation } from "@react-navigation/native";
import { useUserRegistration } from "../components/UserContext";
import { validateFirstName, validateLastName } from "../util/Validation";
import AppLogoBadge from "../components/AppLogoBadge";

type SignUpProps = NativeStackNavigationProp<RootStack, "SignUpScreen">;

export default function SignUpScreen() {
  const navigation = useNavigation<SignUpProps>();
  const { applied } = useTheme();
  const { userData, setUserData } = useUserRegistration();

  const fadeAnim = React.useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();
  }, []);

  const handleNext = () => {
    let validFirstName = validateFirstName(userData.firstName);
    let validLastName = validateLastName(userData.lastName);

    if (validFirstName) {
      Toast.show({
        type: ALERT_TYPE.WARNING,
        title: "Warning",
        textBody: validFirstName,
      });
    } else if (validLastName) {
      Toast.show({
        type: ALERT_TYPE.WARNING,
        title: "Warning",
        textBody: validLastName,
      });
    } else {
      navigation.navigate("ContactScreen");
    }
  };

  return (
    <View className="flex-1 bg-slate-50 dark:bg-zinc-900">
      <StatusBar
        backgroundColor="transparent"
        barStyle={applied === "dark" ? "light-content" : "dark-content"}
        translucent
      />
      <SafeAreaView className="flex-1" edges={['top']}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          className="flex-1"
        >
          <ScrollView 
            className="flex-1"
            contentContainerStyle={{ flexGrow: 1 }}
            keyboardShouldPersistTaps="handled"
          >
            <View className="flex-1 px-6 py-4">
              {/* Logo */}
              <Animated.View
                style={{ opacity: fadeAnim }}
                className="my-6"
              >
                <AppLogoBadge />
              </Animated.View>

              {/* Header */}
              <Animated.View
                style={{ opacity: fadeAnim }}
                className="items-center mb-6"
              >
                <Text className="text-3xl font-extrabold text-slate-900 dark:text-white text-center mb-2">
                  Welcome
                </Text>
                <Text className="text-sm text-slate-600 dark:text-zinc-400 text-center px-4">
                  Create your account and start chatting
                </Text>
              </Animated.View>

              {/* Progress Indicator */}
              <View className="flex-row items-center justify-center mb-6 px-8">
                <View className="flex-1 flex-row items-center">
                  <View className="w-10 h-10 rounded-full bg-emerald-600 items-center justify-center shadow-md">
                    <Text className="text-white font-bold text-sm">1</Text>
                  </View>
                  <View className="flex-1 h-1 bg-slate-300 dark:bg-zinc-600 mx-2" />
                </View>
                <View className="flex-1 flex-row items-center">
                  <View className="w-10 h-10 rounded-full bg-slate-300 dark:bg-zinc-600 items-center justify-center">
                    <Text className="text-slate-600 dark:text-zinc-400 font-bold text-sm">2</Text>
                  </View>
                  <View className="flex-1 h-1 bg-slate-300 dark:bg-zinc-600 mx-2" />
                </View>
                <View className="w-10 h-10 rounded-full bg-slate-300 dark:bg-zinc-600 items-center justify-center">
                  <Text className="text-slate-600 dark:text-zinc-400 font-bold text-sm">3</Text>
                </View>
              </View>

              {/* Form Card */}
              <Animated.View
                style={{ opacity: fadeAnim }}
                className="bg-white dark:bg-zinc-800 rounded-3xl p-6 shadow-xl border border-slate-200 dark:border-zinc-700"
              >
                <View className="mb-6">
                  <View className="flex-row items-center mb-2">
                    <View className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-950 items-center justify-center mr-3">
                      <Ionicons name="person" size={16} color="#059669" />
                    </View>
                    <Text className="text-xl font-bold text-slate-900 dark:text-white">
                      Your Details
                    </Text>
                  </View>
                  <Text className="text-sm text-slate-500 dark:text-zinc-400 ml-11">
                    This will be your display name
                  </Text>
                </View>

                <View className="mb-4">
                  <FloatingLabelInput
                    label="First Name"
                    value={userData.firstName}
                    onChangeText={(text) => {
                      setUserData((previous) => ({
                        ...previous,
                        firstName: text,
                      }));
                    }}
                    containerStyles={{
                      borderWidth: 2,
                      borderRadius: 16,
                      borderColor: applied === "dark" ? "#3f3f46" : "#e2e8f0",
                      backgroundColor: applied === "dark" ? "#18181b" : "#f8fafc",
                      paddingHorizontal: 16,
                      paddingVertical: 4,
                      height: 56,
                    }}
                    customLabelStyles={{
                      colorFocused: "#059669",
                      colorBlurred: applied === "dark" ? "#a1a1aa" : "#64748b",
                      fontSizeFocused: 12,
                      fontSizeBlurred: 16,
                    }}
                    labelStyles={{
                      paddingHorizontal: 8,
                      backgroundColor: applied === "dark" ? "#18181b" : "#f8fafc",
                    }}
                    inputStyles={{
                      color: applied === "dark" ? "#f1f5f9" : "#1e293b",
                      fontSize: 16,
                      fontWeight: "500",
                      paddingHorizontal: 0,
                    }}
                  />
                </View>

                <View>
                  <FloatingLabelInput
                    label="Last Name"
                    value={userData.lastName}
                    onChangeText={(text) => {
                      setUserData((previous) => ({
                        ...previous,
                        lastName: text,
                      }));
                    }}
                    containerStyles={{
                      borderWidth: 2,
                      borderRadius: 16,
                      borderColor: applied === "dark" ? "#3f3f46" : "#e2e8f0",
                      backgroundColor: applied === "dark" ? "#18181b" : "#f8fafc",
                      paddingHorizontal: 16,
                      paddingVertical: 4,
                      height: 56,
                    }}
                    customLabelStyles={{
                      colorFocused: "#059669",
                      colorBlurred: applied === "dark" ? "#a1a1aa" : "#64748b",
                      fontSizeFocused: 12,
                      fontSizeBlurred: 16,
                    }}
                    labelStyles={{
                      paddingHorizontal: 8,
                      backgroundColor: applied === "dark" ? "#18181b" : "#f8fafc",
                    }}
                    inputStyles={{
                      color: applied === "dark" ? "#f1f5f9" : "#1e293b",
                      fontSize: 16,
                      fontWeight: "500",
                      paddingHorizontal: 0,
                    }}
                  />
                </View>
              </Animated.View>

              <View className="flex-1" />

              {/* Buttons */}
              <View className="mt-6 mb-4">
                <Pressable
                  className={`h-14 rounded-2xl shadow-lg items-center justify-center mb-3 ${
                    userData.firstName && userData.lastName
                      ? "bg-emerald-600"
                      : "bg-slate-300 dark:bg-zinc-600"
                  }`}
                  onPress={handleNext}
                  style={({ pressed }) => ({
                    opacity: pressed ? 0.9 : 1,
                    transform: [{ scale: pressed ? 0.98 : 1 }],
                  })}
                >
                  <View className="flex-row items-center">
                    <Text
                      className={`font-bold text-lg ${
                        userData.firstName && userData.lastName
                          ? "text-white"
                          : "text-slate-500 dark:text-zinc-400"
                      }`}
                    >
                      Continue
                    </Text>
                    <Text
                      className={`ml-2 text-xl ${
                        userData.firstName && userData.lastName
                          ? "text-white"
                          : "text-slate-500 dark:text-zinc-400"
                      }`}
                    >
                      →
                    </Text>
                  </View>
                </Pressable>

                <Pressable
                  onPress={() => navigation.navigate("SignInScreen")}
                  className="h-12 rounded-2xl border-2 border-slate-300 dark:border-zinc-700 items-center justify-center"
                  style={({ pressed }) => ({
                    opacity: pressed ? 0.7 : 1,
                  })}
                >
                  <Text className="text-slate-700 dark:text-zinc-300 font-semibold text-sm">
                    Already have an account?{" "}
                    <Text className="text-emerald-600 dark:text-emerald-400 font-bold">
                      Sign In
                    </Text>
                  </Text>
                </Pressable>

                <Text className="text-center text-xs text-slate-500 dark:text-zinc-400 mt-3">
                  By continuing, you agree to our Terms & Privacy Policy
                </Text>
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}