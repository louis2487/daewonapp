import { Auth } from "@/lib/api";
import { setToken } from "@/store/authSlice";
import * as Notifications from "expo-notifications";
import { Link, router } from "expo-router";
import * as SecureStore from 'expo-secure-store';
import React, { useCallback, useEffect, useState } from "react";
import { Alert, Platform, Pressable, Text, TextInput, TouchableOpacity, View } from "react-native";
import { useDispatch } from "react-redux";

export default function LoginScreen() {
  const dispatch = useDispatch();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [pushToken, setPushToken] = useState<string | null>(null);
  const colors = {
    background: "#E5C196",
    card: "#f9f9f9",
    text: "#000",
    border: "#000",
    primary: "#4A6CF7",
    link: "blue",
  };
  useEffect(() => {
    async function initPush() {
      const ptoken = await getPushToken();
      setPushToken(ptoken);
    }
    initPush();
  }, []);
  const submit = useCallback(async () => {
    try {
      const res = await Auth.logIn(username, password, pushToken ?? undefined);

      if (!res?.token) throw new Error("NO_TOKEN");
      Alert.alert("알림", "로그인 성공!");
      await Promise.all([
        SecureStore.setItemAsync('isLogin', 'true'),
        SecureStore.setItemAsync('username', username),
        SecureStore.setItemAsync("token", res.token),
      ]);
      dispatch(setToken({ token: res.token, username: username }));
      router.replace("/list");
    } catch (e: any) {
      Alert.alert("푸시 토큰 확인", `pushToken: ${pushToken}`);
      Alert.alert("로그인 실패", e?.response?.data?.detail ?? "아이디 또는 비밀번호를 확인하세요");
    }
  }, [username, password, dispatch, router]);

  return (
    <View style={{ padding: 20, gap: 16, backgroundColor: colors.background, flex: 1 }}>
      <View>
        <Text style={{ paddingStart: 6, fontSize: 15, marginBottom: 10, color: colors.text }}>닉네임</Text>
        <TextInput
          placeholder="username"
          placeholderTextColor="#888"
          autoCapitalize="none"
          value={username}
          onChangeText={setUsername}
          style={{
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: 12,
            padding: 12,
            backgroundColor: colors.card,
            color: colors.text,
          }}
        />
      </View>

      <View style={{ marginBottom: 10 }}>
        <Text style={{ paddingStart: 6, fontSize: 15, marginBottom: 10, color: colors.text }}>비밀번호</Text>
        <TextInput
          placeholder="password"
          placeholderTextColor="#888"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
          style={{
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: 12,
            padding: 12,
            backgroundColor: colors.card,
            color: colors.text,
          }}
        />
      </View>

      <TouchableOpacity
        onPress={submit}
        style={{
          backgroundColor: colors.primary,
          borderRadius: 16,
          paddingVertical: 12,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Text style={{ color: "#fff", fontWeight: "bold", fontSize: 16 }}>로그인</Text>
      </TouchableOpacity>

      <View style={{ flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 6 }}>
        <Link href="/signup" asChild>
          <Pressable>
            <Text style={{ color: colors.link, paddingVertical: 6 }}>
              회원가입
            </Text>
          </Pressable>
        </Link>
        <Text style={{ color: colors.text, opacity: 0.6 }}>|</Text>
        <Link href="/findid" asChild>
          <Pressable>
            <Text style={{ color: colors.link, paddingVertical: 6 }}>아이디 찾기</Text>
          </Pressable>
        </Link>
        <Text style={{ color: colors.text, opacity: 0.6 }}>|</Text>
        <Link href="/resetpassword" asChild>
          <Pressable>
            <Text style={{ color: colors.link, paddingVertical: 6 }}>비밀번호 찾기</Text>
          </Pressable>
        </Link>
      </View>
    </View>
  );
}
async function getPushToken() {
  try {
    const { status } = await Notifications.requestPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("알림 권한 거부됨", "푸시 알림을 받기 위해 권한을 허용해주세요.");
      return null;
    }

    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync("default", {
        name: "default",
        importance: Notifications.AndroidImportance.MAX,
      });
    }

    const tokenData = await Notifications.getExpoPushTokenAsync();
    const token = tokenData.data;

    console.log("### EXPO PUSH TOKEN:", token);

    return token;
  } catch (err) {
    console.log("푸시 토큰 획득 오류:", err);
    return null;
  }
}