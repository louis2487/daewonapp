import type { RootState } from "@/store";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import { Alert, Modal, Pressable, ScrollView, Text, View } from "react-native";
import { useSelector } from "react-redux";
import { useModalBackHandler } from "../../hooks/useModalBackHandler";
import { Points } from "../../lib/api";

type Props = {
  visible: boolean;
  onClose: () => void;
  onDontShowToday: () => void;
  username?: string | null;
};

export default function PointEventModal({ visible, onClose, onDontShowToday, username }: Props) {
  const [dontShowToday, setDontShowToday] = useState(false);
  const storeUsername = useSelector((s: RootState) => (s as RootState).auth.username);
  const effectiveUsername = username ?? storeUsername;

  const [attendanceLoading, setAttendanceLoading] = useState(false);
  const [attendanceClaimed, setAttendanceClaimed] = useState(false);
  const [attendanceSupported, setAttendanceSupported] = useState(true);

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

  useEffect(() => {
    if (!visible) return;

    // 팝업이 열릴 때 출석체크 상태 동기화
    (async () => {
      if (!effectiveUsername) {
        setAttendanceClaimed(false);
        setAttendanceSupported(true);
        return;
      }
      try {
        setAttendanceLoading(true);
        const res = await Points.attendanceStatus(String(effectiveUsername));
        if (res?.status === 0) {
          setAttendanceClaimed(Boolean(res.claimed));
          setAttendanceSupported(true);
        }
      } catch (e) {
        const status = (e as any)?.response?.status;
        if (status === 404) {
          // 서버에 출석체크 API가 아직 반영되지 않은 경우
          setAttendanceSupported(false);
        }
        // 네트워크 실패 시 버튼은 기본 활성 상태로 두되, 클릭 시 서버가 막아줌
        setAttendanceClaimed(false);
      } finally {
        setAttendanceLoading(false);
      }
    })();
  }, [visible, effectiveUsername]);

  const onPressAttendance = async () => {
    if (!effectiveUsername) {
      Alert.alert("알림", "로그인이 필요합니다.");
      router.push("/login");
      return;
    }
    try {
      setAttendanceLoading(true);
      const res = await Points.attendanceClaim(String(effectiveUsername));
      if (res?.status === 0) {
        setAttendanceClaimed(true);
        Alert.alert("출석체크 완료", "포인트 200점이 지급되었습니다.");
        return;
      }
      if (res?.status === 2) {
        setAttendanceClaimed(true);
        Alert.alert("알림", "오늘은 이미 출석체크를 완료했습니다.");
        return;
      }
      Alert.alert("오류", "출석체크 처리에 실패했습니다.");
    } catch (e) {
      const status = (e as any)?.response?.status;
      if (status === 404) {
        setAttendanceSupported(false);
        Alert.alert("안내", "출석체크 기능이 서버에 아직 반영되지 않았습니다. (서버 업데이트 필요)");
        return;
      }
      if (status === 401) {
        Alert.alert("알림", "로그인이 필요합니다.");
        router.push("/login");
        return;
      }
      Alert.alert("오류", "출석체크 처리에 실패했습니다.");
    } finally {
      setAttendanceLoading(false);
    }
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

            {/* 출석체크(간단) */}
            <View
              style={{
                marginTop: 14,
                paddingTop: 14,
                borderTopWidth: 1,
                borderTopColor: colors.borderSoft,
              }}
            >
              {!attendanceSupported && (
                <Text style={{ marginBottom: 10, fontSize: 12, color: colors.subText }}>
                  출석체크 기능이 서버 업데이트 후 사용 가능합니다.
                </Text>
              )}
              <Pressable
                onPress={onPressAttendance}
                disabled={!attendanceSupported || !effectiveUsername || attendanceClaimed || attendanceLoading}
                style={({ pressed }) => ({
                  height: 42,
                  borderRadius: 12,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: !effectiveUsername || attendanceClaimed ? colors.disabled : colors.action,
                  opacity: pressed ? 0.88 : 1,
                })}
              >
                <Text style={{ color: "white", fontWeight: "900", fontSize: 15 }}>
                  {!effectiveUsername
                    ? "로그인 후 출석체크"
                    : attendanceClaimed
                      ? "오늘 출석체크 완료(200P)"
                      : attendanceLoading
                        ? "처리중..."
                        : attendanceSupported
                          ? "출석체크 200P 받기"
                          : "출석체크 준비중"}
                </Text>
              </Pressable>
            </View>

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
