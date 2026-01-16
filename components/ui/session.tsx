import { clearToken, setToken } from "@/store/authSlice";
import type { RootState } from "@/store";
import { usePathname, useRouter } from "expo-router";
import * as SecureStore from "expo-secure-store";
import { useCallback, useEffect, useState } from "react";
import { Alert, Pressable, Text, View } from "react-native";
import { useDispatch, useSelector } from "react-redux";
export default function SessionPill() {
  const dispatch = useDispatch();
  const router = useRouter();
  const pathname = usePathname();
  const authUsername = useSelector((s: RootState) => s.auth.username);
  const authToken = useSelector((s: RootState) => s.auth.token);
  const isLoggedIn = Boolean(authToken && authUsername);
  const colors = {
    background: "black",
    card: "#fff",
    text: "#fff",
    border: "#fff",
    primary: "#4A6CF7",
    link: "blue",
  };

  const reload = useCallback(async () => {
    const [isLoginStr, name, token] = await Promise.all([
      SecureStore.getItemAsync("isLogin"),
      SecureStore.getItemAsync("username"),
      SecureStore.getItemAsync("token"),
    ]);
    const isLogin = isLoginStr === "true";
    const canRestore = isLogin && !!name && !!token;

    // 중요: SecureStore 값이 일시적으로 비어있거나 읽기 실패가 있어도
    // 여기서 clearToken()을 호출하면 화면 이동 때마다 "로그인 풀림"이 발생할 수 있음.
    // 복원 성공(setToken)만 수행하고, 실패는 무시(로그아웃은 명시적 액션에서만 처리).
    if (canRestore) {
      dispatch(setToken({ token: token!, username: name! }));
    }
  }, [dispatch]);

  useEffect(() => {
    if (isLoggedIn) return;
    reload();
  }, [pathname, reload, isLoggedIn]);
  const onPress = () => {
    if (!isLoggedIn) {
      router.push({ pathname: "/login" });
      return
    }
    else {
      Alert.alert("로그아웃", "정말 로그아웃할까요?", [
        { text: "취소", style: "cancel" },
        {
          text: "로그아웃",
          style: "destructive",
          onPress: () => {
            (async () => {
              await Promise.all([
                SecureStore.deleteItemAsync("isLogin"),
                SecureStore.deleteItemAsync("username"),
                SecureStore.deleteItemAsync("token"),
              ]);
              dispatch(clearToken());
            })();
          },
        },
      ],
        { cancelable: true }
      );
    }
  }
  return (
    <Pressable
      onPress={onPress}
      style={{
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        marginTop: -22,
        backgroundColor: "#4B5A2A",
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 4, }}>
        <View
          style={{
            width: 10,
            height: 10,
            borderRadius: 6,
            backgroundColor: isLoggedIn ? "#10b981" : "#ef4444",
          }}
        />
        <Text style={{ fontSize: 15, fontWeight: "bold", color: colors.text }}>
          {isLoggedIn ? authUsername : "로그인"}
        </Text>
      </View>
    </Pressable>
  );
}
