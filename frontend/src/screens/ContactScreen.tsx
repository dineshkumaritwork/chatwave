import { API_BASE } from "../config";
import AntDesign from "@expo/vector-icons/AntDesign";
import Ionicons from "@expo/vector-icons/Ionicons";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useState, useEffect, useRef } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StatusBar,
  Text,
  TextInput,
  View,
  Animated,
  ActivityIndicator,
  ScrollView,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { RootStack } from "../../App";
import CountryPicker, {
  Country,
  CountryCode,
} from "react-native-country-picker-modal";
import { useNavigation } from "@react-navigation/native";
import { useUserRegistration } from "../components/UserContext";
import { ALERT_TYPE, Toast } from "react-native-alert-notification";
import { validateCountryCode, validatePhoneNo } from "../util/Validation";
import { useTheme } from "../theme/ThemeProvider";
import AppLogoBadge from "../components/AppLogoBadge";

type ContactProps = NativeStackNavigationProp<RootStack, "ContactScreen">;

const API = API_BASE;

export default function ContactScreen() {
  const navigation = useNavigation<ContactProps>();
  const { applied } = useTheme();

  const [countryCode, setCountryCode] = useState<CountryCode>("LK");
  const [country, setCountry] = useState<Country | null>(null);
  const [show, setShow] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState(false);

  const { userData, setUserData } = useUserRegistration();
  const [callingCode, setCallingCode] = useState("+94");
  const [phoneNo, setPhoneNo] = useState("");

  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();
  }, []);

  const handleNext = async () => {
    const finalCountryCode = country ? `+${country.callingCode}` : callingCode;
    const cleanPhoneNo = phoneNo.replace(/\s+/g, '').replace(/[^0-9]/g, '');
    
    const validCountryCode = validateCountryCode(finalCountryCode);
    const validPhoneNo = validatePhoneNo(cleanPhoneNo);

    if (validCountryCode) {
      Toast.show({
        type: ALERT_TYPE.WARNING,
        title: "Warning",
        textBody: validCountryCode,
      });
      return;
    }

    if (validPhoneNo) {
      Toast.show({
        type: ALERT_TYPE.WARNING,
        title: "Warning",
        textBody: validPhoneNo,
      });
      return;
    }

    try {
      setIsLoading(true);

      const formData = new FormData();
      formData.append("firstName", userData.firstName);
      formData.append("lastName", userData.lastName);
      formData.append("countryCode", finalCountryCode);
      formData.append("contactNo", cleanPhoneNo);

      const response = await fetch(API + "/UserController", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (data.status) {
        setUserData((previous) => ({
          ...previous,
          countryCode: finalCountryCode,
          contactNo: cleanPhoneNo,
          userId: data.userId,
        }));

        navigation.navigate("OTPScreen", {
          phoneNo: cleanPhoneNo,
          countryCode: finalCountryCode,
        });
      } else {
        Toast.show({
          type: ALERT_TYPE.DANGER,
          title: "Error",
          textBody: data.message || "Failed to create account",
        });
      }
    } catch (error) {
      Toast.show({
        type: ALERT_TYPE.DANGER,
        title: "Error",
        textBody: "Something went wrong. Please try again.",
      });
    } finally {
      setIsLoading(false);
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

              <Animated.View
                style={{ opacity: fadeAnim }}
                className="items-center mb-6"
              >
                <Text className="text-3xl font-extrabold text-slate-900 dark:text-white text-center mb-2">
                  Verify Your Number
                </Text>
                <Text className="text-sm text-slate-600 dark:text-zinc-400 text-center px-4">
                  We'll send you a verification code
                </Text>
              </Animated.View>

              <View className="flex-row items-center justify-center mb-6 px-8">
                <View className="flex-1 flex-row items-center">
                  <Pressable
                    onPress={() => navigation.goBack()}
                    className="w-10 h-10 rounded-full bg-emerald-600 items-center justify-center shadow-md"
                  >
                    <Text className="text-white font-bold text-lg">✓</Text>
                  </Pressable>
                  <View className="flex-1 h-1 bg-emerald-600 mx-2" />
                </View>
                <View className="flex-1 flex-row items-center">
                  <View className="w-10 h-10 rounded-full bg-emerald-600 items-center justify-center shadow-md">
                    <Text className="text-white font-bold text-sm">2</Text>
                  </View>
                  <View className="flex-1 h-1 bg-slate-300 dark:bg-zinc-600 mx-2" />
                </View>
                <View className="w-10 h-10 rounded-full bg-slate-300 dark:bg-zinc-600 items-center justify-center">
                  <Text className="text-slate-600 dark:text-zinc-400 font-bold text-sm">3</Text>
                </View>
              </View>

              <Animated.View
                style={{ opacity: fadeAnim }}
                className="bg-white dark:bg-zinc-800 rounded-3xl p-6 shadow-xl border border-slate-200 dark:border-zinc-700"
              >
                <View className="mb-6">
                  <View className="flex-row items-center mb-2">
                    <View className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-950 items-center justify-center mr-3">
                      <Ionicons name="call" size={16} color="#059669" />
                    </View>
                    <Text className="text-xl font-bold text-slate-900 dark:text-white">
                      Phone Number
                    </Text>
                  </View>
                  <Text className="text-sm text-slate-500 dark:text-zinc-400 ml-11">
                    Enter your mobile number
                  </Text>
                </View>

                <View className="mb-4">
                  <Text className="text-sm font-semibold text-slate-700 dark:text-zinc-300 mb-2 ml-1">
                    Select Country
                  </Text>
                  <Pressable
                    onPress={() => setShow(true)}
                    disabled={isLoading}
                    className="h-14 border-2 border-slate-200 dark:border-zinc-700 rounded-2xl px-4 flex-row items-center justify-between bg-slate-50 dark:bg-zinc-900"
                  >
                    <View className="flex-row items-center">
                      <CountryPicker
                        countryCode={countryCode}
                        withFilter
                        withFlag
                        withCountryNameButton={false}
                        withCallingCode
                        visible={show}
                        onClose={() => setShow(false)}
                        onSelect={(c) => {
                          setCountryCode(c.cca2);
                          setCountry(c);
                          setShow(false);
                          const code = Array.isArray(c.callingCode) ? c.callingCode[0] : c.callingCode;
                          setCallingCode("+" + String(code));
                        }}
                      />
                      <Text className="text-base font-semibold text-slate-900 dark:text-white ml-3">
                        {country ? (typeof country.name === 'string' ? country.name : country.name?.common || "Sri Lanka") : "Sri Lanka"}
                      </Text>
                    </View>
                    <AntDesign name="down" size={16} color={applied === "dark" ? "#a1a1aa" : "#64748b"} />
                  </Pressable>
                </View>

                <View>
                  <Text className="text-sm font-semibold text-slate-700 dark:text-zinc-300 mb-2 ml-1">
                    Phone Number
                  </Text>
                  <View className="flex-row gap-3">
                    <View className="w-20 h-14 border-2 border-emerald-500 rounded-2xl px-2 justify-center bg-emerald-50 dark:bg-emerald-950">
                      <TextInput
                        inputMode="tel"
                        className="font-bold text-base text-slate-900 dark:text-white text-center"
                        editable={false}
                        value={country ? `+${Array.isArray(country.callingCode) ? country.callingCode[0] : country.callingCode}` : callingCode}
                      />
                    </View>

                    <View className="flex-1 h-14 border-2 border-emerald-500 dark:border-emerald-600 rounded-2xl px-4 justify-center bg-white dark:bg-zinc-900">
                      <TextInput
                        inputMode="tel"
                        className="font-semibold text-base text-slate-900 dark:text-white"
                        placeholder="771234567"
                        placeholderTextColor={applied === "dark" ? "#a1a1aa" : "#94a3b8"}
                        value={phoneNo}
                        onChangeText={(text) => {
                          const cleaned = text.replace(/[^0-9]/g, '');
                          setPhoneNo(cleaned);
                        }}
                        editable={!isLoading}
                        maxLength={10}
                      />
                    </View>
                  </View>
                </View>

                <View className="mt-6 bg-emerald-50 dark:bg-emerald-950 border border-emerald-200 dark:border-emerald-900 rounded-2xl p-4 flex-row items-start">
                  <Ionicons
                    name="lock-closed"
                    size={20}
                    color="#059669"
                    style={{ marginRight: 12, marginTop: 2 }}
                  />
                  <View className="flex-1">
                    <Text className="text-xs font-semibold text-emerald-800 dark:text-emerald-200 mb-1">
                      Privacy Protected
                    </Text>
                    <Text className="text-xs text-emerald-700 dark:text-emerald-300 leading-5">
                      We'll send you a verification code
                    </Text>
                  </View>
                </View>
              </Animated.View>

              <View className="flex-1" />

              <View className="mt-6 mb-4">
                <Pressable
                  className={`h-14 rounded-2xl shadow-lg items-center justify-center ${
                    phoneNo.length >= 9 && !isLoading
                      ? "bg-emerald-600"
                      : "bg-slate-300 dark:bg-zinc-600"
                  }`}
                  onPress={handleNext}
                  disabled={isLoading || phoneNo.length < 9}
                  style={({ pressed }) => ({
                    opacity: pressed || isLoading ? 0.9 : 1,
                    transform: [{ scale: pressed ? 0.98 : 1 }],
                  })}
                >
                  {isLoading ? (
                    <ActivityIndicator size="small" color="#ffffff" />
                  ) : (
                    <View className="flex-row items-center">
                      <Text
                        className={`font-bold text-lg ${
                          phoneNo.length >= 9
                            ? "text-white"
                            : "text-slate-500 dark:text-zinc-400"
                        }`}
                      >
                        Continue
                      </Text>
                      <Text
                        className={`ml-2 text-xl ${
                          phoneNo.length >= 9
                            ? "text-white"
                            : "text-slate-500 dark:text-zinc-400"
                        }`}
                      >
                        →
                      </Text>
                    </View>
                  )}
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