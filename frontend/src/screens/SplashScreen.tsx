
import {
  Image,
  StatusBar,
  Text,
  View,
  StyleSheet,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  withDelay,
  withSpring,
  Easing,
} from "react-native-reanimated";
import { useEffect } from "react";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStack } from "../../App";
import { useNavigation } from "@react-navigation/native";
import UseWebSocketPing from "../socket/UseWebSocketPing";

type Props = NativeStackNavigationProp<RootStack, "SplashScreen">;

export default function SplashScreen() {
  const navigation = useNavigation<Props>();
  UseWebSocketPing(60000);

  // Animations
  const badgeOpacity = useSharedValue(0);
  const badgeScale = useSharedValue(0.75);
  const textOpacity = useSharedValue(0);
  const textTranslateY = useSharedValue(16);
  const taglineOpacity = useSharedValue(0);
  const footerOpacity = useSharedValue(0);

  useEffect(() => {
    badgeOpacity.value = withDelay(150, withTiming(1, { duration: 600, easing: Easing.out(Easing.cubic) }));
    badgeScale.value = withDelay(150, withSpring(1, { damping: 13, stiffness: 110 }));


    textOpacity.value = withDelay(550, withTiming(1, { duration: 500 }));
    textTranslateY.value = withDelay(550, withSpring(0, { damping: 15, stiffness: 95 }));


    taglineOpacity.value = withDelay(850, withTiming(1, { duration: 450 }));

    footerOpacity.value = withDelay(1100, withTiming(1, { duration: 500 }));
  }, []);

  const badgeStyle = useAnimatedStyle(() => ({
    opacity: badgeOpacity.value,
    transform: [{ scale: badgeScale.value }],
  }));

  const textStyle = useAnimatedStyle(() => ({
    opacity: textOpacity.value,
    transform: [{ translateY: textTranslateY.value }],
  }));

  const taglineStyle = useAnimatedStyle(() => ({
    opacity: taglineOpacity.value,
  }));

  const footerStyle = useAnimatedStyle(() => ({
    opacity: footerOpacity.value,
  }));

  return (
    <LinearGradient
   
      colors={["#0f2f2b", "#0f766e", "#10b981"]}
      start={{ x: 0.1, y: 0 }}
      end={{ x: 0.9, y: 1 }}
      style={styles.container}
    >
      <StatusBar hidden />

      <View style={styles.centerContent}>
        {/* Icon badge */}
        <Animated.View style={[styles.iconBadge, badgeStyle]}>
          <Image
            source={require("../../assets/icon-mark.png")}
            style={styles.icon}
            resizeMode="contain"
          />
        </Animated.View>

        {/* App name */}
        <Animated.View style={[styles.nameWrap, textStyle]}>
          <Text style={styles.appName}>ChatWave</Text>
          <Animated.Text style={[styles.tagline, taglineStyle]}>
            Connect · Share · Belong
          </Animated.Text>
        </Animated.View>
      </View>

      {/* Footer */}
      <Animated.View style={[styles.footer, footerStyle]}>
        <Text style={styles.footerText}>
          {process.env.EXPO_PUBLIC_APP_OWNER
            ? `By ${process.env.EXPO_PUBLIC_APP_OWNER}  ·  `
            : ""}
          v{process.env.EXPO_PUBLIC_APP_VERSION || "1.0.0"}
        </Text>
      </Animated.View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  centerContent: {
    alignItems: "center",
    justifyContent: "center",
  },
  iconBadge: {
    width: 132,
    height: 132,
    borderRadius: 66,
    backgroundColor: "#ffffff",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.18,
    shadowRadius: 20,
    elevation: 10,
  },
  icon: {
    width: 72,
    height: 72,
  },
  nameWrap: {
    alignItems: "center",
    marginTop: 26,
  },
  appName: {
    fontSize: 36,
    fontWeight: "800",
    color: "#ffffff",
    letterSpacing: 0.5,
  },
  tagline: {
    marginTop: 8,
    fontSize: 12,
    fontWeight: "600",
    color: "rgba(255,255,255,0.85)",
    letterSpacing: 2,
    textTransform: "uppercase",
  },
  footer: {
    position: "absolute",
    bottom: 40,
    alignItems: "center",
  },
  footerText: {
    fontSize: 12,
    color: "rgba(255,255,255,0.75)",
    fontWeight: "500",
    letterSpacing: 0.5,
  },
});