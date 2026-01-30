import { Ionicons } from "@expo/vector-icons";
import * as SecureStore from "expo-secure-store";
import React, { useEffect, useMemo, useState } from "react";
import { Modal, Pressable, ScrollView, Text, View } from "react-native";
import { useModalBackHandler } from "../../hooks/useModalBackHandler";
import { Popup } from "../../lib/api";

type Props = {
  visible: boolean;
  onClose: () => void;
  onDontShowToday: () => void;
  username?: string | null;
};

export default function PointEventModal({ visible, onClose, onDontShowToday }: Props) {
  const [dontShowToday, setDontShowToday] = useState(false);
  const [bonusTableWidth, setBonusTableWidth] = useState<number | null>(null);
  const bonusTableLayout = useMemo(
    () => ({
      markWidth: 18,
      colGap: -2, // 8~12px 권장 범위
      gradeWidth: 90,
      countWidth: 84,
      bonusWidth: 110,
    }),
    []
  );

  const bonusTableCols = useMemo(() => {
    const markWidth = bonusTableLayout.markWidth;
    const colGap = bonusTableLayout.colGap;

    // 측정 전에는 기존 고정폭을 사용
    if (!bonusTableWidth || bonusTableWidth <= 0) return bonusTableLayout;

    // 3열(등급/추천인/추가지급) + 2개 gap 의 총 사용 가능 폭 계산
    const usable = Math.floor(bonusTableWidth - markWidth - colGap * 2);
    if (usable <= 0) return bonusTableLayout;

    // '추가지급'이 잘리지 않도록 bonus를 우선 확보
    const minGrade = 74;
    const minCount = 86; // '추천인 명수' 헤더가 ... 되지 않도록 최소폭 상향
    const minBonus = 118;

    let grade = Math.max(minGrade, Math.floor(usable * 0.34));
    let count = Math.max(minCount, Math.floor(usable * 0.22));
    let bonus = usable - grade - count;

    if (bonus < minBonus) {
      let need = minBonus - bonus;
      const takeFromGrade = Math.min(need, Math.max(0, grade - minGrade));
      grade -= takeFromGrade;
      bonus += takeFromGrade;
      need = minBonus - bonus;

      if (need > 0) {
        const takeFromCount = Math.min(need, Math.max(0, count - minCount));
        count -= takeFromCount;
        bonus += takeFromCount;
      }
    }

    // 남는 폭이 있으면 등급에 조금 더 배분(등급 줄임표 최소화)
    const used = grade + count + bonus;
    const remain = usable - used;
    if (remain > 0) grade += remain;

    return {
      ...bonusTableLayout,
      gradeWidth: grade,
      countWidth: count,
      bonusWidth: bonus,
    };
  }, [bonusTableLayout, bonusTableWidth]);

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
    onClose();

    // 방문자 집계 기준: "오늘 다시 보이지 않기" 클릭 시점에 서버 popup_last_seen_at 갱신
    // - 서버는 /community/stats/today에서 popup_last_seen_at 기반으로 today/total_visitors를 집계함
    // - 로그인(토큰) 필요. 실패해도 UX에는 영향 없도록 무시.
    try {
      onDontShowToday();
    } catch {
      // ignore
    }

    (async () => {
      try {
        const isLogin = await SecureStore.getItemAsync("isLogin");
        if (isLogin !== "true") return;
        await Popup.markSeenToday();
      } catch {
        // ignore
      }
    })();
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
            padding: 4,
            borderWidth: 2,
            borderColor: colors.frameOuter,
            shadowColor: "#000",
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.3,
            shadowRadius: 8,
            elevation: 8,
          }}
        >
          <View
            style={{
              borderWidth: 2,
              borderColor: colors.action,
              borderRadius: 16,
              padding: 12,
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
              <Ionicons name="sparkles" size={18} color={"#E11D48"} />
              <Text
                style={{
                  fontSize: 18,
                  fontWeight: "900",
                  color: colors.text,
                  textAlign: "center",
                  letterSpacing: 0.2,
                }}
              >
                추천인 <Text style={{ color: colors.action }}>포인트</Text>{" "}
                <Text style={{ color: "#E11D48" }}>보너스</Text> 지급
              </Text>
              <Ionicons name="gift" size={18} color={"#E11D48"} />
            </View>

            {/* 구분선 */}
            <View
              style={{
                marginTop: 12,
                marginBottom: 12,
                height: 1,
                backgroundColor: "#111",
              }}
            />

            {/* 추천인 포인트 보너스 지급(Referrals 화면 카드 내용) */}
            <View
              style={{ gap: 8 }}
              onLayout={(e) => {
                const w = Math.floor(e.nativeEvent.layout.width);
                if (!Number.isFinite(w) || w <= 0) return;
                setBonusTableWidth((prev) => (prev === w ? prev : w));
              }}
            >
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  paddingBottom: 8,
                  borderBottomWidth: 1,
                  borderBottomColor: colors.borderSoft,
                }}
              >
                <Text
                  style={{
                    width: bonusTableCols.markWidth,
                    color: colors.subText,
                    fontSize: 13,
                    fontWeight: "700",
                  }}
                />
                <Text
                  style={{
                    width: bonusTableCols.gradeWidth,
                    color: colors.action,
                    fontSize: 13,
                    fontWeight: "900",
                    textAlign: "left",
                  }}
                  numberOfLines={1}
                  ellipsizeMode="tail"
                >
                  등급
                </Text>
                
                <Text
                  style={{
                    marginLeft: bonusTableCols.colGap,
                    width: bonusTableCols.countWidth,
                    textAlign: "right",
                    color: colors.action,
                    fontSize: 13,
                    fontWeight: "900",
                  }}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.85}
                  ellipsizeMode="tail"
                >
                  추천인 명수
                </Text>

                <Text
                  style={{
                    marginLeft: bonusTableCols.colGap-10,
                    width: bonusTableCols.bonusWidth,
                    textAlign: "right",
                    color: colors.action,
                    fontSize: 13,
                    fontWeight: "900",
                  }}
                  numberOfLines={1}
                  ellipsizeMode="tail"
                >
                  추가지급
                </Text>

              </View>

              {bonusRows.map((row) => (
                <View key={row.grade}>
                  <View style={{ flexDirection: "row", alignItems: "center" }}>
                    <View style={{ width: bonusTableCols.markWidth, alignItems: "center" }}>
                      <Text style={{ color: colors.text, fontSize: 13, fontWeight: "900" }}>※</Text>
                    </View>
                  <Text
                    numberOfLines={1}
                    ellipsizeMode="tail"
                    style={{
                      width: bonusTableCols.gradeWidth,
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
                      textAlign: "left",
                    }}
                  >
                    {row.grade}
                  </Text>
                  <Text
                    style={{
                      marginLeft: bonusTableCols.colGap,
                      width: bonusTableCols.countWidth,
                      textAlign: "right",
                      color: colors.text,
                      fontSize: 14,
                      fontWeight: "700",
                    }}
                    numberOfLines={1}
                    ellipsizeMode="tail"
                  >
                    {row.count}
                  </Text>
                  <Text
                    style={{
                      marginLeft: bonusTableCols.colGap,
                      width: bonusTableCols.bonusWidth,
                      textAlign: "right",
                      color: colors.text,
                      fontSize: 14,
                      fontWeight: "700",
                    }}
                    numberOfLines={1}
                    ellipsizeMode="tail"
                  >
                    {row.bonus}
                  </Text>
                  </View>

                  {row.grade === "일반회원" ? (
                    <View
                      style={{
                        marginTop: 10,
                        height: 1,
                        backgroundColor: "#111",
                      }}
                    />
                  ) : null}
                </View>
              ))}
            </View>

            <Text
              style={{
                marginTop: 10,
                fontSize: 12,
                color: colors.text,
                lineHeight: 18,
                fontWeight: "700",
                textAlign: "left",
              }}
            >
              ✓ 회원 등급은 '내정보' 에서 확인 가능합니다.
              {"\n"}✓ 포인트는 유료전환 시 캐시처럼 사용됩니다.
            </Text>

            {/* 하단: 체크박스 + 오늘 다시보지않기 (누르면 즉시 닫힘) */}
            <Pressable
              onPress={handleDontShowAndClose}
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                width: "100%",
                marginTop: 10,
              }}
            >
              <View
                style={{
                  width: 24,
                  height: 24,
                  borderWidth: 2,
                  borderColor: "#111",
                  borderRadius: 6,
                  marginRight: 6,
                  justifyContent: "center",
                  alignItems: "center",
                  backgroundColor: "transparent",
                  marginTop: 2.3,
                }}
              >
                <Ionicons name="checkmark" size={20} color={"#111"} />
              </View>
              <Text style={{ fontSize: 14, color: colors.text, fontWeight: "900" }}>
                오늘 다시 보이지 않기.
              </Text>
            </Pressable>
            </ScrollView>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
