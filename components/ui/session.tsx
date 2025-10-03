import type { RootState } from "@/store";
import { clearToken } from "@/store/authSlice";
import { useRouter } from "expo-router";
import * as SecureStore from "expo-secure-store";
import { Alert, Pressable, Text, View } from "react-native";
import { useDispatch, useSelector } from "react-redux";
export default function SessionPill() {
  const dispatch = useDispatch();
  const username = useSelector((s: RootState) => s.auth.username);
  const router = useRouter();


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
    <Pressable onPress={onPress} hitSlop={10} style={{
      marginLeft: 12,
      borderWidth: 1,
      padding: 10,
      borderRadius: 6,
      borderColor: "gray",
      marginTop: -20,
      backgroundColor: "white",
    }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        {username ? (<View
          style={{
            width: 10, height: 10, borderRadius: 6,
            backgroundColor: "#10b981",
          }}
        />) : (<View
          style={{
            width: 10, height: 10, borderRadius: 6,
            backgroundColor: "red",
          }}
        />)}

        {username ? (<Text style={{ fontSize: 14, fontWeight: "bold" }}>{username}</Text>)
          : <Text style={{ fontSize: 14, fontWeight: "bold" }}>로그인</Text>
        }
      </View>
    </Pressable>
  );
}
