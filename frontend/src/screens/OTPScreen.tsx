import { API_BASE } from "../config";
import { View, Text, TextInput, Pressable, ActivityIndicator } from "react-native";
import { useState, useEffect } from "react";
import { useNavigation, useRoute } from "@react-navigation/native";
import { ALERT_TYPE, Toast } from "react-native-alert-notification";
import { useTheme } from "../theme/ThemeProvider";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStack } from "../../App";

type OtpProps = NativeStackNavigationProp<RootStack, "OTPScreen">;

const API = API_BASE;

export default function OTPScreen() {
  const { params } = useRoute<any>();
  const navigation = useNavigation<OtpProps>();
  const { applied } = useTheme();

  const [otp, setOtp] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSending, setIsSending] = useState(false);

  useEffect(() => {
    console.log("OTP Screen Params:", params);
    console.log("Phone No:", params?.phoneNo);
    console.log("Country Code:", params?.countryCode);
  }, []);

  useEffect(() => {
    if (params?.phoneNo && params?.countryCode) {
      sendOTP();
    } else {
      console.error("Missing phone number or country code!");
      Toast.show({
        type: ALERT_TYPE.DANGER,
        title: "Error",
        textBody: "Missing phone number. Please go back and try again.",
      });
    }
  }, []);

  const sendOTP = async () => {
    try {
      setIsSending(true);

      console.log("Sending OTP with:", {
        action: "send",
        countryCode: params.countryCode,
        contactNo: params.phoneNo,
      });

      const body = new URLSearchParams();
      body.append("action", "send");
      body.append("countryCode", params.countryCode);
      body.append("contactNo", params.phoneNo);

      console.log("Request body:", body.toString());

      const response = await fetch(API + "/OtpController", {
        method: "POST",
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: body.toString(),
      });

      const responseText = await response.text();
      console.log("OTP Send Response Text:", responseText);

      let data;
      try {
        data = JSON.parse(responseText);
      } catch (parseError) {
        console.error("JSON parse error:", parseError);
        throw new Error("Invalid response from server");
      }

      console.log("OTP Send Response:", data);

      if (data.status) {
        Toast.show({
          type: ALERT_TYPE.SUCCESS,
          title: "OTP Sent",
          textBody: `A code was sent to ${params.countryCode} ${params.phoneNo}`,
        });
      } else {
        Toast.show({
          type: ALERT_TYPE.DANGER,
          title: "Error",
          textBody: data.message || "Failed to send OTP",
        });
      }
    } catch (error) {
      console.error("Send OTP error:", error);
      Toast.show({
        type: ALERT_TYPE.DANGER,
        title: "Error",
        textBody: "Failed to send OTP. Please try again.",
      });
    } finally {
      setIsSending(false);
    }
  };

  const verifyOTP = async () => {
    if (otp.length !== 4) {
      Toast.show({
        type: ALERT_TYPE.WARNING,
        title: "Invalid OTP",
        textBody: "Please enter a 4-digit code",
      });
      return;
    }

    try {
      setIsLoading(true);

      console.log("Verifying OTP with:", {
        action: "verify",
        countryCode: params.countryCode,
        contactNo: params.phoneNo,
        otp: otp,
      });

      const body = new URLSearchParams();
      body.append("action", "verify");
      body.append("countryCode", params.countryCode);
      body.append("contactNo", params.phoneNo);
      body.append("otp", otp);

      console.log("Request body:", body.toString());

      const response = await fetch(API + "/OtpController", {
        method: "POST",
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: body.toString(),
      });

      const responseText = await response.text();
      console.log("OTP Verify Response Text:", responseText);

      let data;
      try {
        data = JSON.parse(responseText);
      } catch (parseError) {
        console.error("JSON parse error:", parseError);
        throw new Error("Invalid response from server");
      }

      console.log("OTP Verify Response:", data);

      if (data.status) {
        Toast.show({
          type: ALERT_TYPE.SUCCESS,
          title: "Verified!!",
          textBody: "Your number is verified!",
        });
        navigation.replace("AvatarScreen");
      } else {
        Toast.show({
          type: ALERT_TYPE.DANGER,
          title: "Invalid Code",
          textBody: data.message || "Please enter the correct OTP.",
        });
      }
    } catch (error) {
      console.error("Verify OTP error:", error);
      Toast.show({
        type: ALERT_TYPE.DANGER,
        title: "Error",
        textBody: "Verification failed. Please try again.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View className="flex-1 bg-slate-50 dark:bg-zinc-900 items-center justify-center px-6">
      <Text className="text-3xl font-extrabold text-slate-900 dark:text-white mb-4">
        Verify OTP
      </Text>
      <Text className="text-slate-600 dark:text-zinc-400 text-center mb-8">
        We've sent a 4-digit code to {params?.countryCode} {params?.phoneNo}
      </Text>

      <TextInput
        className="border-2 border-emerald-500 w-48 h-16 text-center rounded-2xl text-2xl font-bold text-slate-900 dark:text-white bg-white dark:bg-zinc-800"
        keyboardType="numeric"
        maxLength={4}
        value={otp}
        onChangeText={setOtp}
        placeholder="____"
        placeholderTextColor="#94a3b8"
        editable={!isLoading}
      />

      <Pressable
        onPress={verifyOTP}
        disabled={isLoading || otp.length !== 4}
        className={`mt-8 w-48 h-14 rounded-2xl items-center justify-center ${
          isLoading || otp.length !== 4 ? "bg-slate-400" : "bg-emerald-600"
        }`}
      >
        {isLoading ? (
          <ActivityIndicator color="#ffffff" />
        ) : (
          <Text className="text-white font-bold text-lg">Verify</Text>
        )}
      </Pressable>

      <Pressable onPress={sendOTP} disabled={isSending} className="mt-4">
        <Text className="text-emerald-600 dark:text-emerald-400 font-semibold">
          {isSending ? "Sending..." : "Resend OTP"}
        </Text>
      </Pressable>
    </View>
  );
}