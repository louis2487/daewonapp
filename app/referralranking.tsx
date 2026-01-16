import React, { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Alert, ScrollView, Text, View } from "react-native";
import { Referral, type ReferralRankingItem } from "../lib/api";

export default function ReferralRankingScreen() {
  const colors = useMemo(
    () => ({
      background: "#E5C196",
      card: "#fff",
      text: "#111",
      subText: "#666",
      border: "#000",
      divider: "rgba(0,0,0,0.12)",
      primary: "#4A6CF7",
    }),
    [],
  );

  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<ReferralRankingItem[]>([]);

  const formatMaskedNickname = (value: string) => {
    const s = String(value ?? "");
    const firstStar = s.indexOf("*");
    if (firstStar < 0) return s;

    const prefix = s.slice(0, firstStar);
    const starCount = (s.match(/\*/g) ?? []).length;
    if (starCount <= 0) return prefix;

    // '*' 대신 다른 특수문자 사용 + 기호 간 간격(공백) 부여
    const mask = Array.from({ length: starCount }, () => "•").join(" ");
    return `${prefix} ${mask}`;
  };

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const res = await Referral.ranking();
        if (res.status === 0) setItems(res.items ?? []);
        else setItems([]);
      } catch (e) {
        console.warn(e);
        Alert.alert("오류", "추천인 랭킹을 불러오지 못했습니다.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: 16 }}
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
        <Text style={{ fontSize: 18, fontWeight: "700", color: colors.text }}>
          추천인 랭킹
        </Text>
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
            <Text style={{ color: colors.subText }}>랭킹 데이터가 없습니다.</Text>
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
            {/* 헤더: 닉네임 / 추천인 */}
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                paddingVertical: 12,
                paddingHorizontal: 14,
                borderBottomWidth: 1,
                borderBottomColor: colors.divider,
                backgroundColor: "#F8F9FA",
              }}
            >
              <Text style={{ width: 18, color: colors.subText, fontSize: 13, fontWeight: "900" }}>
                {" "}
              </Text>
              <Text style={{ width: 54, color: colors.primary, fontSize: 13, fontWeight: "900" }}>
                등수
              </Text>
              <Text style={{ flex: 1, color: colors.primary, fontSize: 13, fontWeight: "900" }}>
                닉네임
              </Text>
              <Text
                style={{
                  width: 90,
                  textAlign: "right",
                  color: colors.primary,
                  fontSize: 13,
                  fontWeight: "900",
                }}
              >
                추천인
              </Text>
            </View>

            {items.map((it, idx) => (
              <View
                key={`${it.rank}-${it.nickname}-${it.referral_count}`}
                style={{
                  paddingVertical: 12,
                  paddingHorizontal: 14,
                  borderTopWidth: idx === 0 ? 0 : 1,
                  borderTopColor: colors.divider,
                }}
              >
                <View style={{ flexDirection: "row", alignItems: "center" }}>
                  <Text style={{ width: 18, color: colors.text, fontSize: 13, fontWeight: "900" }}>
                    ※
                  </Text>
                  <Text style={{ width: 54, color: colors.text, fontSize: 15, fontWeight: "700" }}>
                    {it.rank}등
                  </Text>
                  <Text style={{ flex: 1, color: colors.text, fontSize: 15, fontWeight: "600" }}>
                    {formatMaskedNickname(it.nickname)}
                  </Text>
                  <Text style={{ width: 90, textAlign: "right", color: colors.text, fontSize: 15, fontWeight: "700" }}>
                    {Number(it.referral_count ?? 0)}명
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}
      </View>
    </ScrollView>
  );
}

