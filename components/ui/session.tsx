import type { RootState } from "@/store";
import { clearToken } from "@/store/authSlice";
import { useRouter } from "expo-router";
import * as SecureStore from "expo-secure-store";
import { Alert, Pressable, Text, View, useColorScheme } from "react-native";
import { useDispatch, useSelector } from "react-redux";
export default function SessionPill() {
  const dispatch = useDispatch();
  const username = useSelector((s: RootState) => s.auth.username);
  const router = useRouter();
   const scheme = useColorScheme();
  const isDark = scheme === "dark";

 const colors = {
    background: isDark ? "#000" : "#fff",
    card: isDark ? "#1c1c1e" : "#f9f9f9",
    text: isDark ? "#fff" : "#000",
    border: isDark ? "#333" : "#ddd",
    primary: "#4A6CF7",
    link: isDark ? "#90caf9" : "blue",
  };

  const onPress = () => {
    if (!username) {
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
            SecureStore.deleteItemAsync('isLogin');
            SecureStore.deleteItemAsync("username");
            dispatch(clearToken());
          },
        },
      ]);
    }
  }
 return (
    <Pressable
      onPress={onPress}
      hitSlop={10}
      style={{
        marginLeft: 12,
        borderWidth: 1,
        padding: 10,
        borderRadius: 6,
        borderColor: colors.border,
        marginTop: -20,
        backgroundColor: colors.card,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        <View
          style={{
            width: 10,
            height: 10,
            borderRadius: 6,
            backgroundColor: username ? "#10b981" : "#ef4444",
          }}
        />
        <Text style={{ fontSize: 14, fontWeight: "bold", color: colors.text }}>
          {username ? username : "로그인"}
        </Text>
      </View>
    </Pressable>
  );
}
