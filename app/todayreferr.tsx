import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  Pressable,
  Text as RNText,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import ScrollNavigator from "../components/ScrollNavigator";
import { Referral, type ReferralStatusDayItem } from "../lib/api";

const Text = (props: React.ComponentProps<typeof RNText>) => (
  <RNText {...props} allowFontScaling={false} />
);

export default function TodayReferrScreen() {
  const insets = useSafeAreaInsets();
  const BOTTOM_BAR_HEIGHT = 61;

  const scrollRef = useRef<any>(null);
  const scrollY = useRef(new Animated.Value(0)).current;
  const [contentHeight, setContentHeight] = useState(1);
  const [layoutHeight, setLayoutHeight] = useState(1);
  const getMetrics = useCallback(() => ({ contentHeight, layoutHeight }), [contentHeight, layoutHeight]);

  const colors = useMemo(
    () => ({
      background: "#fff",
      card: "#fff",
      text: "#111",
      subText: "#666",
      border: "#000",
      divider: "rgba(0,0,0,0.12)",
      borderSoft: "rgba(0,0,0,0.12)",
      primary: "#4A6CF7",
    }),
    []
  );

  const [loading, setLoading] = useState(true);
  const [days, setDays] = useState<ReferralStatusDayItem[]>([]);

  const loadDays = useCallback(async () => {
    const res = await Referral.statusDays({ limit: 60 });
    if (res?.status === 0) {
      setDays(res.items ?? []);
    } else {
      setDays([]);
    }
    return res;
  }, []);

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        await loadDays();
      } catch {
        Alert.alert("오류", "추천 현황을 불러오지 못했습니다.");
      } finally {
        setLoading(false);
      }
    })();
  }, [loadDays]);

  const onPressDate = useCallback((date: string) => {
    const d = String(date || "").trim();
    if (!d) return;
    router.push({ pathname: "/todayreferrDetail", params: { date: d } });
  }, []);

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
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Ionicons name="people-outline" size={18} color={colors.primary} />
            <Text style={{ fontSize: 18, fontWeight: "900", color: colors.text }}>추천 현황</Text>
          </View>
          <Text style={{ marginTop: 6, fontSize: 12, color: colors.subText }}>
            날짜를 클릭하면 상세 페이지로 연결됩니다.
          </Text>
        </View>

        <View style={{ marginTop: 10 }}>
          {loading ? (
            <View
              style={{
                backgroundColor: colors.card,
                borderWidth: 1,
                borderColor: colors.border,
                borderRadius: 14,
                padding: 16,
                alignItems: "center",
              }}
            >
              <ActivityIndicator />
            </View>
          ) : days.length === 0 ? (
            <View
              style={{
                backgroundColor: colors.card,
                borderWidth: 1,
                borderColor: colors.border,
                borderRadius: 14,
                padding: 16,
              }}
            >
              <Text style={{ color: colors.subText }}>추천 데이터가 없습니다.</Text>
            </View>
          ) : (
            <View
              style={{
                backgroundColor: colors.card,
                borderWidth: 1,
                borderColor: colors.border,
                borderRadius: 14,
                overflow: "hidden",
              }}
            >
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  paddingVertical: 12,
                  paddingHorizontal: 14,
                  backgroundColor: "#f8f9fa",
                  borderBottomWidth: 1,
                  borderBottomColor: colors.divider,
                }}
              >
                <Text style={{ flex: 1, color: colors.primary, fontSize: 14, fontWeight: "800" }}>날짜</Text>
                <Text style={{ width: 90, textAlign: "right", color: colors.primary, fontSize: 14, fontWeight: "800" }}>
                  추천수
                </Text>
              </View>

              {days.map((d) => (
                <Pressable
                  key={d.date}
                  onPress={() => onPressDate(d.date)}
                  style={{
                    paddingVertical: 12,
                    paddingHorizontal: 14,
                    borderTopWidth: 1,
                    borderTopColor: colors.divider,
                    backgroundColor: "#fff",
                  }}
                >
                  <View style={{ flexDirection: "row", alignItems: "center" }}>
                    <Text style={{ flex: 1, color: colors.text, fontSize: 15, fontWeight: "800" }}>
                      {d.date}
                    </Text>
                    <Text style={{ width: 90, textAlign: "right", color: colors.text, fontSize: 15, fontWeight: "900" }}>
                      {Number(d.referral_count ?? 0).toLocaleString()}
                    </Text>
                  </View>
                </Pressable>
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

