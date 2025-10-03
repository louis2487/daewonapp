import { router } from "expo-router";
import { useState } from "react";
import { Alert, KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, TouchableOpacity, View, useColorScheme } from "react-native";
import { Auth } from "../lib/api";

export default function SignupScreen() {
  const [password, setPassword] = useState("");
  const [username, setUserName] = useState("");
  const [name, setName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [position, setPosition] = useState("");
  const [region, setRegion] = useState("");

  const today = new Date();
  const signup_date = today.toISOString().slice(0, 10);

  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";

  const submit = async () => {
    try {
      await Auth.signUp(username, password, name, phoneNumber, position, region, signup_date);
      Alert.alert("알림", "회원가입 성공!");
      router.replace("/login");
    } catch (e: any) {
      Alert.alert("가입 실패", e?.response?.data?.detail ?? "잠시 후 다시 시도");
    }
  };
  const colors = {
    background: isDark ? "#000" : "#fff",
    card: isDark ? "#1c1c1e" : "#f9f9f9",
    text: isDark ? "#fff" : "#000",
    border: isDark ? "#333" : "#ddd",
    primary: "#4A6CF7",
    link: isDark ? "#90caf9" : "blue",
  };

  const inputStyle = {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 12,
    backgroundColor: colors.card,
    color: colors.text,
  } as const;
  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.select({ ios: "padding", android: "height" }) as any}
      keyboardVerticalOffset={100}
    >
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12, backgroundColor: colors.background }}>

        <View>
          <Text style={{ color: colors.text, fontSize: 15, marginBottom: 6 }}>닉네임</Text>
          <TextInput
            placeholder="username"
            placeholderTextColor={isDark ? "#888" : "#666"}
            value={username}
            onChangeText={setUserName}
            style={inputStyle}
          />
        </View>

        <View>
          <Text style={{ color: colors.text, fontSize: 15, marginBottom: 6 }}>비밀번호</Text>
          <TextInput
            placeholder="password"
            secureTextEntry
            placeholderTextColor={isDark ? "#888" : "#666"}
            value={password}
            onChangeText={setPassword}
            style={inputStyle}
          />
        </View>

        <View>
          <Text style={{ color: colors.text, fontSize: 15, marginBottom: 6 }}>성함</Text>
          <TextInput
            placeholder="김철수"
            placeholderTextColor={isDark ? "#888" : "#666"}
            value={name}
            onChangeText={setName}
            style={inputStyle}
          />
        </View>

        <View>
          <Text style={{ color: colors.text, fontSize: 15, marginBottom: 6 }}>직책</Text>
          <TextInput
            placeholder="팀장"
            placeholderTextColor={isDark ? "#888" : "#666"}
            value={position}
            onChangeText={setPosition}
            style={inputStyle}
          />
        </View>

        <View>
          <Text style={{ color: colors.text, fontSize: 15, marginBottom: 6 }}>전화번호</Text>
          <TextInput
            placeholder="01012345678"
            placeholderTextColor={isDark ? "#888" : "#666"}
            value={phoneNumber}
            onChangeText={setPhoneNumber}
            style={inputStyle}
            keyboardType="phone-pad"
          />
        </View>

        <View>
          <Text style={{ color: colors.text, fontSize: 15, marginBottom: 6 }}>거주지역</Text>
          <TextInput
            placeholder="평택"
            placeholderTextColor={isDark ? "#888" : "#666"}
            value={region}
            onChangeText={setRegion}
            style={inputStyle}
          />
        </View>

        <TouchableOpacity
          onPress={submit}
          style={{
            backgroundColor: colors.primary,
            borderRadius: 16,
            paddingVertical: 12,
            alignItems: "center",
            marginTop: 16,
          }}
        >
          <Text style={{ color: "#fff", fontWeight: "bold", fontSize: 16 }}>등록</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}