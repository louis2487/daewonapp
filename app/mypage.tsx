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

  const colors = {
    background: "#E5D7C4",
    card:  "#fff",
    text:  "#000",
    border:  "#000",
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


  useEffect(() => {
    (async () => {
      const [u, t] = await Promise.all([
        SecureStore.getItemAsync("username"),
        SecureStore.getItemAsync("token"), 
      ]);
      setMe(u);
      setToken(t);
    })();
  }, []);

const fetchList = useCallback(
  async (reset = false) => {
    if (loading || !me) return;
    setLoading(true);

    try {
      const { items: list, next_cursor } = await Posts.mylist(
        1, 
        me,
        {
          status: tab === "all" ? undefined : tab,
          cursor: reset ? undefined : cursor,
          limit: 20,
        }
      );

      const merged = reset ? list : [...items, ...list];

      setItems(merged);
      setCursor(next_cursor);
    } finally {
      setLoading(false);
    }
  },
  [tab, cursor, items, me, loading]
);

  useEffect(() => {
    if (!me) return;
    setCursor(undefined);
    setItems([]);
    fetchList(true);
  }, [tab, me]); 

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

  const statusLabel = (s: string) => {
    if (s === "published") return "게시내역";
    if (s === "closed") return "마감내역";
    return s;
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
      <Text numberOfLines={2} style={{ color: colors.text }}>
        {item.content}
      </Text>
      <Text style={{ fontSize: 12, color: colors.text }}>
        상태: {statusLabel(item.status)} · 지역: {item.province} {item.city}
      </Text>

      <View style={{ flexDirection: "row", gap: 8, marginTop: 8, flexWrap: "wrap" }}>
        <ActionBtn
          label="게시"
          onPress={() => onPublish(item)}
          disabled={item.status === "published"}
          colors={colors}
        />
        <ActionBtn label="수정" onPress={() => onEdit(item)} colors={colors} />
        <ActionBtn
          label="마감"
          onPress={() => onClose(item)}
          disabled={item.status === "closed"}
          colors={colors}
        />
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
            label={s === "all" ? "전체" : s === "published" ? "게시내역" : "마감내역"}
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
            <Text style={{ textAlign: "center", color: colors.text, marginTop: 40 }}>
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
  disabled,
  colors,
}: {
  label: string;
  onPress: () => void;
  danger?: boolean;
  disabled?: boolean;
  colors: any;
}) {
  const bg = danger ? (/* 위험 동작은 테마 중성 배경 + 보더로 */ colors.card) : colors.card;
  const border = danger ? "#ff6b63" : colors.border;
  const textColor = danger ? "#ff6b63" : colors.text;

  return (
    <TouchableOpacity
      onPress={disabled ? undefined : onPress}
      activeOpacity={disabled ? 1 : 0.2}
      style={{
        paddingVertical: 8,
        paddingHorizontal: 12,
        borderRadius: 10,
        backgroundColor: bg,
        borderWidth: 1,
        borderColor: border,
        opacity: disabled ? 0.35 : 1,
      }}
    >
      <Text style={{ color: textColor, fontWeight: "600" }}>{label}</Text>
    </TouchableOpacity>
  );
}
