import type { RootState } from "@/store";
import { useFocusEffect } from "@react-navigation/native";
import React, { useCallback, useState } from "react";
import { ActivityIndicator, Alert, FlatList, RefreshControl, Text, View } from "react-native";
import { useSelector } from "react-redux";
import PostCard from "../components/ui/postcard";
import type { Post } from "../lib/api";
import { Posts } from "../lib/api";

export default function LikedPostsScreen() {
  const { username } = useSelector((state: RootState) => state.auth);
  const isLogin = Boolean(username);
  const [items, setItems] = useState<Post[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const fetchLikedPosts = async (next?: string) => {
    if (!isLogin) return;
    setLoading(true);
    try {
      const { items: fetched = [], next_cursor } = await Posts.listLiked({
        username: username!,
        cursor: next,
        limit: 10,
      });

      const withLikedFlag = fetched.map((p: Post) => ({
        ...p,
        liked: true,
      }));

      setItems((prev) => {
        const byId = new Map<number, Post>();
        (next ? [...prev, ...withLikedFlag] : withLikedFlag).forEach((p: Post) => {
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
    await fetchLikedPosts();
    setRefreshing(false);
  };

  useFocusEffect(
    useCallback(() => {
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
          renderItem={({ item }) =>
            <View style={{
              backgroundColor: "#fff",
              borderRadius: 15,
              marginBottom: 4,
              overflow: 'hidden',
              padding: 1,
              borderWidth: 1,
              borderColor: "black",
            }}
            >
              <PostCard post={item} />
            </View>
          }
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
