import { useFocusEffect } from "@react-navigation/native";
import { router } from "expo-router";
import React, { useCallback, useRef, useState } from "react";
import { ActivityIndicator, Alert, Animated, FlatList, Pressable, RefreshControl, Text, View } from "react-native";
import ScrollNavigator from "../components/ScrollNavigator";
import BottomBar from "../components/ui/BottomBar";
import PostCard from "../components/ui/postcard";
import { Auth, Posts, type Post } from "../lib/api";
import { getSession } from "../utils/session";

export default function CustomLikeScreen() {
  const [storedIsLogin, setStoredIsLogin] = useState(false);
  const [storedUsername, setStoredUsername] = useState<string | null>(null);
  const [hasCustomConditions, setHasCustomConditions] = useState(false);
  const [conditionsLoading, setConditionsLoading] = useState(false);
  const [conditionsChecked, setConditionsChecked] = useState(false);
  const [items, setItems] = useState<Post[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const scrollY = useRef(new Animated.Value(0)).current;
  const [contentHeight, setContentHeight] = useState(1);
  const [layoutHeight, setLayoutHeight] = useState(1);
  const listRef = useRef<FlatList>(null);
  const BOTTOM_BAR_HEIGHT = 61;
  // list.tsx 파란띠(티커)와 높이 통일: 14px * 1.5(line) + padding(3*2) = 27
  const HEADER_HEIGHT = 27;
  const HEADER_COLOR = "#2F6BFF";
  const spaceChars = useCallback((s: string) => s.split("").join("\u00A0"), []);
  // list.tsx 파란띠 텍스트 기준
  const HEADER_FONT_SIZE = 14;
  const HEADER_FONT_WEIGHT = "600" as const;

  const fetchCustomPosts = useCallback(async (username: string, next?: string) => {
    setLoading(true);
    try {
      const { items: fetched = [], next_cursor } = await Posts.listCustom({
        username,
        cursor: next,
        limit: 10,
        status: "published",
      });

      setItems((prev) => {
        const byId = new Map<number, Post>();
        (next ? [...prev, ...fetched] : fetched).forEach((p: Post) => byId.set(p.id, p));
        return Array.from(byId.values());
      });
      setCursor(next_cursor ?? null);
    } catch (err: any) {
      const status = err?.response?.status;
      console.error("맞춤현장 로드 실패:", err?.response?.data ?? err?.message ?? err);
      if (status === 401) {
        Alert.alert("세션 만료", "로그인이 만료되었습니다. 다시 로그인해주세요.", [
          { text: "확인", onPress: () => router.push("/login") },
        ]);
        return;
      }
      Alert.alert("오류", "맞춤현장을 불러오는 데 실패했어요.");
    } finally {
      setLoading(false);
    }
  }, []);

  const checkConditions = useCallback(async (username: string): Promise<boolean> => {
    try {
      const res = await Auth.getUser(username);
      const inds = (res as any)?.user?.custom_industry_codes ?? [];
      const regs = (res as any)?.user?.custom_region_codes ?? [];
      const hasIndustry = Array.isArray(inds) && inds.map((s: any) => String(s ?? "").trim()).filter(Boolean).length > 0;
      const hasRegion = Array.isArray(regs) && regs.map((s: any) => String(s ?? "").trim()).filter(Boolean).length > 0;
      return hasIndustry || hasRegion;
    } catch {
      return false;
    }
  }, []);

  const reloadAll = useCallback(async () => {
    const s = await getSession();
    setStoredIsLogin(s.isLogin);
    setStoredUsername(s.username);
    setItems([]);
    setCursor(null);

    if (!s.isLogin || !s.username) {
      setHasCustomConditions(false);
      setConditionsChecked(true);
      return;
    }

    setConditionsLoading(true);
    try {
      const has = await checkConditions(s.username);
      setHasCustomConditions(has);
      setConditionsChecked(true);
      if (!has) return;
      await fetchCustomPosts(s.username);
    } finally {
      setConditionsLoading(false);
    }
  }, [checkConditions, fetchCustomPosts]);

  const onRefresh = async () => {
    setRefreshing(true);
    await reloadAll();
    setRefreshing(false);
  };

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      (async () => {
        if (!alive) return;
        await reloadAll();
      })();
      return () => {
        alive = false;
      };
    }, [reloadAll])
  );

  const loadMore = async () => {
    if (loading) return;
    if (!cursor) return;
    if (!storedIsLogin || !storedUsername) return;
    if (!hasCustomConditions) return;
    await fetchCustomPosts(storedUsername, cursor);
  };

  const getMetrics = useCallback(
    () => ({
      contentHeight,
      layoutHeight,
    }),
    [contentHeight, layoutHeight]
  );

  if (!storedIsLogin) {
    return (
      <View style={{ flex: 1, backgroundColor: "#E5C196" }}>
        <View
          style={{
            height: HEADER_HEIGHT,
            backgroundColor: HEADER_COLOR,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Text style={{ color: "#fff", fontWeight: HEADER_FONT_WEIGHT, fontSize: HEADER_FONT_SIZE }}>
            {spaceChars("맞춤현장")}
          </Text>
        </View>
        <View style={{ flex: 1, justifyContent: "center", alignItems: "center", padding: 16 }}>
          <Text style={{ fontSize: 18, fontWeight: "bold", color: "gray", textAlign: "center" }}>
            로그인 후 맞춤현장을 확인할 수 있습니다.
          </Text>
        </View>
        <BottomBar
          onPressRegionSearch={() => router.push("/list")}
          onToggleMapSearch={() =>
            router.push({ pathname: "/list", params: { openMap: "1" } })
          }
        />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: "#E5C196" }}>
      <View
        style={{
          height: HEADER_HEIGHT,
          backgroundColor: HEADER_COLOR,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Text style={{ color: "#fff", fontWeight: HEADER_FONT_WEIGHT, fontSize: HEADER_FONT_SIZE }}>
          {spaceChars("맞춤현장")}
        </Text>
      </View>

      <View style={{ flex: 1 }}>
        {conditionsLoading && !conditionsChecked ? (
          <ActivityIndicator size="large" style={{ marginTop: 40 }} />
        ) : !hasCustomConditions ? (
          <View style={{ flex: 1, justifyContent: "center", alignItems: "center", padding: 18, gap: 12 }}>
            <Text style={{ textAlign: "center", color: "#555", fontWeight: "900", fontSize: 16, lineHeight: 22 }}>
              맞춤현장 조건이 없습니다.
              {"\n"}먼저 “맞춤현장 설정”에서 업종/지역을 선택해주세요.
            </Text>
            <Pressable
              onPress={() => router.push("/customsite")}
              style={{
                paddingHorizontal: 16,
                paddingVertical: 12,
                borderRadius: 12,
                backgroundColor: "#2F6BFF",
                borderWidth: 1,
                borderColor: "#000",
              }}
            >
              <Text style={{ color: "#fff", fontWeight: "900" }}>맞춤현장 설정하러 가기</Text>
            </Pressable>
          </View>
        ) : loading && items.length === 0 ? (
          <ActivityIndicator size="large" style={{ marginTop: 40 }} />
        ) : (
          <FlatList
            ref={listRef}
            data={items}
            keyExtractor={(item) => String(item.id)}
            onContentSizeChange={(_, h) => setContentHeight(h)}
            onLayout={(e) => setLayoutHeight(e.nativeEvent.layout.height)}
            onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], {
              useNativeDriver: false,
            })}
            scrollEventThrottle={16}
            showsVerticalScrollIndicator={false}
            style={{ flex: 1, backgroundColor: "#E5C196", paddingHorizontal: 10, paddingTop: 3 }}
            contentContainerStyle={{ paddingBottom: BOTTOM_BAR_HEIGHT + 2 }}
            renderItem={({ item }) => (
              <View
                style={{
                  backgroundColor: "#fff",
                  borderRadius: 15,
                  marginBottom: 4,
                  overflow: "hidden",
                  padding: 1,
                  borderWidth: 1,
                  borderColor: "black",
                }}
              >
                <PostCard post={item} />
              </View>
            )}
            onEndReached={loadMore}
            onEndReachedThreshold={0.5}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
            ListEmptyComponent={
              !loading ? (
                <Text style={{ textAlign: "center", marginTop: 60, color: "#777", fontWeight: "bold" }}>
                  맞춤현장에 해당하는 구인글이 없습니다.
                </Text>
              ) : null
            }
            ListFooterComponent={loading && items.length > 0 ? <ActivityIndicator style={{ margin: 20 }} /> : null}
          />
        )}
      </View>

      <ScrollNavigator
        scrollY={scrollY}
        getMetrics={getMetrics}
        rightOffset={0}
        onTop={() => listRef.current?.scrollToOffset({ offset: 0, animated: true })}
        onBottom={() =>
          listRef.current?.scrollToOffset({
            offset: Math.max(contentHeight - layoutHeight, 0),
            animated: true,
          })
        }
        bottomOffset={BOTTOM_BAR_HEIGHT + 2}
        topOffset={0}
        trackOpacity={0.6}
        thumbOpacity={1.0}
        barWidth={4}
      />
      <BottomBar
        onPressRegionSearch={() => router.push("/list")}
        onToggleMapSearch={() =>
          router.push({ pathname: "/list", params: { openMap: "1" } })
        }
      />
    </View>
  );
}

