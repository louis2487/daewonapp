import * as SecureStore from "expo-secure-store";
import React, { useState } from "react";
import { ActivityIndicator, Alert, FlatList, Pressable, Text, TextInput, TouchableOpacity, View } from "react-native";
import PostCard2 from "../components/ui/postcard2";
import { Posts, type Post } from "../lib/api";

export default function SearchScreen() {
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<Post[]>([]);
  const [loading, setLoading] = useState(false);
  const [storedIsLogin, setStoredIsLogin] = useState(false);
  
  React.useEffect(() => {
    (async () => {
      const isLoginStr = await SecureStore.getItemAsync("isLogin");
      setStoredIsLogin(isLoginStr === "true");
    })();
  }, []);

  const handleSearch = async () => {
    const q = query.trim();
    if (!q) return Alert.alert("알림", "검색어를 입력하세요.");

    setLoading(true);
    try {
      let cursor: string | undefined = undefined;
      const all: Post[] = [];

   
      while (true) {
        const { items: fetched = [], next_cursor } = await Posts.list({
          status: "published",
          cursor,
        });
        all.push(...fetched);
        if (!next_cursor) break;
        cursor = next_cursor;
      }
      
      const lower = q.toLowerCase();
      const filtered = all.filter(
        (p) => (p.title ?? "").toLowerCase().includes(lower)
      );

      console.log("SEARCH_RESULT", q, filtered.length, filtered[0]);
      setItems(filtered);
    } catch (err) {
      console.error("검색 실패:", err);
      Alert.alert("오류", "검색 중 문제가 발생했습니다.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: "#E5C196", padding: 10 }}>
      <View
        style={{
          flexDirection: "row",
          backgroundColor: "white",
          borderWidth: 1,
          borderColor: "black",
          borderRadius: 8,
          paddingHorizontal: 8,
          alignItems: "center",
          marginBottom: 10,
        }}
      >
        <TextInput
          style={{ flex: 1, height: 45, fontSize: 16 ,color: "black", }}
          placeholder="제목 검색"
          placeholderTextColor="#999"    
          value={query}
          onChangeText={setQuery}
          onSubmitEditing={handleSearch}
          returnKeyType="search"
        />
        <TouchableOpacity
          onPress={handleSearch}
          
          style={{
            backgroundColor: "#4A6CF7",
            paddingHorizontal: 16,
            paddingVertical: 10,
            borderRadius: 6,
          }}
        >
          <Text style={{ color: "white", fontWeight: "bold" }}>검색</Text>
        </TouchableOpacity>
      </View>

      {loading && <ActivityIndicator style={{ marginTop: 20 }} />}

      <FlatList
        data={items}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
          <View
            style={{
              backgroundColor: "#fff",
              borderRadius: 12,
              marginBottom: 6,
              overflow: "hidden",
              borderWidth: 1,
              borderColor: "black",
            }}
          >
            <GuardedTouch
              enabled={!Boolean(storedIsLogin)}
              onRequireLogin={() => Alert.alert("알림", "로그인이 필요합니다.")}
            >
              <PostCard2 post={item} />
            </GuardedTouch>
          </View>
        )}
        ListEmptyComponent={
          !loading ? (
            <Text
              style={{
                textAlign: "center",
                marginTop: 40,
                color: "black",
                fontSize: 16,
              }}
            >
              검색 결과가 없습니다.
            </Text>
          ) : null
        }
      />
    </View>
  );
}

function GuardedTouch({
  enabled,
  children,
  onRequireLogin,
}: {
  enabled: boolean;
  children: React.ReactNode;
  onRequireLogin?: () => void;
}) {
  return (
    <View style={{ position: "relative" }}>
      <View pointerEvents={enabled ? "none" : "auto"}>
        {children}
      </View>

      {enabled ? (
        <Pressable
          onPress={onRequireLogin}
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 1,
          }}
        />
      ) : null}
    </View>
  );
}
