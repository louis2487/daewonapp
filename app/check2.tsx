import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useCallback, useMemo, useState } from "react";
import { LayoutChangeEvent, Pressable, ScrollView, StyleSheet, Text, useColorScheme, View } from "react-native";

type Props = {
  onAgree: () => void;
  onCancel?: () => void;
  title?: string;
  termsText?: string;
};

export default function ServiceTermsScreen({
  onAgree,
  onCancel,
  title = "서비스 이용약관",
  termsText = DEFAULT_TERMS,
}: Props) {
  const [hasReachedEnd, setHasReachedEnd] = useState(false);
  const [checked, setChecked] = useState(false);
  const [contentH, setContentH] = useState(0);
  const [scrollH, setScrollH] = useState(0);

  const canContinue = hasReachedEnd && checked;
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";

  const theme = {
    text: isDark ? "#fff" : "#000",
  };

  const onContentSizeChange = useCallback((_: number, h: number) => setContentH(h), []);
  const onLayout = useCallback((e: LayoutChangeEvent) => setScrollH(e.nativeEvent.layout.height), []);
  const onScroll = useCallback(
    (e: any) => {
      const { y } = e.nativeEvent.contentOffset;
      const paddingToBottom = 24;
      const reached = y + scrollH + paddingToBottom >= contentH;
      if (reached && !hasReachedEnd) setHasReachedEnd(true);
    },
    [contentH, scrollH, hasReachedEnd]
  );

  const progressText = useMemo(
    () => (hasReachedEnd ? "스크롤 확인 완료" : "내용을 끝까지 스크롤해 주세요"),
    [hasReachedEnd]
  );

  return (
    <View style={styles.container}>
      {/* 헤더 */}
      <View style={styles.header}>
        <Text style={{ fontSize: 18, fontWeight: "700", color: isDark ? "#fff" : "#000" }}>{title}</Text>
        {onCancel ? (
          <Pressable onPress={onCancel} hitSlop={10} style={styles.headerAction}>
            <Ionicons name="close" size={22} />
          </Pressable>
        ) : null}
      </View>

      {/* 약관 본문 */}
      <View style={styles.card}>
        <ScrollView
          style={{ flex: 1 }}
          onLayout={onLayout}
          onContentSizeChange={onContentSizeChange}
          onScroll={onScroll}
          scrollEventThrottle={16}
        >
          <Text style={styles.termsText}>{termsText}</Text>
        </ScrollView>

        {/* 진행 상태 */}
        <View style={styles.progressBarWrap}>
          <View style={[styles.progressDot, hasReachedEnd && styles.progressDotOn]} />
          <Text style={styles.progressText}>{progressText}</Text>
        </View>
      </View>

      {/* 동의 체크 및 버튼 */}
      <View style={styles.actionBox}>
        <Pressable
          onPress={() => setChecked((v) => !v)}
          style={styles.checkRow}
          accessibilityRole="checkbox"
          accessibilityState={{ checked }}
        >
          <View style={[styles.checkbox, checked && styles.checkboxOn]}>
            {checked ? <Ionicons name="checkmark" size={16} /> : null}
          </View>
          <Text style={styles.checkLabel}>약관 내용을 모두 확인했고 동의합니다.</Text>
        </Pressable>

        <Pressable
          onPress={() => {
            if (canContinue) router.push("/check");
          }}
          disabled={!canContinue}
          style={[styles.primaryBtn, !canContinue && styles.primaryBtnDisabled]}
        >
          <Text style={styles.primaryBtnText}>계속</Text>
        </Pressable>

        <Text>• 내용을 끝까지 스크롤한 뒤 동의에 체크해야 계속할 수 있어요.</Text>
      </View>
    </View>
  );
}

const DEFAULT_TERMS = `
제 1 조 (목적)
이 약관은 '분양프로'(이하 “회사”)가 제공하는 모든 서비스(이하 “서비스”)의 이용 조건 및 절차, 이용자와 회사의 권리·의무와 책임사항 등을 규정함을 목적으로 합니다.

제 2 조 (정의)
1. “이용자”란 본 약관에 따라 회사가 제공하는 서비스를 이용하는 회원 및 비회원을 말합니다.
2. “회원”이란 회사와 이용계약을 체결하고 서비스를 지속적으로 이용할 수 있는 자를 말합니다.
3. “비회원”이란 회원으로 가입하지 않고 서비스를 이용하는 자를 말합니다.

제 3 조 (약관의 효력 및 변경)
1. 본 약관은 서비스 화면 또는 기타 방법으로 공지함으로써 효력을 발생합니다.
2. 회사는 필요 시 관계 법령을 위배하지 않는 범위에서 약관을 개정할 수 있으며, 변경 시 공지 후 시행합니다.
3. 이용자가 변경된 약관에 동의하지 않을 경우 서비스 이용을 중단하고 회원탈퇴를 요청할 수 있습니다.

제 4 조 (서비스의 제공 및 변경)
1. 회사는 다음 서비스를 제공합니다.
  (1) 분양 정보 등록 및 열람 서비스
  (2) 구인·구직 정보 제공 서비스
  (3) 커뮤니티 게시판 및 채팅 서비스
  (4) 기타 회사가 정하는 서비스
2. 회사는 서비스 개선을 위해 내용이나 기술적 사양을 변경할 수 있으며, 사전에 공지합니다.

제 5 조 (서비스의 중단)
회사는 다음 각 호에 해당하는 경우 서비스 제공을 일시 중단할 수 있습니다.
1. 시스템 점검·보수 등 불가피한 경우
2. 천재지변, 정전, 통신 두절 등 불가항력 사유 발생 시
3. 기타 회사가 필요하다고 판단한 경우

제 6 조 (회원의 의무)
1. 회원은 본 약관 및 관계 법령을 준수해야 하며, 다음 행위를 금합니다.
  (1) 타인의 정보를 도용하거나 허위 정보 입력
  (2) 서비스 운영을 방해하거나 고의로 시스템 장애 유발
  (3) 타인의 명예를 훼손하거나 불법 정보 게시
  (4) 저작권 등 제3자의 권리를 침해하는 행위
  (5) 기타 법령에 위반되는 행위
2. 회원이 위 조항을 위반할 경우 회사는 서비스 이용 제한 및 계약 해지를 할 수 있습니다.

제 7 조 (회사의 의무)
1. 회사는 관련 법령과 본 약관이 금지하지 않는 범위 내에서 서비스를 안정적으로 제공합니다.
2. 회사는 이용자의 개인정보를 보호하기 위해 개인정보처리방침을 수립하고 이를 준수합니다.

제 8 조 (게시물의 저작권)
서비스 내 게시물의 저작권은 게시자에게 있으며, 회사는 서비스 운영·홍보를 위한 범위 내에서 이를 이용할 수 있습니다.

제 9 조 (이용계약의 해지)
1. 이용자는 언제든지 회원탈퇴를 요청할 수 있으며, 회사는 관련 법령에 따라 신속히 처리합니다.
2. 회사는 이용자가 약관 또는 법령을 위반한 경우 사전 통보 후 이용계약을 해지할 수 있습니다.

제 10 조 (면책)
1. 회사는 천재지변, 불가항력 또는 이용자의 귀책사유로 인한 서비스 장애에 대해 책임을 지지 않습니다.
2. 회사는 이용자 상호 간의 거래나 분쟁에 관여하지 않으며, 이에 대한 책임을 지지 않습니다.

제 11 조 (분쟁해결)
본 약관과 관련된 분쟁은 관계 법령 및 상관례에 따라 해결하며, 소송이 제기될 경우 회사의 본사 소재지를 관할 법원으로 합니다.

(아래까지 스크롤하여 내용을 모두 확인한 뒤, 동의에 체크해 주세요.)
`;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F4F6F8" },
  header: {
    height: 52,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: "#D0D7DE",
    backgroundColor: "#FFFFFF",
  },
  headerAction: { position: "absolute", right: 14, padding: 6 },

  card: {
    flex: 1,
    margin: 12,
    borderRadius: 10,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    overflow: "hidden",
  },
  termsText: {
    fontSize: 14,
    lineHeight: 20,
    color: "#111827",
    paddingHorizontal: 14,
    paddingVertical: 16,
  },
  progressBarWrap: {
    height: 44,
    borderTopWidth: 1,
    borderColor: "#F0F2F4",
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#FAFBFC",
  },
  progressDot: {
    width: 10,
    height: 10,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: "#9CA3AF",
    backgroundColor: "#FFF",
  },
  progressDotOn: { borderColor: "#10B981", backgroundColor: "#D1FAE5" },
  progressText: { fontSize: 14, color: "#4B5563" },

  actionBox: { paddingHorizontal: 12, paddingBottom: 14, gap: 10 },
  checkRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 2 },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    backgroundColor: "#FFFFFF",
    borderWidth: 1.4,
    borderColor: "#9CA3AF",
    alignItems: "center",
    justifyContent: "center",
  },
  checkboxOn: { borderColor: "#10B981", backgroundColor: "#A7F3D0" },
  checkLabel: { fontSize: 15, color: "#111827", marginBottom: 5 },

  primaryBtn: {
    height: 48,
    backgroundColor: "#111827",
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryBtnDisabled: { backgroundColor: "#9CA3AF" },
  primaryBtnText: { color: "#FFFFFF", fontWeight: "700", fontSize: 16 },
});
