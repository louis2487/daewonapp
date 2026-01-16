import { useLocalSearchParams } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Alert, ScrollView, Text, View } from "react-native";
import { Points, type PointLedgerItem } from "../lib/api";

const formatAmount = (n: number) => {
  const v = Number(n || 0);
  const sign = v > 0 ? "+" : "";
  return `${sign}${v.toLocaleString()}P`;
};

const displayReason = (reason: string) => {
  const r = (reason || "").toLowerCase();
  if (r.includes("referral")) return "추천인 가입";
  if (r.includes("attendance")) return "출석체크";
  if (r.includes("recruit_post")) return "구인글 등록";
  return reason;
};

export default function PointsScreen() {
  const { username } = useLocalSearchParams<{ username?: string }>();

  const colors = useMemo(
    () => ({
      background: "#E5C196", // app 기본 배경(list.tsx 등과 동일)
      card: "#fff",
      text: "#111",
      subText: "#666",
      border: "#000",
      divider: "rgba(0,0,0,0.12)",
      primary: "#4A6CF7",
      plus: "#1B9E77",
      minus: "#D64545",
    }),
    []
  );

  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<PointLedgerItem[]>([]);

  useEffect(() => {
    if (!username) {
      setLoading(false);
      Alert.alert("오류", "사용자 정보가 없습니다.");
      return;
    }

    (async () => {
      try {
        setLoading(true);
        const res = await Points.list(String(username));
        if (res.status === 0) {
          setItems(res.items || []);
        } else {
          setItems([]);
        }
      } catch (e) {
        console.warn(e);
        Alert.alert("오류", "포인트 내역을 불러오지 못했습니다.");
      } finally {
        setLoading(false);
      }
    })();
  }, [username]);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={{ padding: 16 }}>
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
          <Text style={{ fontSize: 18, fontWeight: "700", color: colors.text }}>포인트 적립/사용 내역</Text>
          <View
            style={{
              paddingHorizontal: 10,
              paddingVertical: 6,
              borderRadius: 999,
              backgroundColor: "#EEF4FF",
              borderWidth: 1,
              borderColor: colors.border,
            }}
          >
            <Text style={{ color: colors.primary, fontWeight: "800", fontSize: 14 }}>
              최근 {items.length}건
            </Text>
          </View>
        </View>
      </View>

      <View style={{ marginTop: 10 }}>
        {loading ? (
          <ActivityIndicator style={{ marginTop: 20 }} />
        ) : items.length === 0 ? (
          <View
            style={{
              backgroundColor: colors.card,
              borderWidth: 1,
              borderColor: colors.border,
              borderRadius: 14,
              padding: 16,
            }}
          >
            <Text style={{ color: colors.subText }}>포인트 내역이 없습니다.</Text>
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
            {items.map((it, idx) => {
              const isPlus = Number(it.amount) >= 0;
              return (
                <View
                  key={String(it.id)}
                  style={{
                    paddingVertical: 12,
                    paddingHorizontal: 14,
                    borderTopWidth: idx === 0 ? 0 : 1,
                    borderTopColor: colors.divider,
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 12,
                  }}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: colors.text, fontSize: 15, fontWeight: "600" }}>
                      {displayReason(it.reason)}
                    </Text>
                    <Text style={{ color: colors.subText, fontSize: 12, marginTop: 2 }}>
                      {it.created_at ? it.created_at.slice(0, 19).replace("T", " ") : ""}
                    </Text>
                  </View>
                  <Text
                    style={{
                      fontSize: 15,
                      fontWeight: "800",
                      color: isPlus ? colors.plus : colors.minus,
                    }}
                  >
                    {formatAmount(it.amount)}
                  </Text>
                </View>
              );
            })}
          </View>
        )}
      </View>
    </ScrollView>
  );
}

