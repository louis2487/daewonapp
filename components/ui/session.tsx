import { clearToken } from "@/store/authSlice";
import { usePathname, useRouter } from "expo-router";
import * as SecureStore from "expo-secure-store";
import { useEffect, useState } from "react";
import { Alert, Pressable, Text, View } from "react-native";
import { useDispatch } from "react-redux";
export default function SessionPill() {
  const dispatch = useDispatch();
  const [username, setUsername] = useState<string | null>(null);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    (async () => {
      setUsername(await SecureStore.getItemAsync("username"))
    })();
  }, []);

  const onPress = () => {
    if (!username) {
      router.push({ pathname: "/login" });
      return
    }

    if (pathname === "/mypage") {
      Alert.alert("로그아웃", "정말 로그아웃할까요?", [
        { text: "취소", style: "cancel" },
        {
          text: "로그아웃",
          style: "destructive",
          onPress: () => {
            SecureStore.deleteItemAsync('isLogin');
            SecureStore.deleteItemAsync("username");
            dispatch(clearToken());
            router.replace("/login");
          },
        },
      ]);
    } else {
      router.push({ pathname: "/mypage" });
    }
  }
  return (
    <Pressable onPress={onPress} hitSlop={10} style={{ paddingHorizontal: 10, paddingVertical: 6 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        <View
          style={{
            width: 8, height: 8, borderRadius: 4,
            backgroundColor: username ? "#10b981" : "#9ca3af",
          }}
        />
        <Text style={{ fontWeight: "600" }}>{username ?? "Guest"}</Text>
      </View>
    </Pressable>
  );
}
