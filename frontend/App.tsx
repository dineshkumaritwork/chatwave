import { AlertNotificationRoot } from "react-native-alert-notification";
import "./global.css";
import { NavigationContainer, DefaultTheme, DarkTheme } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import SplashScreen from "./src/screens/SplashScreen";
import SignUpScreen from "./src/screens/SignUpScreen";
import SignInScreen from "./src/screens/SignInScreen";
import { useContext, ContextType } from "react";
import { AuthContext, AuthProvider } from "./src/components/AuthProvider";
import ContactScreen from "./src/screens/ContactScreen";
import { ThemeProvider, useTheme } from "./src/theme/ThemeProvider";
import { UserRegistrationProvider } from "./src/components/UserContext";
import AvatarScreen from "./src/screens/AvatarScreen";
import HomeTabs from "./src/screens/HomeTabs";
import OTPScreen from "./src/screens/OTPScreen";
import NewChatScreen from "./src/screens/NewChatScreen";
import SingleChatScreen from "./src/screens/SingleChatScreen";
import ProfileScreen from "./src/screens/ProfileScreen";
import SettingScreen from "./src/screens/SettingScreen";
import StoriesScreen from "./src/screens/StoriesScreen";
import { WebSocketProvider } from "./src/socket/WebSocketProvider";
import NewContactScreen from "./src/screens/NewContactScreen";

export type RootStack = {
  SplashScreen: undefined;
  SignUpScreen: undefined;
  SignInScreen: undefined;
  HomeScreen: undefined;
  ContactScreen: undefined;
  HomeTabs: undefined;
  OTPScreen: { countryCode: string; phoneNo: string };
  AvatarScreen: undefined;
  ProfileScreen: undefined;
  SettingScreen: undefined;
  SingleChatScreen: {
    chatId: number;
    friendName: string;
    lastSeenTime: string;
    profileImage: string;
  };
  StoriesScreen: {
    stories: any[];
    initialIndex: number;
    userName: string;
    userImage?: string;
    isMyStory?: boolean;
  };
  NewChatScreen: undefined;
  NewContactScreen: undefined;
};

const Stack = createNativeStackNavigator<RootStack>();


const AppLightNavTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: "#f8fafc",
    card: "#ffffff",
    border: "#e2e8f0",
    text: "#0f172a",
    primary: "#059669",
  },
};

const AppDarkNavTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: "#18181b",
    card: "#1c1c1f",
    border: "#3f3f46",
    text: "#fafafa",
    primary: "#10b981",
  },
};

// Rendered *inside* ThemeProvider so it can read the live theme and hand
// NavigationContainer the matching palette (fixes the white flash / stuck
// look when switching theme).
type AuthCtxValue = ContextType<typeof AuthContext>;

function AppNavigator({ auth }: { auth: AuthCtxValue }) {
  const { applied } = useTheme();

  return (
    <NavigationContainer theme={applied === "dark" ? AppDarkNavTheme : AppLightNavTheme}>
      <Stack.Navigator
        initialRouteName="SplashScreen"
        screenOptions={{ animation: "fade" }}
      >
        {auth?.isLoading ? (
          <Stack.Screen name="SplashScreen" component={SplashScreen} options={{ headerShown: false }} />
        ) : auth?.userId === null ? (
          <Stack.Group>
            <Stack.Screen name="SignUpScreen" component={SignUpScreen} options={{ headerShown: false }} />
            <Stack.Screen name="SignInScreen" component={SignInScreen} options={{ headerShown: false }} />
            <Stack.Screen name="ContactScreen" component={ContactScreen} options={{ headerShown: false }} />
            <Stack.Screen name="OTPScreen" component={OTPScreen} options={{ headerShown: false }} />
            <Stack.Screen name="AvatarScreen" component={AvatarScreen} options={{ headerShown: false }} />
          </Stack.Group>
        ) : (
          <Stack.Group>
            <Stack.Screen name="HomeTabs" component={HomeTabs} options={{ headerShown: false }} />
            <Stack.Screen name="NewChatScreen" component={NewChatScreen} options={{ headerShown: false }} />
            <Stack.Screen name="SingleChatScreen" component={SingleChatScreen} options={{ headerShown: false }} />
            <Stack.Screen name="ProfileScreen" component={ProfileScreen} options={{ headerShown: false }} />
            <Stack.Screen name="SettingScreen" component={SettingScreen} options={{ headerShown: false }} />
            <Stack.Screen name="StoriesScreen" component={StoriesScreen} options={{ headerShown: false }} />
            <Stack.Screen name="NewContactScreen" component={NewContactScreen} options={{ headerShown: false }} />
          </Stack.Group>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

function ChatApp() {
  const auth = useContext(AuthContext);

  return (
    <WebSocketProvider userId={auth ? Number(auth.userId) : 0}>
      <ThemeProvider>
        <UserRegistrationProvider>
          <AppNavigator auth={auth} />
        </UserRegistrationProvider>
      </ThemeProvider>
    </WebSocketProvider>
  );
}

export default function App() {
  return (
    <AlertNotificationRoot>
      <AuthProvider>
        <ChatApp />
      </AuthProvider>
    </AlertNotificationRoot>
  );
}
