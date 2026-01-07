import { clearToken, setToken } from "@/store/authSlice";
import { usePathname, useRouter } from "expo-router";
import * as SecureStore from "expo-secure-store";
import { useCallback, useEffect, useState } from "react";
import { Alert, Pressable, Text, View, useColorScheme } from "react-native";
import { useDispatch } from "react-redux";
export default function SessionPill() {
  const dispatch = useDispatch();
  const router = useRouter();
  const scheme = useColorScheme();
  const pathname = usePathname();
  const [storedUsername, setStoredUsername] = useState<string | null>(null);
  const [storedIsLogin, setStoredIsLogin] = useState<boolean>(false);
  const isDark = scheme === "dark";
  const [currentUsername, setCurrentUsername] = useState<string | null>(null);
  const colors = {
    background: "black",
    card: isDark ? "#1c1c1e" : "#fff",
    text: "#fff",
    border: isDark ? "#000" : "#fff",
    primary: "#4A6CF7",
    link: isDark ? "#90caf9" : "blue",
  };

  const reload = useCallback(async () => {
    const [isLoginStr, name, token] = await Promise.all([
      SecureStore.getItemAsync("isLogin"),
      SecureStore.getItemAsync("username"),
      SecureStore.getItemAsync("token"),
    ]);
    const isLogin = isLoginStr === "true";
    setStoredIsLogin(isLogin);
    setStoredUsername(name ?? null);

    if (isLogin && name) {
      dispatch(setToken({ token: token ?? "", username: name }));
    } else {
      dispatch(clearToken());
    }
  }, [dispatch]);

  useEffect(() => { reload(); }, [pathname, reload]);
  useEffect(() => {
    (async () => {
      const stored = await SecureStore.getItemAsync("username");
      setCurrentUsername(stored);
    })();
  }, []);
  const onPress = () => {
    if (!storedIsLogin) {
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
              setStoredIsLogin(false);
              setStoredUsername(null);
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
            backgroundColor: storedIsLogin ? "#10b981" : "#ef4444",
          }}
        />
        <Text style={{ fontSize: 15, fontWeight: "bold", color: colors.text }}>
          {storedIsLogin ? storedUsername : "로그인"}
        </Text>
      </View>
    </Pressable>
  );
}
