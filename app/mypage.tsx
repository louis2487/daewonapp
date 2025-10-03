import { router } from "expo-router";
import * as SecureStore from "expo-secure-store";
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  RefreshControl,
  Text,
  TouchableOpacity,
  View,
  useColorScheme,
} from "react-native";
import AdminUsers from "../components/AdminUsers";
import { Post, Posts, StatusType } from "../lib/api";

const STATUS_TABS: (StatusType | "all")[] = ["all", "published", "closed"];

export default function MyPage() {
  const scheme = useColorScheme();
  const isDark = scheme === "dark";

  // 간단 팔레트
  const colors = {
    background: isDark ? "#000" : "#fff",
    card: isDark ? "#1c1c1e" : "#f9f9f9",
    text: isDark ? "#fff" : "#000",
    border: isDark ? "#333" : "#ddd",
    primary: "#4A6CF7",
    link: isDark ? "#90caf9" : "blue",
  };

  const [token, setToken] = useState<string | null>(null);
  const [me, setMe] = useState<string | null>(null);
  const [tab, setTab] = useState<(StatusType | "all")>("all");
  const [items, setItems] = useState<Post[]>([]);
  const [cursor, setCursor] = useState<string | undefined>(undefined);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // ✅ 토큰/유저명 로드: token은 'token' 키에서, me는 'username'
  useEffect(() => {
    (async () => {
      const [u, t] = await Promise.all([
        SecureStore.getItemAsync("username"),
        SecureStore.getItemAsync("token"), // 기존엔 isLogin을 읽고 있어 삭제/상태변경시 실패 위험
      ]);
      setMe(u);
      setToken(t);
    })();
  }, []);

  // ✅ me(로그인 사용자)와 tab이 준비된 뒤에만 목록 호출
  const fetchList = useCallback(
    async (reset = false) => {
      if (loading || !me) return; // me가 없으면 필터 로직이 전부 걸러짐 → 기다렸다가 호출
      setLoading(true);
      try {
        const { items: list, next_cursor } = await Posts.list({
          status: tab === "all" ? undefined : tab,
          cursor: reset ? undefined : cursor,
          limit: 20,
        });

        const merged = reset ? list : [...items, ...list];

        // Admin이면 전체, 아니면 내 글만
        const mine = me === "Admin" ? merged : merged.filter((p) => p.author.username === me);

        setItems(mine);
        setCursor(next_cursor);
      } finally {
        setLoading(false);
      }
    },
    [tab, cursor, items, me, loading]
  );

  // ✅ tab 또는 me가 바뀔 때(= me 로딩 완료 포함) 초기화 후 재요청
  useEffect(() => {
    if (!me) return;
    setCursor(undefined);
    setItems([]);
    fetchList(true);
  }, [tab, me]); // 초기 진입 시 me 세팅된 뒤 자동 재호출

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchList(true);
    setRefreshing(false);
  }, [fetchList]);

  const loadMore = useCallback(async () => {
    if (!cursor || loading || !me) return;
    await fetchList(false);
  }, [cursor, loading, me, fetchList]);

  const onDelete = (post: Post) => {
    Alert.alert("삭제", "정말 삭제하시겠습니까?", [
      { text: "취소" },
      {
        text: "삭제",
        style: "destructive",
        onPress: async () => {
          const prev = items;
          setItems(prev.filter((i) => i.id !== post.id));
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
    const next = prev.map((p) => (p.id === post.id ? { ...p, status: "closed" } : p));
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
    const next = prev.map((p) => (p.id === post.id ? { ...p, status: "published" } : p));
    setItems(next);
    try {
      await Posts.changeStatus(post.id, "published", token!);
    } catch {
      Alert.alert("오류", "게시 처리에 실패했습니다.");
      setItems(prev);
    }
  };

  const onEdit = (post: Post) => {
    router.push({ pathname: "/write", params: { id: String(post.id) } });
  };

  const renderItem = ({ item }: { item: Post }) => (
    <View
      style={{
        backgroundColor: colors.card,
        borderRadius: 16,
        padding: 16,
        marginVertical: 8,
        gap: 8,
        borderWidth: 1,
        borderColor: colors.border,
      }}
    >
      <Text style={{ fontSize: 16, fontWeight: "bold", color: colors.text }}>{item.title}</Text>
      <Text numberOfLines={2} style={{ color: isDark ? "#bbb" : "#555" }}>
        {item.content}
      </Text>
      <Text style={{ fontSize: 12, color: isDark ? "#aaa" : "#888" }}>
        상태: {item.status} · 지역: {item.province} {item.city}
      </Text>

      <View style={{ flexDirection: "row", gap: 8, marginTop: 8, flexWrap: "wrap" }}>
        <ActionBtn label="수정" onPress={() => onEdit(item)} colors={colors} />
        {item.status !== "closed" && <ActionBtn label="마감" onPress={() => onClose(item)} colors={colors} />}
        {item.status !== "published" && (
          <ActionBtn label="게시" onPress={() => onPublish(item)} colors={colors} />
        )}
        <ActionBtn label="삭제" danger onPress={() => onDelete(item)} colors={colors} />
      </View>
    </View>
  );

  return (
    <View style={{ flex: 1, padding: 16, backgroundColor: colors.background }}>
      <View style={{ flexDirection: "row", gap: 8, marginBottom: 12 }}>
        {STATUS_TABS.map((s) => (
          <Tab
            key={s}
            active={tab === s}
            label={s === "all" ? "전체" : s}
            onPress={() => setTab(s)}
            colors={colors}
          />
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
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={isDark ? "#fff" : undefined}
            titleColor={isDark ? "#fff" : undefined}
          />
        }
        ListFooterComponent={loading ? <ActivityIndicator style={{ marginTop: 12 }} /> : null}
        ListEmptyComponent={
          !loading ? (
            <Text style={{ textAlign: "center", color: isDark ? "#aaa" : "#888", marginTop: 40 }}>
              내 글이 없습니다.
            </Text>
          ) : null
        }
      />
    </View>
  );
}

function Tab({
  label,
  active,
  onPress,
  colors,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
  colors: any;
}) {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={{
        paddingVertical: 8,
        paddingHorizontal: 14,
        borderRadius: 999,
        backgroundColor: active ? colors.primary : colors.card,
        borderWidth: 1,
        borderColor: active ? colors.primary : colors.border,
      }}
    >
      <Text style={{ color: active ? "#fff" : colors.text, fontWeight: "600" }}>{label}</Text>
    </TouchableOpacity>
  );
}

function ActionBtn({
  label,
  onPress,
  danger,
  colors,
}: {
  label: string;
  onPress: () => void;
  danger?: boolean;
  colors: any;
}) {
  const bg = danger ? (/* 위험 동작은 테마 중성 배경 + 보더로 */ colors.card) : colors.card;
  const border = danger ? "#ff6b63" : colors.border;
  const textColor = danger ? "#ff6b63" : colors.text;

  return (
    <TouchableOpacity
      onPress={onPress}
      style={{
        paddingVertical: 8,
        paddingHorizontal: 12,
        borderRadius: 10,
        backgroundColor: bg,
        borderWidth: 1,
        borderColor: border,
      }}
    >
      <Text style={{ color: textColor, fontWeight: "600" }}>{label}</Text>
    </TouchableOpacity>
  );
}
