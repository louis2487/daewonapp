// app/liked.tsx (또는 screens/LikedPostsScreen.tsx)
import type { RootState } from "@/store";
import { useFocusEffect } from "@react-navigation/native";
import React, { useCallback, useState } from "react";
import { ActivityIndicator, Alert, FlatList, RefreshControl, Text, View } from "react-native";
import { useSelector } from "react-redux";
import PostCard from "../components/ui/postcard";
import type { Post } from "../lib/api";
import { Posts } from "../lib/api";

export default function LikedPostsScreen() {
  // ✅ 로그인 판정: token X, username O
  const { username } = useSelector((state: RootState) => state.auth);
  const isLogin = Boolean(username);

  const [items, setItems] = useState<Post[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // ✅ username 기반으로 수정
  const fetchLikedPosts = async (next?: string) => {
    if (!isLogin) return;
    setLoading(true);
    try {
      const { items: fetched = [], next_cursor } = await Posts.listLiked({
        username: username!,            // ← 변경: username 전달
        cursor: next,
        limit: 10,
      });


      setItems((prev) => {
        const byId = new Map<number, Post>();
        (next ? [...prev, ...fetched] : fetched).forEach((p: Post) => {
          byId.set(p.id, p);
        });
        return Array.from(byId.values());
      });
      setCursor(next_cursor ?? null);
    } catch (err: any) {
      console.error("관심현장 로드 실패:", err?.response?.data ?? err?.message ?? err);
      Alert.alert("오류", "관심현장을 불러오는 데 실패했어요.");
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchLikedPosts(); // 처음부터 다시
    setRefreshing(false);
  };

  // 화면 진입/포커스 때마다 최신화
  useFocusEffect(
    useCallback(() => {
      // 첫 진입/재진입 시 초기화 후 재조회
      setItems([]);
      setCursor(null);
      fetchLikedPosts();
    }, [isLogin, username])
  );

  const loadMore = async () => {
    if (!loading && cursor) {
      await fetchLikedPosts(cursor);
    }
  };

  if (!isLogin) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <Text style={{ fontSize: 18, fontWeight: "bold", color: "gray" }}>
          로그인 후 관심현장을 확인할 수 있습니다.
        </Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: "#E5D7C4", padding: 8 }}>
      {loading && items.length === 0 ? (
        <ActivityIndicator size="large" style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => <PostCard post={item} />}
          onEndReached={loadMore}
          onEndReachedThreshold={0.5}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          ListEmptyComponent={
            !loading ? (
              <Text style={{ textAlign: "center", marginTop: 60, color: "#777", fontWeight: "bold" }}>
                관심 등록한 현장이 없습니다.
              </Text>
            ) : null
          }
          ListFooterComponent={
            loading && items.length > 0 ? <ActivityIndicator style={{ margin: 20 }} /> : null
          }
        />
      )}
    </View>
  );
}
