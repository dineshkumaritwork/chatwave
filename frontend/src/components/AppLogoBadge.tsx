import { Image, Text, View } from "react-native";

/**
 * Reusable header mark for auth screens (Sign In / Sign Up / Contact)
 */
export default function AppLogoBadge({ size = 72 }: { size?: number }) {
  return (
    <View className="items-center">
      <View
        className="items-center justify-center rounded-full bg-white dark:bg-slate-900 shadow-md border border-slate-100 dark:border-slate-800"
        style={{ width: size, height: size }}
      >
        <Image
          source={require("../../assets/icon-mark.png")}
          style={{ width: size * 0.55, height: size * 0.55 }}
          resizeMode="contain"
        />
      </View>
      {/* <Text className="mt-2 text-base font-extrabold text-emerald-600 dark:text-emerald-400 tracking-wide">
        ChatWave
      </Text> */}
    </View>
  );
}