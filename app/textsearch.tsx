import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, Text, TextInput, View } from "react-native";

function useDebounced<T>(value: T, delay = 350) {
  const [v, setV] = useState(value);
  useEffect(() => { const t = setTimeout(() => setV(value), delay); return () => clearTimeout(t); }, [value, delay]);
  return v;
}

type Item = { id: number; title: string; summary?: string | null; content?: string | null; created_at?: string | null; };

export default function TextSearchScreen() {
  const router = useRouter();
  const [q, setQ] = useState("");
  const dq = useDebounced(q, 350);

  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(false);
  const [nextCursor, setNextCursor] = useState<number | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [firstLoaded, setFirstLoaded] = useState(false);

  const API = process.env.EXPO_PUBLIC_API_URL; 

  const fetchList = async (reset = false) => {
    if (loading) return;
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (dq) params.set("q", dq);
      if (!reset && nextCursor) params.set("after_id", String(nextCursor));
      params.set("limit", "20");

      const res = await fetch(`${API}/search?${params.toString()}`);
      const data = await res.json();
      setItems(reset ? data.items : [...items, ...data.items]);
      setNextCursor(data.next_cursor ?? null);
      if (!firstLoaded) setFirstLoaded(true);
    } finally {
      setLoading(false);
    }
  };

  // 검색어가 바뀔 때마다 첫 페이지 리셋
  useEffect(() => {
    (async () => {
      setNextCursor(null);
      await fetchList(true);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dq]);

  const onEndReached = () => {
    if (!loading && nextCursor) fetchList(false);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    setNextCursor(null);
    await fetchList(true);
    setRefreshing(false);
  };

  return (
    <View style={{ flex: 1, padding: 12, gap: 8, backgroundColor: "#F4F6F8" }}>
      <TextInput
        placeholder="제목을 입력하세요"
        value={q}
        onChangeText={setQ}
        autoFocus
        style={{
          height: 44, paddingHorizontal: 12,
          borderRadius: 10, backgroundColor: "white",
          borderWidth: 1, borderColor: "#E5E7EB",
        }}
      />

      <FlatList
        data={items}
        keyExtractor={(it) => String(it.id)}
        contentContainerStyle={{ paddingVertical: 4 }}
        renderItem={({ item }) => (
          <Pressable
            onPress={() => router.push(`/post/${item.id}`)}
            style={{
              backgroundColor: "white", borderRadius: 10, padding: 12,
              borderWidth: 1, borderColor: "#EAECF0", marginBottom: 8,
            }}
          >
            <Text style={{ fontWeight: "700", fontSize: 15 }}>{item.title}</Text>
            {!!item.summary && (
              <Text numberOfLines={2} style={{ marginTop: 6, color: "#4B5563" }}>
                {item.summary}
              </Text>
            )}
          </Pressable>
        )}
        onEndReachedThreshold={0.3}
        onEndReached={onEndReached}
        refreshing={refreshing}
        onRefresh={onRefresh}
        ListFooterComponent={loading ? <View style={{ padding: 16 }}><ActivityIndicator /></View> : null}
        ListEmptyComponent={
          firstLoaded && !loading ? (
            <View style={{ alignItems: "center", padding: 24 }}>
              <Text>검색 결과가 없습니다.</Text>
            </View>
          ) : null
        }
      />
    </View>
  );
}