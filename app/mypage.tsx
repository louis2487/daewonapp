import { router } from "expo-router";
import * as SecureStore from "expo-secure-store";
import React, { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Alert, FlatList, RefreshControl, Text, TouchableOpacity, View } from "react-native";
import AdminUsers from "../components/AdminUsers";
import { Post, Posts, StatusType } from "../lib/api";
const STATUS_TABS: (StatusType | "all")[] = ["all", "published", "closed"];

export default function MyPage() {
 const [token, setToken] = useState<string | null>(null);
 const [me, setMe] = useState<string | null>(null);
  const [tab, setTab] = useState<(StatusType | "all")>("all");
  const [items, setItems] = useState<Post[]>([]);
  const [cursor, setCursor] = useState<string | undefined>(undefined);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  useEffect(() => {
    (async () => {
      setMe(await SecureStore.getItemAsync("username"))
      setToken(await SecureStore.getItemAsync("isLogin"))
    })();
  }, []);
  const fetchList = useCallback(async (reset = false) => {
    if (loading) return;
    setLoading(true);
    try {
      const { items: list, next_cursor } = await Posts.list({
        status: tab === "all" ? undefined : tab,
        cursor: reset ? undefined : cursor,
        limit: 20,
      });
      const merged = reset ? list : [...items, ...list];
      const mine = me === "Admin" ? merged : merged.filter(p => p.author.username === me);
      setItems(mine);
      setCursor(next_cursor);
    } finally {
      setLoading(false);
    }
  }, [tab, cursor, items, me, loading]);

  useEffect(() => {
    setCursor(undefined);
    setItems([]);
    fetchList(true);
  }, [tab]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchList(true);
    setRefreshing(false);
  }, [fetchList]);

  const loadMore = useCallback(async () => {
    if (!cursor || loading) return;
    await fetchList(false);
  }, [cursor, loading, fetchList]);

  const onDelete = (post: Post) => {
    Alert.alert("삭제", "정말 삭제하시겠습니까?", [
      { text: "취소" },
      {
        text: "삭제",
        style: "destructive",
        onPress: async () => {
          const prev = items;
          setItems(prev.filter(i => i.id !== post.id));
          try {
            await Posts.remove(post.id, token!);
          } catch {
            Alert.alert("오류", "삭제에 실패했습니다.");
            setItems(prev);
          }
        },
      },
    ]);
  };

  const onClose = async (post: Post) => {
    const prev = items;
    const next = prev.map(p => (p.id === post.id ? { ...p, status: "closed" } : p));
    setItems(next);
    try {
      await Posts.changeStatus(post.id, "closed", token!);
    } catch {
      Alert.alert("오류", "마감 처리에 실패했습니다.");
      setItems(prev);
    }
  };

  const onPublish = async (post: Post) => {
    const prev = items;
    const next = prev.map(p => (p.id === post.id ? { ...p, status: "published" } : p));
    setItems(next);
    try {
      await Posts.changeStatus(post.id, "published", token!);
    } catch {
      Alert.alert("오류", "게시 처리에 실패했습니다.");
      setItems(prev);
    }
  };

  const onEdit = (post: Post) => {
    router.push({
        pathname: "/write",
        params: { id: String(post.id) },
      });
  };

  const renderItem = ({ item }: { item: Post }) => (
    <View style={{ backgroundColor: "#fff", borderRadius: 16, padding: 16, marginVertical: 8, gap: 8 }}>
      <Text style={{ fontSize: 16, fontWeight: "bold" }}>{item.title}</Text>
      <Text numberOfLines={2} style={{ color: "#555" }}>{item.content}</Text>
      <Text style={{ fontSize: 12, color: "#888" }}>
        상태: {item.status} · 지역: {item.province} {item.city}
      </Text>

      <View style={{ flexDirection: "row", gap: 8, marginTop: 8, flexWrap: "wrap" }}>
        <ActionBtn label="수정" onPress={() => onEdit(item)} />
        {item.status !== "closed" && <ActionBtn label="마감" onPress={() => onClose(item)} />}
        {item.status !== "published" && <ActionBtn label="게시" onPress={() => onPublish(item)} />}
        <ActionBtn label="삭제" danger onPress={() => onDelete(item)} />
      </View>
    </View>
  );

  return (
    <View style={{ flex: 1, padding: 16, backgroundColor: "#f4f6f8" }}>
      <View style={{ flexDirection: "row", gap: 8, marginBottom: 12 }}>
        {STATUS_TABS.map(s => (
          <Tab key={s} active={tab === s} label={s === "all" ? "전체" : s} onPress={() => setTab(s)} />
        ))}
       {me === "Admin" && <AdminUsers />}
      </View>

      <FlatList
        data={items}
        keyExtractor={(p) => String(p.id)}
        renderItem={renderItem}
        contentContainerStyle={{ paddingBottom: 40 }}
        onEndReachedThreshold={0.2}
        onEndReached={loadMore}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListFooterComponent={loading ? <ActivityIndicator style={{ marginTop: 12 }} /> : null}
        ListEmptyComponent={!loading ? <Text style={{ textAlign: "center", color: "#888", marginTop: 40 }}>내 글이 없습니다.</Text> : null}
      />
    </View>
  );
}

function Tab({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <TouchableOpacity onPress={onPress} style={{
      paddingVertical: 8, paddingHorizontal: 14, borderRadius: 999,
      backgroundColor: active ? "#111" : "#e9eef2"
    }}>
      <Text style={{ color: active ? "#fff" : "#333", fontWeight: "600" }}>{label}</Text>
    </TouchableOpacity>
  );
}

function ActionBtn({ label, onPress, danger }:{ label:string; onPress:()=>void; danger?:boolean }) {
  return (
    <TouchableOpacity onPress={onPress} style={{
      paddingVertical: 8, paddingHorizontal: 12, borderRadius: 10,
      backgroundColor: danger ? "#ffebe9" : "#eef2ff", borderWidth: 1, borderColor: danger ? "#ffd1cc" : "#dfe4ff"
    }}>
      <Text style={{ color: danger ? "#b32400" : "#223", fontWeight: "600" }}>{label}</Text>
    </TouchableOpacity>
  );
}
