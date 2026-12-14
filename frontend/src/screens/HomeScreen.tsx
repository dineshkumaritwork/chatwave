import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import {
  FlatList,
  Image,
  Modal,
  Platform,
  Pressable,
  StatusBar,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { RootStack } from "../../App";
import { useNavigation } from "@react-navigation/native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useContext, useLayoutEffect, useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import { Chat } from "../socket/chat";
import { AuthContext } from "../components/AuthProvider";
import { useColorScheme } from "nativewind";
import { useChatList } from "../socket/useChatList";
import { formatChatTime } from "../util/DateFormatter";

type HomeScreenProps = NativeStackNavigationProp<RootStack, "HomeScreen">;

export default function HomeScreen() {
  const navigation = useNavigation<HomeScreenProps>();
  const [search, setSearch] = useState("");
  const chatList = useChatList();
  const [isModalVisible, setModalVisible] = useState(false);
  const auth = useContext(AuthContext);
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";

  useLayoutEffect(() => {
    navigation.setOptions({
      headerShown: false,
    });
  }, [navigation]);

  const filterdChats = [...chatList]
    .filter((chat) => {
      return (
        chat.friendName.toLowerCase().includes(search.toLowerCase()) ||
        chat.lastMessage.toLowerCase().includes(search.toLowerCase())
      );
    })
    .sort(
      (a, b) =>
        new Date(b.lastTimeStamp).getTime() -
        new Date(a.lastTimeStamp).getTime()
    );

  const renderChatItem = ({ item }: { item: Chat }) => {
    const isMedia = item.mediaUrl && item.mediaUrl.trim().length > 0;
    const lastMessageDisplay = isMedia
      ? `📎 ${item.message || "Media"}`
      : item.lastMessage;

    const getProfileImage = () => {
      if (item.profileImage && 
          item.profileImage.trim() !== "" && 
          !item.profileImage.includes("undefined") &&
          !item.profileImage.includes("null")) {
        return item.profileImage;
      }
      
      const avatarName = item.friendName || "User";
      return `https://ui-avatars.com/api/?name=${encodeURIComponent(avatarName)}&background=random&bold=true`;
    };

    const getFriendStatus = () => {
      const currentUserId = auth?.userId;
      if (!currentUserId) return "OFFLINE";
      
      const isCurrentUserSender = item.from?.id.toString() === currentUserId.toString();
      const friendStatus = isCurrentUserSender
        ? item.to?.status
        : item.from?.status;
      
      return friendStatus || "OFFLINE";
    };

    const isOnline = getFriendStatus() === "ONLINE";

    return (
      <TouchableOpacity
        className={`flex-row items-center py-3 px-4 ${
          isDark ? "bg-zinc-800" : "bg-white"
        } my-0.5 active:opacity-70`}
        onPress={() => {
          navigation.navigate("SingleChatScreen", {
            chatId: item.friendId,
            friendName: item.friendName,
            lastSeenTime: formatChatTime(item.lastTimeStamp),
            profileImage: getProfileImage(),
          });
        }}
      >
        <View className="relative">
          <View className="h-16 w-16 rounded-full overflow-hidden border-2 border-slate-300 dark:border-zinc-700">
            <Image
              source={{ uri: getProfileImage() }}
              className="h-16 w-16"
            />
          </View>

          {isOnline && (
            <View className="absolute bottom-0 right-0 h-4 w-4 bg-green-500 rounded-full border-2 border-white dark:border-zinc-700" />
          )}
        </View>

        <View className="flex-1 ms-4">
          <View className="flex-row justify-between items-center mb-1">
            <Text
              className={`font-bold text-lg ${
                isDark ? "text-white" : "text-slate-900"
              }`}
              numberOfLines={1}
            >
              {item.friendName}
            </Text>
            <Text className={`text-xs ${isDark ? "text-zinc-400" : "text-slate-500"}`}>
              {formatChatTime(item.lastTimeStamp)}
            </Text>
          </View>
          <View className="flex-row justify-between items-center">
            <Text
              className={`flex-1 text-sm ${
                item.unreadCount > 0
                  ? isDark
                    ? "text-white font-semibold"
                    : "text-slate-900 font-semibold"
                  : isDark
                  ? "text-zinc-400"
                  : "text-slate-500"
              }`}
              numberOfLines={1}
              ellipsizeMode="tail"
            >
              {lastMessageDisplay}
            </Text>
            {item.unreadCount > 0 && (
              <View className="bg-emerald-600 rounded-full min-w-[24px] h-6 items-center justify-center px-2 ms-2">
                <Text className="text-white text-xs font-bold">
                  {item.unreadCount > 99 ? "99+" : item.unreadCount}
                </Text>
              </View>
            )}
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View className={`flex-1 ${isDark ? "bg-zinc-900" : "bg-slate-50"}`}>
      <StatusBar
        backgroundColor={isDark ? "#18181b" : "#ffffff"}
        barStyle={isDark ? "light-content" : "dark-content"}
      />

      {/* Header with SafeAreaView */}
      <SafeAreaView edges={['top']} className={isDark ? "bg-zinc-800" : "bg-white"}>
        <View
          className={`flex-row items-center justify-between px-4 py-4 ${
            isDark ? "bg-zinc-800" : "bg-white"
          } border-b ${isDark ? "border-zinc-700" : "border-slate-200"}`}
        >
          <Text className={`font-bold text-2xl ${isDark ? "text-white" : "text-slate-900"}`}>
            ChatWave
          </Text>
          
          <View className="flex-row items-center gap-5">
            <TouchableOpacity className="p-1">
              <Ionicons 
                name="camera-outline" 
                size={26} 
                color={isDark ? "#f1f5f9" : "#1e293b"} 
              />
            </TouchableOpacity>
            <TouchableOpacity 
              onPress={() => setModalVisible(true)}
              className="p-1"
            >
              <Ionicons 
                name="ellipsis-vertical" 
                size={24} 
                color={isDark ? "#f1f5f9" : "#1e293b"} 
              />
            </TouchableOpacity>
          </View>
        </View>

        {/* Search Bar */}
        <View className="px-4 py-3">
          <View
            className={`flex-row items-center ${
              isDark ? "bg-zinc-700" : "bg-slate-100"
            } rounded-full px-4 h-12`}
          >
            <Ionicons name="search" size={20} color={isDark ? "#a1a1aa" : "#64748b"} />
            <TextInput
              className={`flex-1 text-base ps-3 ${
                isDark ? "text-white" : "text-slate-900"
              }`}
              placeholder="Search conversations..."
              placeholderTextColor={isDark ? "#a1a1aa" : "#94a3b8"}
              value={search}
              onChangeText={(text) => setSearch(text)}
            />
            {search.length > 0 && (
              <TouchableOpacity onPress={() => setSearch("")}>
                <Ionicons
                  name="close-circle"
                  size={20}
                  color={isDark ? "#a1a1aa" : "#94a3b8"}
                />
              </TouchableOpacity>
            )}
          </View>
        </View>
      </SafeAreaView>

      <FlatList
        data={filterdChats}
        renderItem={renderChatItem}
        contentContainerStyle={{ paddingBottom: 20 }}
        keyExtractor={(item, index) => `${item.friendId}-${index}`}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View className="flex-1 items-center justify-center px-8 py-20">
            <View className={`w-24 h-24 rounded-full items-center justify-center mb-4 ${
              isDark ? "bg-zinc-700" : "bg-slate-200"
            }`}>
              <Ionicons
                name="chatbubbles-outline"
                size={48}
                color={isDark ? "#a1a1aa" : "#94a3b8"}
              />
            </View>
            <Text
              className={`text-xl font-bold mb-2 ${
                isDark ? "text-white" : "text-slate-900"
              }`}
            >
              No conversations yet
            </Text>
            <Text
              className={`text-center ${
                isDark ? "text-zinc-400" : "text-slate-500"
              }`}
            >
              Start a new chat by tapping the button below
            </Text>
          </View>
        }
      />

      <SafeAreaView edges={['bottom']} className="absolute bottom-0 right-6">
        <TouchableOpacity
          className="bg-emerald-600 h-16 w-16 rounded-2xl justify-center items-center shadow-lg active:scale-95 mb-4"
          style={{
            shadowColor: "#059669",
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.3,
            shadowRadius: 8,
            elevation: 8,
          }}
          onPress={() => navigation.navigate("NewChatScreen")}
        >
          <Ionicons name="chatbubble-ellipses" size={28} color="white" />
        </TouchableOpacity>
      </SafeAreaView>

      <Modal
        animationType="fade"
        visible={isModalVisible}
        transparent={true}
        onRequestClose={() => setModalVisible(false)}
      >
        <Pressable
          className="flex-1 bg-black/50"
          onPress={() => setModalVisible(false)}
        >
          <SafeAreaView edges={['top']} className="flex-1">
            <Pressable
              className="absolute top-20 right-5"
              onPress={(e) => e.stopPropagation()}
            >
              <View
                className={`${
                  isDark ? "bg-zinc-700" : "bg-white"
                } rounded-2xl w-60 p-2`}
                style={{
                  shadowColor: "#000",
                  shadowOffset: { width: 0, height: 4 },
                  shadowOpacity: 0.3,
                  shadowRadius: 8,
                  elevation: 8,
                }}
              >
                <TouchableOpacity
                  className={`flex-row items-center h-14 px-4 my-1 rounded-xl ${
                    isDark ? "active:bg-zinc-600" : "active:bg-slate-100"
                  }`}
                  onPress={() => {
                    navigation.navigate("ProfileScreen");
                    setModalVisible(false);
                  }}
                >
                  <Ionicons 
                    name="person-outline" 
                    size={20} 
                    color={isDark ? "#f1f5f9" : "#1e293b"} 
                    style={{ marginRight: 12 }}
                  />
                  <Text className={`font-semibold text-base ${isDark ? "text-white" : "text-slate-900"}`}>
                    My Profile
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  className={`flex-row items-center h-14 px-4 my-1 rounded-xl ${
                    isDark ? "active:bg-zinc-600" : "active:bg-slate-100"
                  }`}
                  onPress={() => {
                    navigation.navigate("SettingScreen");
                    setModalVisible(false);
                  }}
                >
                  <Ionicons 
                    name="settings-outline" 
                    size={20} 
                    color={isDark ? "#f1f5f9" : "#1e293b"} 
                    style={{ marginRight: 12 }}
                  />
                  <Text className={`font-semibold text-base ${isDark ? "text-white" : "text-slate-900"}`}>
                    Settings
                  </Text>
                </TouchableOpacity>

                <View className={`h-px ${isDark ? "bg-zinc-600" : "bg-slate-200"} my-1 mx-2`} />

                <TouchableOpacity
                  className={`flex-row items-center h-14 px-4 my-1 rounded-xl ${
                    isDark ? "active:bg-zinc-600" : "active:bg-slate-100"
                  }`}
                  onPress={() => {
                    if (auth) auth.signOut();
                    setModalVisible(false);
                  }}
                >
                  <Ionicons 
                    name="log-out-outline" 
                    size={20} 
                    color="#ef4444" 
                    style={{ marginRight: 12 }}
                  />
                  <Text className="font-semibold text-base text-red-500">
                    Log Out
                  </Text>
                </TouchableOpacity>
              </View>
            </Pressable>
          </SafeAreaView>
        </Pressable>
      </Modal>
    </View>
  );
}