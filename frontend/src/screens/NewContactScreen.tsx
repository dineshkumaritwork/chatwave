import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Pressable, Text, TouchableOpacity, View, TextInput, ScrollView, KeyboardAvoidingView, Platform } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { RootStack } from "../../App";
import { useNavigation } from "@react-navigation/native";
import { useLayoutEffect, useState } from "react";
import { AntDesign, Feather, Ionicons } from "@expo/vector-icons";
import CountryPicker, { Country, CountryCode } from "react-native-country-picker-modal";
import { validateCountryCode, validateFirstName, validateLastName, validatePhoneNo } from "../util/Validation";
import { ALERT_TYPE, Toast } from "react-native-alert-notification";
import UseSendNewContacts from "../socket/UseSendNewContacts";
import { useColorScheme } from "nativewind";

type NewContactScreenProp = NativeStackNavigationProp<
  RootStack,
  "NewContactScreen"
>;

export default function NewContactScreen() {
  const navigation = useNavigation<NewContactScreenProp>();
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";

  const [countryCode, setCountryCode] = useState<CountryCode>("LK");
  const [country, setCountry] = useState<Country | null>(null);
  const [show, setShow] = useState<boolean>(false);
  const [callingCode, setCallingCode] = useState("+94");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phoneNo, setPhoneNo] = useState("");
  const [firstNameFocused, setFirstNameFocused] = useState(false);
  const [lastNameFocused, setLastNameFocused] = useState(false);
  const [phoneFocused, setPhoneFocused] = useState(false);

  const newContact = UseSendNewContacts();
  const sendNewContact = newContact.sendNewContact;

  useLayoutEffect(() => {
    navigation.setOptions({
      headerShown: false,
    });
  }, [navigation]);

  const sendData = () => {
    sendNewContact({
      id: 0,
      firstName: firstName,
      lastName: lastName,
      countryCode: callingCode,
      contactNo: phoneNo,
      createdAt: "",
      updatedAt: "",
      status: ""
    });
    setFirstName("");
    setLastName("");
    setCallingCode("+94");
    setPhoneNo("");
    setCountry(null);
    setCountryCode("LK");
  };

  const handleSave = () => {
    const firstNameValid = validateFirstName(firstName);
    const lastNameValid = validateLastName(lastName);
    const countryCodeValid = validateCountryCode(callingCode);
    const phoneNoValid = validatePhoneNo(phoneNo);

    if (firstNameValid) {
      Toast.show({
        type: ALERT_TYPE.WARNING,
        title: "Warning",
        textBody: firstNameValid
      });
    } else if (lastNameValid) {
      Toast.show({
        type: ALERT_TYPE.WARNING,
        title: "Warning",
        textBody: lastNameValid
      });
    } else if (countryCodeValid) {
      Toast.show({
        type: ALERT_TYPE.WARNING,
        title: "Warning",
        textBody: countryCodeValid
      });
    } else if (phoneNoValid) {
      Toast.show({
        type: ALERT_TYPE.WARNING,
        title: "Warning",
        textBody: phoneNoValid
      });
    } else {
      sendData();
      Toast.show({
        type: ALERT_TYPE.SUCCESS,
        title: "Success",
        textBody: "Contact saved successfully!"
      });
      navigation.goBack();
    }
  };

  return (
    <View className={`flex-1 ${isDark ? "bg-zinc-900" : "bg-slate-50"}`}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1"
      >
        <SafeAreaView edges={['top']} className={isDark ? "bg-zinc-800" : "bg-white"}>
          <View className={`flex-row items-center px-4 py-4 ${isDark ? "bg-zinc-800" : "bg-white"} border-b ${isDark ? "border-zinc-700" : "border-slate-200"}`}>
            <TouchableOpacity
              onPress={() => navigation.goBack()}
              className="mr-4 p-2 -ml-2"
            >
              <Ionicons 
                name="arrow-back" 
                size={24} 
                color={isDark ? "#f1f5f9" : "#1e293b"} 
              />
            </TouchableOpacity>
            <Text className={`text-xl font-bold ${isDark ? "text-white" : "text-slate-900"}`}>
              New Contact
            </Text>
          </View>
        </SafeAreaView>

        <ScrollView 
          className="flex-1" 
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 20 }}
        >
          <View className="px-6 py-6">
            <View className="mb-5">
              <Text className={`text-sm font-semibold mb-2 ml-1 ${isDark ? "text-zinc-400" : "text-slate-600"}`}>
                First Name *
              </Text>
              <View className={`flex-row items-center rounded-2xl px-5 py-4 ${
                firstNameFocused 
                  ? isDark 
                    ? "bg-zinc-700 border-2 border-emerald-500" 
                    : "bg-white border-2 border-emerald-500"
                  : isDark 
                    ? "bg-zinc-700 border-2 border-zinc-700" 
                    : "bg-white border-2 border-slate-200"
              }`}>
                <Ionicons 
                  name="person-outline" 
                  size={20} 
                  color={firstNameFocused ? "#10b981" : isDark ? "#a1a1aa" : "#64748b"} 
                  style={{ marginRight: 12 }}
                />
                <TextInput
                  value={firstName}
                  onChangeText={setFirstName}
                  placeholder="Enter first name"
                  placeholderTextColor={isDark ? "#a1a1aa" : "#94a3b8"}
                  className={`flex-1 text-base ${isDark ? "text-white" : "text-slate-900"}`}
                  onFocus={() => setFirstNameFocused(true)}
                  onBlur={() => setFirstNameFocused(false)}
                  autoCapitalize="words"
                />
              </View>
            </View>

            <View className="mb-5">
              <Text className={`text-sm font-semibold mb-2 ml-1 ${isDark ? "text-zinc-400" : "text-slate-600"}`}>
                Last Name *
              </Text>
              <View className={`flex-row items-center rounded-2xl px-5 py-4 ${
                lastNameFocused 
                  ? isDark 
                    ? "bg-zinc-700 border-2 border-emerald-500" 
                    : "bg-white border-2 border-emerald-500"
                  : isDark 
                    ? "bg-zinc-700 border-2 border-zinc-700" 
                    : "bg-white border-2 border-slate-200"
              }`}>
                <Ionicons 
                  name="person-outline" 
                  size={20} 
                  color={lastNameFocused ? "#10b981" : isDark ? "#a1a1aa" : "#64748b"} 
                  style={{ marginRight: 12 }}
                />
                <TextInput
                  value={lastName}
                  onChangeText={setLastName}
                  placeholder="Enter last name"
                  placeholderTextColor={isDark ? "#a1a1aa" : "#94a3b8"}
                  className={`flex-1 text-base ${isDark ? "text-white" : "text-slate-900"}`}
                  onFocus={() => setLastNameFocused(true)}
                  onBlur={() => setLastNameFocused(false)}
                  autoCapitalize="words"
                />
              </View>
            </View>

            <View className="mb-5">
              <Text className={`text-sm font-semibold mb-2 ml-1 ${isDark ? "text-zinc-400" : "text-slate-600"}`}>
                Country *
              </Text>
              <TouchableOpacity
                onPress={() => setShow(true)}
                className={`flex-row items-center rounded-2xl px-5 py-4 ${isDark ? "bg-zinc-700 border-2 border-zinc-700" : "bg-white border-2 border-slate-200"}`}
                activeOpacity={0.7}
              >
                <Ionicons 
                  name="globe-outline" 
                  size={20} 
                  color={isDark ? "#a1a1aa" : "#64748b"} 
                  style={{ marginRight: 12 }}
                />
                <View className="flex-1 flex-row items-center">
                  <CountryPicker 
                    countryCode={countryCode}
                    withFilter
                    withFlag
                    withCountryNameButton
                    withCallingCode
                    visible={show}
                    onClose={() => setShow(false)}
                    onSelect={(c) => {
                      setCountryCode(c.cca2);
                      setCountry(c);
                      setCallingCode(`+${c.callingCode[0]}`);
                      setShow(false);
                    }}
                    theme={isDark ? {
                      backgroundColor: '#27272a',
                      onBackgroundTextColor: '#fafafa',
                      fontSize: 16,
                      filterPlaceholderTextColor: '#a1a1aa',
                      activeOpacity: 0.7,
                    } : undefined}
                  />
                </View>
                <AntDesign
                  name="down"
                  size={16}
                  color={isDark ? "#a1a1aa" : "#64748b"}
                />
              </TouchableOpacity>
            </View>

            <View className="mb-8">
              <Text className={`text-sm font-semibold mb-2 ml-1 ${isDark ? "text-zinc-400" : "text-slate-600"}`}>
                Phone Number *
              </Text>
              <View className={`flex-row items-center rounded-2xl overflow-hidden ${
                phoneFocused 
                  ? isDark 
                    ? "bg-zinc-700 border-2 border-emerald-500" 
                    : "bg-white border-2 border-emerald-500"
                  : isDark 
                    ? "bg-zinc-700 border-2 border-zinc-700" 
                    : "bg-white border-2 border-slate-200"
              }`}>
                <View className="flex-row items-center px-5 py-4">
                  <Ionicons 
                    name="call-outline" 
                    size={20} 
                    color={phoneFocused ? "#10b981" : isDark ? "#a1a1aa" : "#64748b"} 
                    style={{ marginRight: 12 }}
                  />
                  <Text className={`text-base font-semibold mr-2 ${isDark ? "text-zinc-300" : "text-slate-700"}`}>
                    {country ? `+${country.callingCode}` : callingCode}
                  </Text>
                  <View className={`h-8 w-px ${isDark ? "bg-zinc-600" : "bg-slate-300"} mr-3`} />
                </View>
                <TextInput
                  value={phoneNo}
                  onChangeText={setPhoneNo}
                  placeholder="Enter phone number"
                  placeholderTextColor={isDark ? "#a1a1aa" : "#94a3b8"}
                  keyboardType="phone-pad"
                  className={`flex-1 text-base pr-5 ${isDark ? "text-white" : "text-slate-900"}`}
                  onFocus={() => setPhoneFocused(true)}
                  onBlur={() => setPhoneFocused(false)}
                />
              </View>
            </View>

            <View className={`flex-row items-start p-4 rounded-2xl mb-6 ${isDark ? "bg-emerald-950/30" : "bg-emerald-50"}`}>
              <Ionicons 
                name="information-circle" 
                size={20} 
                color={isDark ? "#6ee7b7" : "#10b981"} 
                style={{ marginRight: 8, marginTop: 2 }}
              />
              <Text className={`flex-1 text-sm ${isDark ? "text-emerald-300" : "text-emerald-700"}`}>
                Make sure to enter the correct phone number including country code.
              </Text>
            </View>

            <TouchableOpacity
              onPress={handleSave}
              className="bg-emerald-600 rounded-2xl py-4 items-center justify-center shadow-lg mb-3"
              style={{
                shadowColor: "#10b981",
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.3,
                shadowRadius: 8,
                elevation: 5,
              }}
              activeOpacity={0.8}
            >
              <View className="flex-row items-center gap-2">
                <Ionicons name="checkmark-circle" size={24} color="white" />
                <Text className="text-white text-lg font-bold">
                  Save Contact
                </Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => navigation.goBack()}
              className={`rounded-2xl py-4 items-center justify-center ${isDark ? "bg-zinc-700" : "bg-white border-2 border-slate-200"}`}
              activeOpacity={0.8}
            >
              <Text className={`text-base font-semibold ${isDark ? "text-zinc-300" : "text-slate-700"}`}>
                Cancel
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}