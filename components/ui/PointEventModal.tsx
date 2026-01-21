import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useMemo, useState } from "react";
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

  // 모달을 다시 열 때 체크 상태 초기화(이전 상태 잔존 방지)
  useEffect(() => {
    if (visible) setDontShowToday(false);
  }, [visible]);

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

  const bonusRows = useMemo(
    () => [
      { grade: "레전드", count: "100명", bonus: "1,000,000p" },
      { grade: "마스터", count: "50명", bonus: "500,000p" },
      { grade: "프로", count: "20명", bonus: "200,000p" },
      { grade: "세미프로", count: "10명", bonus: "100,000p" },
      { grade: "아마추어", count: "5명", bonus: "50,000p" },
      { grade: "일반회원", count: "-", bonus: "-" },
    ],
    []
  );

  const handleClose = () => {
    onClose();
  };

  const handleDontShowAndClose = () => {
    // 즉시 닫히도록: 체크 → 오늘 숨김 저장 → close
    setDontShowToday(true);
    onDontShowToday();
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
              <Text
                style={{
                  fontSize: 18,
                  fontWeight: "900",
                  color: colors.text,
                  textAlign: "center",
                  letterSpacing: 0.2,
                }}
              >
                추천인 포인트 보너스 지급
              </Text>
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

            {/* 추천인 포인트 보너스 지급(Referrals 화면 카드 내용) */}
            <View style={{ gap: 8 }}>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  paddingBottom: 8,
                  borderBottomWidth: 1,
                  borderBottomColor: colors.borderSoft,
                }}
              >
                <Text style={{ width: 18, color: colors.subText, fontSize: 13, fontWeight: "700" }} />
                <Text style={{ width: 72, color: colors.action, fontSize: 13, fontWeight: "900" }}>등급</Text>
                <Text
                  style={{
                    width: 108,
                    marginLeft: -8,
                    textAlign: "right",
                    color: colors.action,
                    fontSize: 13,
                    fontWeight: "900",
                  }}
                >
                  추천인 명수
                </Text>
                <Text style={{ flex: 1.6, textAlign: "right", color: colors.action, fontSize: 13, fontWeight: "900" }}>
                  포인트 추가지급
                </Text>
              </View>

              {bonusRows.map((row) => (
                <View key={row.grade} style={{ flexDirection: "row", alignItems: "center" }}>
                  <Text style={{ width: 18, color: colors.text, fontSize: 13, fontWeight: "900" }}>※</Text>
                  <Text
                    style={{
                      width: 72,
                      color:
                        row.grade === "레전드"
                          ? "#A67C00" // gold
                          : row.grade === "마스터"
                            ? "#36454F" // charcoal
                            : row.grade === "프로"
                              ? "#E11D48" // red
                              : row.grade === "세미프로"
                                ? colors.action // blue
                                : row.grade === "아마추어"
                                  ? "#1B8A3A" // green
                                  : row.grade === "일반회원"
                                    ? colors.subText // gray
                                    : colors.text,
                      fontSize: 14,
                      fontWeight: "700",
                    }}
                  >
                    {row.grade}
                  </Text>
                  <Text
                    style={{
                      width: 108,
                      marginLeft: -8,
                      textAlign: "right",
                      color: colors.text,
                      fontSize: 14,
                      fontWeight: "700",
                    }}
                  >
                    {row.count}
                  </Text>
                  <Text style={{ flex: 1.6, textAlign: "right", color: colors.text, fontSize: 14, fontWeight: "700" }}>
                    {row.bonus}
                  </Text>
                </View>
              ))}
            </View>

            <Text style={{ marginTop: 10, fontSize: 13, color: colors.text, lineHeight: 18, fontWeight: "700" }}>
              등급은 내 정보에서 확인하세요.
              {"\n"}포인트는 유료전환 시 현금처럼 사용됩니다.
            </Text>

            {/* 하단: 체크박스 + 오늘 다시보지않기 (누르면 즉시 닫힘) */}
            <Pressable
              onPress={handleDontShowAndClose}
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                width: "100%",
                marginTop: 14,
              }}
            >
              <View
                style={{
                  width: 28,
                  height: 28,
                  borderWidth: 2,
                  borderColor: "#111",
                  borderRadius: 6,
                  marginRight: 6,
                  justifyContent: "center",
                  alignItems: "center",
                  backgroundColor: "transparent",
                }}
              >
                <Ionicons name="checkmark" size={20} color={"#111"} />
              </View>
              <Text style={{ fontSize: 14, color: colors.text, fontWeight: "900" }}>
                오늘 다시보지않기
              </Text>
            </Pressable>
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
