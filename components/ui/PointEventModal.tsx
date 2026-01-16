import { Ionicons } from "@expo/vector-icons";
import React, { useMemo, useState } from "react";
import { Modal, Pressable, ScrollView, Text, View } from "react-native";
import { useModalBackHandler } from "../../hooks/useModalBackHandler";

type Props = {
  visible: boolean;
  onClose: () => void;
  onDontShowToday: () => void;
  username?: string | null;
};

export default function PointEventModal({ visible, onClose, onDontShowToday }: Props) {
  const [dontShowToday, setDontShowToday] = useState(false);

  useModalBackHandler(visible, onClose);

  const iconBadgeStyle = useMemo(
    () => ({
      width: 28,
      height: 28,
      borderRadius: 14,
      borderWidth: 2,
      borderColor: "#111",
      backgroundColor: "#D9D9D9", // 실버 톤
      justifyContent: "center" as const,
      alignItems: "center" as const,
    }),
    []
  );

  const colors = useMemo(
    () => ({
      overlay: "rgba(0,0,0,0.55)",
      // 다크/라이트 모두 라이트 톤으로 고정
      cardBg: "#FFF8EF",
      frameOuter: "#4B5A2A", // 올리브(상단툴바 색)
      text: "#1E1A14",
      subText: "#6E5A44",
      primary: "#4B5A2A",
      action: "#4A6CF7", // 버튼(출석/닫기) 파란색
      accent: "#B8860B",
      borderSoft: "rgba(110,90,68,0.25)",
      disabled: "#9E9E9E",
    }),
    []
  );

  const tiers = useMemo(
    () => [
      {
        key: "legend",
        name: "레전드",
        nameColor: "#FFD600",
        icon: { type: "ion" as const, name: "trophy", color: "#FFD600", size: 20 }, // 왕관 대신 트로피(확실히 표시)
        condition: "추천인 가입 100명 이상",
        rewards: ["달성 시 100,000P", "매달 1일 10,000P"],
      },
      {
        key: "master",
        name: "마스터",
        nameColor: "#111",
        icon: { type: "text" as const, text: "♠", color: "#111" }, // 검은색 스페이드
        condition: "추천인 가입 60명 이상",
        rewards: ["달성 시 60,000P", "매달 1일 6,000P"],
      },
      {
        key: "pro",
        name: "프로",
        nameColor: "#E53935",
        icon: { type: "ion" as const, name: "heart", color: "#E53935", size: 22}, // 하트 아이콘을 더 크게
        condition: "추천인 가입 30명 이상",
        rewards: ["달성 30,000P", "매달 1일 3,000P"],
      },
      {
        key: "gosu",
        name: "세미프로",
        nameColor: "#50B6FF",
        icon: { type: "ion" as const, name: "diamond", color: "#50B6FF", size: 20 },
        condition: "추천인 가입 10명 이상",
        rewards: ["달성 시 10,000P", "매달 1일 1,000P"],
      },
      {
        key: "amateur",
        name: "아마추어",
        nameColor: "#00B200", // 클로바 초록색
        // 클로버 느낌 대체: leaf(잎사귀)
        icon: { type: "ion" as const, name: "leaf", color: "#00B200", size: 20, noOutline: true },
        condition: "기본",
        rewards: ["매달 1일 100P"],
      },
    ],
    []
  );

  const handleClose = () => {
    if (dontShowToday) {
      onDontShowToday();
    }
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleClose}
    >
      <Pressable
        style={{
          flex: 1,
          backgroundColor: colors.overlay,
          justifyContent: "center",
          alignItems: "center",
        }}
        onPress={handleClose}
      >
        <Pressable
          onPress={(e) => e.stopPropagation()}
          style={{
            width: "85%",
            maxWidth: 400,
            backgroundColor: colors.cardBg,
            borderRadius: 20,
            padding: 16,
            borderWidth: 2,
            borderColor: colors.frameOuter,
            shadowColor: "#000",
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.3,
            shadowRadius: 8,
            elevation: 8,
          }}
        >
          <ScrollView showsVerticalScrollIndicator={false}>
            {/* 제목 */}
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
              }}
            >
              <Text style={{ fontSize: 18, fontWeight: "900" }}>🎉</Text>
              <Text
                style={{
                  fontSize: 18,
                  fontWeight: "900",
                  color: colors.text,
                  textAlign: "center",
                  letterSpacing: 0.2,
                }}
              >
                추천인 가입 포인트 지급{" "}
                <Text style={{ color: "#E53935" }}>이벤트</Text>
              </Text>
              <Text style={{ fontSize: 18, fontWeight: "900" }}>🎉</Text>
            </View>

            {/* 구분선 */}
            <View
              style={{
                marginTop: 12,
                marginBottom: 12,
                height: 1,
                backgroundColor: colors.borderSoft,
              }}
            />

            {/* 등급(박스 없이 텍스트만) */}
            <View style={{ gap: 10 }}>
              {tiers.map((t) => (
                <View key={t.key}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                    <View style={iconBadgeStyle}>
                      {t.icon.type === "ion" ? (
                        <View
                          style={{
                            width: "100%",
                            height: "100%",
                            justifyContent: "center",
                            alignItems: "center",
                          }}
                        >
                          {!((t as any)?.icon?.noOutline ?? false) && (
                            <Ionicons
                              name={t.icon.name as any}
                              size={((t as any)?.icon?.size ?? 18) + 2}
                              color={"#111"}
                              style={{ position: "absolute" }}
                            />
                          )}
                          <Ionicons
                            name={t.icon.name as any}
                            size={(t as any)?.icon?.size ?? 18}
                            color={t.icon.color}
                          />
                        </View>
                      ) : (
                        <Text
                          style={{
                            fontSize: (t as any)?.icon?.fontSize ?? 18,
                            lineHeight: (t as any)?.icon?.fontSize ?? 18,
                            fontWeight: "900",
                            color: t.icon.color,
                            textAlign: "center",
                            textAlignVertical: "center",
                            includeFontPadding: false,
                            ...( (t as any)?.icon?.noOutline
                              ? null
                              : {
                                  textShadowColor: "#111",
                                  textShadowOffset: { width: 0, height: 0 },
                                  textShadowRadius: 1,
                                }),
                            transform: [{ translateY: (t as any)?.icon?.offsetY ?? 0 }],
                          }}
                        >
                          {t.icon.text}
                        </Text>
                      )}
                    </View>
                    <Text style={{ fontSize: 15, fontWeight: "900", color: (t as any).nameColor }}>
                      {t.name}
                    </Text>
                    <Text style={{ fontSize: 12, color: colors.subText }}>· {t.condition}</Text>
                  </View>
                  <Text style={{ marginTop: 4, fontSize: 13, color: colors.text, lineHeight: 18 }}>
                    {t.rewards.join("  /  ")}
                  </Text>
                </View>
              ))}
            </View>

            {/* 오늘 다시 보이지 않기 */}
            <Pressable
              onPress={() => setDontShowToday(!dontShowToday)}
              style={{
                flexDirection: "row",
                alignItems: "center",
                marginTop: 12,
                marginBottom: 0,
              }}
            >
              <View
                style={{
                  width: 28,
                  height: 28,
                  borderWidth: 2,
                  borderColor: dontShowToday ? colors.action : colors.borderSoft,
                  borderRadius: 6,
                  marginRight: 10,
                  justifyContent: "center",
                  alignItems: "center",
                  backgroundColor: dontShowToday ? "#E8F0FE" : "transparent",
                }}
              >
                {dontShowToday && (
                  <Ionicons name="checkmark" size={20} color={colors.action} />
                )}
              </View>
              <Text style={{ fontSize: 14, color: colors.text }}>오늘 다시 보이지 않기</Text>
            </Pressable>

            {/* 닫기 */}
            <Pressable
              onPress={handleClose}
              style={{
                marginTop: 12,
                backgroundColor: colors.action,
                borderRadius: 12,
                paddingVertical: 12,
                alignItems: "center",
              }}
            >
              <Text style={{ fontSize: 16, fontWeight: "900", color: "white" }}>닫기</Text>
            </Pressable>
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
