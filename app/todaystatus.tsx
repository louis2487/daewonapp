import { Ionicons } from "@expo/vector-icons";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Animated, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import ScrollNavigator from "../components/ScrollNavigator";
import { Stats, type TodayStatusResponse } from "../lib/api";

function StatLine({ label, value }: { label: string; value: string }) {
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingVertical: 10,
        paddingHorizontal: 12,
        borderBottomWidth: 1,
        borderBottomColor: "rgba(0,0,0,0.08)",
      }}
    >
      <Text style={{ fontSize: 14, color: "#111", fontWeight: "800", flex: 1 }} numberOfLines={1}>
        {label}
      </Text>
      <Text style={{ marginLeft: 12, fontSize: 15, fontWeight: "900", color: "#111" }} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

export default function TodayStatusScreen() {
  const insets = useSafeAreaInsets();
  const BOTTOM_BAR_HEIGHT = 61;

  const scrollRef = useRef<any>(null);
  const scrollY = useRef(new Animated.Value(0)).current;
  const [contentHeight, setContentHeight] = useState(1);
  const [layoutHeight, setLayoutHeight] = useState(1);
  const getMetrics = useCallback(() => ({ contentHeight, layoutHeight }), [contentHeight, layoutHeight]);

  const colors = useMemo(
    () => ({
      background: "#E5C196",
      card: "#fff",
      text: "#111",
      subText: "#666",
      border: "#000",
      primary: "#4A6CF7",
    }),
    []
  );

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [todayStatus, setTodayStatus] = useState<TodayStatusResponse | null>(null);

  const load = useCallback(async () => {
    const res = await Stats.today();
    setTodayStatus(res);
    return res;
  }, []);

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        await load();
      } finally {
        setLoading(false);
      }
    })();
  }, [load]);

  // 주기 갱신(가벼운 집계 API)
  useEffect(() => {
    const t = setInterval(async () => {
      try {
        await load();
      } catch {
        // ignore
      }
    }, 60 * 1000);
    return () => clearInterval(t);
  }, [load]);

  const onRefresh = useCallback(async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      await load();
    } finally {
      setRefreshing(false);
    }
  }, [load, refreshing]);

  const dateText = todayStatus?.date ? `(${todayStatus.date})` : "";
  const totalUsers = String(todayStatus?.total_users ?? "-");
  const newUsers = String(todayStatus?.new_users ?? "-");
  const totalVisitors = String((todayStatus as any)?.total_visitors ?? "-");
  const todayVisitors = String((todayStatus as any)?.today_visitors ?? (todayStatus as any)?.realtime_visitors ?? "-");
  const totalJobPosts = String((todayStatus as any)?.total_job_posts ?? "-");
  const todayJobPosts = String((todayStatus as any)?.today_job_posts ?? (todayStatus as any)?.new_sites ?? "-");
  const totalAdPosts = String((todayStatus as any)?.total_ad_posts ?? "-");
  const todayAdPosts = String((todayStatus as any)?.today_ad_posts ?? "-");
  const totalChatPosts = String((todayStatus as any)?.total_chat_posts ?? "-");
  const todayChatPosts = String((todayStatus as any)?.today_chat_posts ?? "-");

  const lines = useMemo(
    () => [
      { label: "전체 회원", value: totalUsers },
      { label: "오늘 신규회원", value: newUsers },
      { label: "전체 방문자수", value: totalVisitors },
      { label: "오늘 방문자수", value: todayVisitors },
      { label: "전체 구인글", value: totalJobPosts },
      { label: "오늘 구인글", value: todayJobPosts },
      { label: "전체 광고글", value: totalAdPosts },
      { label: "오늘 광고글", value: todayAdPosts },
      { label: "전체 수다글", value: totalChatPosts },
      { label: "오늘 수다글", value: todayChatPosts },
    ],
    [
      totalUsers,
      newUsers,
      totalVisitors,
      todayVisitors,
      totalJobPosts,
      todayJobPosts,
      totalAdPosts,
      todayAdPosts,
      totalChatPosts,
      todayChatPosts,
    ]
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <Animated.ScrollView
        ref={scrollRef}
        style={{ flex: 1, backgroundColor: colors.background }}
        contentContainerStyle={{ padding: 16, paddingBottom: BOTTOM_BAR_HEIGHT + insets.bottom + 16 }}
        showsVerticalScrollIndicator={false}
        onContentSizeChange={(_, h) => setContentHeight(h)}
        onLayout={(e) => setLayoutHeight(e.nativeEvent.layout.height)}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: false })}
        scrollEventThrottle={16}
      >
        <View
          style={{
            backgroundColor: colors.card,
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: 14,
            padding: 16,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flex: 1 }}>
              <Ionicons name="stats-chart-outline" size={18} color={colors.primary} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 18, fontWeight: "900", color: colors.text }}>오늘의 현황</Text>
                <Text style={{ marginTop: 2, fontSize: 12, color: colors.subText }}>{dateText}</Text>
              </View>
            </View>

            <Pressable
              onPress={onRefresh}
              style={{
                paddingHorizontal: 10,
                paddingVertical: 8,
                borderRadius: 10,
                backgroundColor: "#f8f9fa",
                borderWidth: 1,
                borderColor: "#ddd",
                flexDirection: "row",
                alignItems: "center",
                gap: 6,
              }}
            >
              {refreshing ? <ActivityIndicator size="small" /> : <Ionicons name="refresh" size={16} color={colors.text} />}
              <Text style={{ fontSize: 13, fontWeight: "800", color: colors.text }}>새로고침</Text>
            </Pressable>
          </View>

          <View style={{ marginTop: 12, height: 1, backgroundColor: "rgba(0,0,0,0.12)" }} />

          {loading ? (
            <View style={{ paddingVertical: 24, alignItems: "center" }}>
              <ActivityIndicator />
            </View>
          ) : (
            <View
              style={{
                marginTop: 12,
                backgroundColor: "#f8f9fa",
                borderRadius: 12,
                borderWidth: 1,
                borderColor: "#ddd",
                overflow: "hidden",
              }}
            >
              {lines.map((it, idx) => (
                <View key={it.label} style={idx === lines.length - 1 ? { borderBottomWidth: 0 } : undefined}>
                  <StatLine label={it.label} value={it.value} />
                </View>
              ))}
            </View>
          )}
        </View>
      </Animated.ScrollView>

      <ScrollNavigator
        scrollY={scrollY}
        getMetrics={getMetrics}
        rightOffset={0}
        onTop={() => scrollRef.current?.scrollTo?.({ y: 0, animated: true })}
        onBottom={() =>
          scrollRef.current?.scrollTo?.({
            y: Math.max(contentHeight - layoutHeight, 0),
            animated: true,
          })
        }
        bottomOffset={BOTTOM_BAR_HEIGHT + insets.bottom}
        topOffset={0}
        trackOpacity={0.6}
        thumbOpacity={1.0}
        barWidth={4}
      />
    </View>
  );
}

