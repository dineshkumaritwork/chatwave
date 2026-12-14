import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useLayoutEffect, useState } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { RootStack } from "../../App";
import { useNavigation } from "@react-navigation/native";
import { FlatList, Image, StatusBar, Text, TextInput, TouchableOpacity, View } from "react-native";
import { Feather, Ionicons } from "@expo/vector-icons";
import { User } from "../socket/chat";
import { useUserList } from "../socket/UseUserList";
import { useColorScheme } from "nativewind";

// The name the user saved this contact as; falls back to the registered name.
const nameOf = (u: User) =>
    (u.displayName && u.displayName.trim()) || `${u.firstName} ${u.lastName}`.trim();

type NewChatScreenProps = NativeStackNavigationProp<RootStack, "NewChatScreen">;

export default function NewChatScreen() {
    const navigation = useNavigation<NewChatScreenProps>();
    const [search, setSearch] = useState("");
    const users = useUserList();
    const { colorScheme } = useColorScheme();
    const isDark = colorScheme === "dark";

    useLayoutEffect(() => {
        navigation.setOptions({
            headerShown: false,
        });
    }, [navigation]);

    const renderItem = ({ item }: { item: User }) => {
        const isActive = item.status === "ONLINE";
        const profileUri = item.profileImage && 
            item.profileImage.trim() !== "" && 
            !item.profileImage.includes("undefined") &&
            !item.profileImage.includes("null")
            ? item.profileImage
            : `https://ui-avatars.com/api/?name=${encodeURIComponent(`${item.firstName} ${item.lastName}`)}&background=random&bold=true`;

        return (
            <TouchableOpacity
                className={`flex-row items-center px-4 py-3 mx-4 my-1.5 rounded-2xl ${
                    isDark ? "bg-zinc-700" : "bg-white"
                } shadow-sm`}
                style={{
                    shadowColor: "#000",
                    shadowOffset: { width: 0, height: 1 },
                    shadowOpacity: 0.1,
                    shadowRadius: 3,
                    elevation: 2,
                }}
                onPress={() => {
                    navigation.replace("SingleChatScreen", {
                        chatId: item.id,
                        friendName: nameOf(item),
                        lastSeenTime: item.updatedAt,
                        profileImage: profileUri,
                    });
                }}
            >
                <View className="relative mr-3">
                    <View className="w-14 h-14 rounded-full overflow-hidden border-2 border-slate-200 dark:border-zinc-700">
                        <Image
                            source={{ uri: profileUri }}
                            className="w-14 h-14"
                        />
                    </View>
                    {isActive && (
                        <View className="absolute bottom-0 right-0 w-4 h-4 bg-green-500 rounded-full border-2 border-white dark:border-zinc-700" />
                    )}
                </View>
                <View className="flex-1">
                    <Text
                        className={`font-bold text-base ${
                            isDark ? "text-white" : "text-slate-900"
                        }`}
                        numberOfLines={1}
                    >
                        {nameOf(item)}
                    </Text>
                    <Text
                        className={`text-sm mt-0.5 ${
                            isDark ? "text-zinc-400" : "text-slate-500"
                        }`}
                        numberOfLines={1}
                    >
                        {item.contactNo}
                    </Text>
                </View>
                <Ionicons
                    name="chevron-forward"
                    size={20}
                    color={isDark ? "#a1a1aa" : "#94a3b8"}
                />
            </TouchableOpacity>
        );
    };

    const filteredUsers = [...users]
        .filter((user) => {
            const searchLower = search.toLowerCase();
            return (
                nameOf(user).toLowerCase().includes(searchLower) ||
                user.firstName.toLowerCase().includes(searchLower) ||
                user.lastName.toLowerCase().includes(searchLower) ||
                user.contactNo.includes(search)
            );
        })
        .sort((a, b) => nameOf(a).localeCompare(nameOf(b)));

    return (
        <View className={`flex-1 ${isDark ? "bg-zinc-900" : "bg-slate-50"}`}>
            <StatusBar
                backgroundColor={isDark ? "#18181b" : "#ffffff"}
                barStyle={isDark ? "light-content" : "dark-content"}
            />

            {/* Header */}
            <SafeAreaView edges={["top"]} className={isDark ? "bg-zinc-800" : "bg-white"}>
                <View className={`px-4 py-4 ${isDark ? "bg-zinc-800" : "bg-white"} border-b ${isDark ? "border-zinc-700" : "border-slate-200"}`}>
                    <View className="flex-row items-center mb-4">
                        <TouchableOpacity
                            className="mr-3 p-1"
                            onPress={() => navigation.goBack()}
                        >
                            <Ionicons
                                name="arrow-back"
                                size={24}
                                color={isDark ? "#f1f5f9" : "#1e293b"}
                            />
                        </TouchableOpacity>
                        <View className="flex-1">
                            <Text
                                className={`text-2xl font-bold ${
                                    isDark ? "text-white" : "text-slate-900"
                                }`}
                            >
                                Select Contact
                            </Text>
                            <Text
                                className={`text-sm mt-0.5 ${
                                    isDark ? "text-zinc-400" : "text-slate-500"
                                }`}
                            >
                                {filteredUsers.length} {filteredUsers.length === 1 ? "contact" : "contacts"}
                            </Text>
                        </View>
                    </View>

                    <View className={`flex-row items-center px-4 h-12 rounded-full ${
                        isDark ? "bg-zinc-700" : "bg-slate-100"
                    }`}>
                        <Ionicons
                            name="search"
                            size={20}
                            color={isDark ? "#a1a1aa" : "#94a3b8"}
                        />
                        <TextInput
                            className={`flex-1 ml-2 text-base ${
                                isDark ? "text-white" : "text-slate-900"
                            }`}
                            placeholder="Search contacts..."
                            placeholderTextColor={isDark ? "#a1a1aa" : "#94a3b8"}
                            value={search}
                            onChangeText={setSearch}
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

            <View className="px-4 py-3">
                <TouchableOpacity
                    className="flex-row items-center p-4 rounded-2xl bg-emerald-600 shadow-lg"
                    style={{
                        shadowColor: "#10b981",
                        shadowOffset: { width: 0, height: 4 },
                        shadowOpacity: 0.3,
                        shadowRadius: 8,
                        elevation: 5,
                    }}
                    onPress={() => navigation.navigate("NewContactScreen")}
                >
                    <View className="w-12 h-12 bg-white/20 rounded-full items-center justify-center mr-3">
                        <Feather name="user-plus" size={24} color="white" />
                    </View>
                    <View className="flex-1">
                        <Text className="text-white font-bold text-base">
                            Add New Contact
                        </Text>
                        <Text className="text-emerald-100 text-sm mt-0.5">
                            Create a new contact to start chatting
                        </Text>
                    </View>
                    <Ionicons name="chevron-forward" size={20} color="white" />
                </TouchableOpacity>
            </View>

            {filteredUsers.length > 0 ? (
                <FlatList
                    data={filteredUsers}
                    renderItem={renderItem}
                    keyExtractor={(item) => item.id.toString()}
                    contentContainerStyle={{ paddingBottom: 20 }}
                    showsVerticalScrollIndicator={false}
                />
            ) : (
                <View className="flex-1 items-center justify-center px-8">
                    <View className={`w-24 h-24 rounded-full items-center justify-center mb-4 ${
                        isDark ? "bg-zinc-700" : "bg-slate-200"
                    }`}>
                        <Ionicons
                            name="people-outline"
                            size={48}
                            color={isDark ? "#a1a1aa" : "#94a3b8"}
                        />
                    </View>
                    <Text
                        className={`text-xl font-bold mb-2 ${
                            isDark ? "text-white" : "text-slate-900"
                        }`}
                    >
                        {search ? "No contacts found" : "No contacts yet"}
                    </Text>
                    <Text
                        className={`text-center ${
                            isDark ? "text-zinc-400" : "text-slate-500"
                        }`}
                    >
                        {search
                            ? "Try searching with a different name or number"
                            : "Add your first contact to start chatting"}
                    </Text>
                </View>
            )}
        </View>
    );
}