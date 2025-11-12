import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useCallback, useMemo, useState } from "react";
import { LayoutChangeEvent, Pressable, ScrollView, StyleSheet, Text, useColorScheme, View } from "react-native";
type Props = {
  onAgree: () => void;            // 동의 완료 시 호출 (다음 단계로 이동)
  onCancel?: () => void;          // 취소/뒤로가기 등
  title?: string;                 // 상단 타이틀 커스터마이징
  termsText?: string;             // 서약서(약관) 전문 텍스트
};

export default function TermsAgreementScreen({
  onAgree,
  onCancel,
  title = "개인정보처리방침",
  termsText = DEFAULT_TERMS,
}: Props) {
  const [hasReachedEnd, setHasReachedEnd] = useState(false); // 스크롤 끝 도달
  const [checked, setChecked] = useState(false);             // 동의 체크박스
  const [contentH, setContentH] = useState(0);               // 스크롤 내용 높이
  const [scrollH, setScrollH] = useState(0);                 // 스크롤 뷰 높이

  const canContinue = hasReachedEnd && checked;
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";

  const theme = {
    text: isDark ? "#fff" : "#000",    
  };


  const onContentSizeChange = useCallback((_: number, contentHeight: number) => {
    setContentH(contentHeight);
  }, []);

  const onLayout = useCallback((e: LayoutChangeEvent) => {
    setScrollH(e.nativeEvent.layout.height);
  }, []);

  const onScroll = useCallback((e: any) => {
    const { y } = e.nativeEvent.contentOffset;
    const paddingToBottom = 24; // 여유 버퍼
    const reached = y + scrollH + paddingToBottom >= contentH;
    if (reached && !hasReachedEnd) setHasReachedEnd(true);
  }, [contentH, scrollH, hasReachedEnd]);

  const progressText = useMemo(() => {
    if (hasReachedEnd) return "스크롤 확인 완료";
    return "내용을 끝까지 스크롤해 주세요";
  }, [hasReachedEnd]);

  return (
    <View style={styles.container}>
      {/* 헤더 */}
      <View style={styles.header}>
        <Text style={{fontSize: 18, fontWeight: "700", color:isDark?"#fff":"#000"}}>{title}</Text>
        {onCancel ? (
          <Pressable onPress={onCancel} hitSlop={10} style={styles.headerAction}>
            <Ionicons name="close" size={22} />
          </Pressable>
        ) : null}
      </View>

      {/* 서약서 본문 */}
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

      {/* 동의 체크 + 버튼 */}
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
          <Text style={styles.checkLabel}>서약서 내용을 모두 확인했고 동의합니다.</Text>
        </Pressable>

        <Pressable
          onPress={() => {
            if (canContinue) {
              router.replace("/signup");
            }
          }}
          disabled={!canContinue}
          style={[styles.primaryBtn, !canContinue && styles.primaryBtnDisabled]}
        >
          <Text style={styles.primaryBtnText}>계속</Text>
        </Pressable>

        <Text >
          • 내용을 끝까지 스크롤한 뒤 동의에 체크해야 계속할 수 있어요.
        </Text>
      </View>
    </View>
  );
}

const DEFAULT_TERMS = `
제 1 조 (개인정보 처리 목적)

분양프로는 회원가입, 서비스 제공 및 관리 등을 위하여 아래와 같이 개인정보를 처리합니다.

회원관리: 회원제 서비스 이용 및 이력 관리, 본인확인, 불만처리·민원처리 등 

서비스 제공: 가입 및 이용계약의 이행, 유료서비스 이용 시 요금정산 등

마케팅 및 광고: 신규서비스 개발 및 맞춤형 광고 등

기타: 관련 법령 또는 내부 정책에 따른 요구사항 이행

제 2 조 (처리하는 개인정보 항목)

회원가입, 서비스 이용과정에서 아래 개인정보 항목을 수집·처리합니다.

필수 항목: 아이디(닉네임), 비밀번호

선택 항목: 성함, 직책, 전화번호, 거주지역

제 3 조 (개인정보의 처리 및 보유기간)

회사는 개인정보 처리 목적이 달성된 후에는 지체 없이 해당 정보를 파기합니다. 다만, 다른 법령에 따라 보존해야 하는 경우라면 해당 기간 동안 안전하게 보관합니다.

회원가입정보: 탈퇴 시 또는 가입계약이 종료된 시점부터 3년 이내

결제·정산기록: 전자상거래 등에서의 소비자 보호에 관한 법률에 따라 5년

기타 관련 법령에 따른 보관기한 준수

제 4 조 (개인정보의 파기절차 및 방법)

파기절차: 보유기간의 경과, 처리목적 달성, 이용자의 요청 등에 따라 개인정보 파기 절차를 진행합니다.

파기방법:

전자적 파일 형태: 복원이 불가능한 방법으로 영구삭제

종이문서: 분쇄기 또는 소각 처리

제 5 조 (개인정보의 제3자 제공)

회사는 정보주체의 동의 또는 법률의 규정이 있는 경우를 제외하고는 개인정보를 제3자에게 제공하지 않습니다.

제3자 제공이 필요한 경우에는 제공받는 자, 제공 항목, 제공 목적, 제공기간 등을 회원에게 안내하고 동의를 받습니다.

제 6 조 (개인정보 처리의 위탁)

서비스 운영을 위해 외부에 위탁하는 경우, 위탁계약에서 개인정보 보호를 위한 조항을 포함하며 수탁자의 관리·감독을 실시합니다. 위탁업무 및 수탁자를 아래와 같이 안내합니다.

위탁업무: 서버관리, 결제처리, SMS발송 등

수탁자명: [수탁사명]

위탁기간: 계약기간 동안

제 7 조 (정보주체의 권리‧의무 및 행사방법)

정보주체(회원)는 언제든지 다음과 같은 권리를 행사할 수 있습니다.

개인정보 열람요구, 정정요구, 삭제요구, 처리정지 요구

동의 철회: 회원가입 탈퇴 또는 설정에서 동의를 철회할 수 있습니다.

권리행사 방법: 서비스 내 개인정보 설정 메뉴 또는 고객센터 이메일로 요청할 수 있습니다.

회사는 요청을 받은 날부터 지체 없이 처리하며, 정당한 사유가 있는 경우에는 그 사유를 회원에게 알립니다.

제 8 조 (개인정보의 안전성 확보조치)

회사는 개인정보보호법 제29조 및 관련 지침에 따라 다음과 같은 조치를 시행하고 있습니다.

내부관리계획 수립 및 시행

개인정보 취급자 최소화 및 정기교육

접근통제 및 접속기록 보관

암호화 및 보안프로그램 설치·운영

물리적 보관장소 출입통제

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
    width: 10, height: 10, borderRadius: 6,
    borderWidth: 2, borderColor: "#9CA3AF", backgroundColor: "#FFF",
  },
  progressDotOn: {
    borderColor: "#10B981", backgroundColor: "#D1FAE5",
  },
  progressText: { fontSize: 14, color: "#4B5563" },

  actionBox: {
    paddingHorizontal: 12, paddingBottom: 14, gap: 10,
  },
  checkRow: {
    flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 2,
  },
  checkbox: {
    width: 20, height: 20, borderRadius: 6,
    backgroundColor: "#FFFFFF",
    borderWidth: 1.4, borderColor: "#9CA3AF",
    alignItems: "center", justifyContent: "center",
  },
  checkboxOn: {
    borderColor: "#10B981", backgroundColor: "#A7F3D0",
  },
  checkLabel: { fontSize: 15, color: "#111827", marginBottom: 5 },

  primaryBtn: {
    height: 48,
    backgroundColor: "#111827",
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryBtnDisabled: {
    backgroundColor: "#9CA3AF",
  },
  primaryBtnText: {
    color: "#FFFFFF", fontWeight: "700", fontSize: 16,
  },
});
