import { Auth } from "@/lib/api";
import { setToken } from "@/store/authSlice";
import { Link, router } from "expo-router";
import * as SecureStore from 'expo-secure-store';
import React, { useCallback, useState } from "react";
import { Alert, Pressable, Text, TextInput, TouchableOpacity, View } from "react-native";
import { useDispatch } from "react-redux";
export default function LoginScreen() {
  const dispatch = useDispatch();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const submit = useCallback(async () => {
    try {
      const res = await Auth.logIn(username, password);
      if (!res?.token) throw new Error("NO_TOKEN");
      Alert.alert("알림", "로그인 성공!");
      await SecureStore.setItemAsync('isLogin', 'true');
      await SecureStore.setItemAsync("username", username);
      dispatch(setToken({ token: res.token, username: username }));
      router.replace("/list");
    } catch (e: any) {
      Alert.alert("로그인 실패", e?.response?.data?.detail ?? "아이디 또는 비밀번호를 확인하세요");
    }
  }, [username, password, dispatch]);

  return (
    <View style={{ padding: 20, gap: 16 }}>

      <View>
        <Text style={{ paddingStart: 6, fontSize: 15, marginBottom: 10 }}>닉네임</Text>
        <TextInput placeholder="username" autoCapitalize="none" value={username} onChangeText={setUsername}
          style={{ borderWidth: 1, borderColor: "#ddd", borderRadius: 12, padding: 12, backgroundColor: "#fff" }} />
      </View>

      <View style={{ marginBottom: 10 }}>
        <Text style={{ paddingStart: 6, fontSize: 15, marginBottom: 10 }}>비밀번호</Text>
        <TextInput placeholder="password" secureTextEntry value={password} onChangeText={setPassword}
          style={{ borderWidth: 1, borderColor: "#ddd", borderRadius: 12, padding: 12, backgroundColor: "#fff" }} />
      </View>

      <TouchableOpacity
        onPress={submit}
        style={{
          backgroundColor: "#4A6CF7",
          borderRadius: 16,
          paddingVertical: 12,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Text style={{ color: "#fff", fontWeight: "bold", fontSize: 16 }}>로그인</Text>
      </TouchableOpacity>

      <Link href="/signup" asChild>
        <Pressable><Text style={{ color: "blue", textAlign: "center", paddingVertical: 10 }}>아이디가 없다면 등록해주세요</Text></Pressable>
      </Link>
    </View>
  );
}
