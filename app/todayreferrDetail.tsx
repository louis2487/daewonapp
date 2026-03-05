import { Ionicons } from "@expo/vector-icons";
import * as FileSystem from "expo-file-system";
import { useLocalSearchParams } from "expo-router";
import * as Sharing from "expo-sharing";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Alert, Animated, Platform, Pressable, Text as RNText, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import ScrollNavigator from "../components/ScrollNavigator";
import { Referral, type ReferralStatusDetailItem } from "../lib/api";

const Text = (props: React.ComponentProps<typeof RNText>) => (
  <RNText {...props} allowFontScaling={false} />
);

async function saveToAndroidDownloads(localUri: string, filename: string) {
  const perm = await FileSystem.StorageAccessFramework.requestDirectoryPermissionsAsync();
  if (!perm.granted) throw new Error("폴더 접근 권한이 필요합니다.");

  const base64 = await FileSystem.readAsStringAsync(localUri, {
    encoding: FileSystem.EncodingType.Base64,
  });

  const mime = "application/vnd.ms-excel";
  const newUri = await FileSystem.StorageAccessFramework.createFileAsync(perm.directoryUri, filename, mime);
  await FileSystem.writeAsStringAsync(newUri, base64, {
    encoding: FileSystem.EncodingType.Base64,
  });

  return newUri;
}

function formatKoreanPhone(value: string | null | undefined) {
  const raw = String(value ?? "").trim();
  if (!raw) return "";

  let digits = raw.replace(/[^0-9]/g, "");
  if (!digits) return raw;

  // 일부 데이터가 정수 변환 등으로 leading zero(0)가 누락된 경우 보정
  // 예) 1012345678 -> 01012345678
  if (digits.length === 10 && digits.startsWith("10")) {
    digits = `0${digits}`;
  }

  // 서울(02) 예외 처리
  if (digits.startsWith("02")) {
    if (digits.length === 9) return `${digits.slice(0, 2)}-${digits.slice(2, 5)}-${digits.slice(5)}`;
    if (digits.length === 10) return `${digits.slice(0, 2)}-${digits.slice(2, 6)}-${digits.slice(6)}`;
    return raw;
  }

  // 휴대폰/지역번호 일반 케이스
  if (digits.length === 11) return `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7)}`; // 010-1234-4567
  if (digits.length === 10) return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`; // 011/지역번호 등

  return raw;
}

function escapeHtml(value: string) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function buildReferralDetailXlsHtml(opts: { dateText: string; items: ReferralStatusDetailItem[] }) {
  const { dateText, items } = opts;
  const safeDate = escapeHtml(dateText);

  const header = `
    <tr>
      <th>날짜</th>
      <th>A(가입자)</th>
      <th>B(추천인)</th>
      <th>B_전화번호</th>
    </tr>
  `;

  const rows = (items ?? [])
    .map((it) => {
      const a = escapeHtml(it.A_username ?? "");
      const b = escapeHtml(it.B_username ?? "");
      const phone = escapeHtml(formatKoreanPhone(it.B_phone_number ?? it.A_phone_number));
      const d = escapeHtml(it.date ?? dateText ?? "");
      return `
        <tr>
          <td>${d}</td>
          <td>${a}</td>
          <td>${b}</td>
          <td style="mso-number-format:'\\@'">${phone}</td>
        </tr>
      `;
    })
    .join("");

  // BOM(\ufeff)을 붙여야 윈도우 엑셀에서 한글이 깨질 확률이 줄어듭니다.
  return `\ufeff
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:x="urn:schemas-microsoft-com:office:excel"
      xmlns="http://www.w3.org/TR/REC-html40">
  <head>
    <meta charset="UTF-8" />
    <meta http-equiv="Content-Type" content="text/html; charset=UTF-8" />
    <!--[if gte mso 9]><xml>
      <x:ExcelWorkbook>
        <x:ExcelWorksheets>
          <x:ExcelWorksheet>
            <x:Name>${safeDate ? `추천 상세(${safeDate})` : "추천 상세"}</x:Name>
            <x:WorksheetOptions><x:DisplayGridlines/></x:WorksheetOptions>
          </x:ExcelWorksheet>
        </x:ExcelWorksheets>
      </x:ExcelWorkbook>
    </xml><![endif]-->
  </head>
  <body>
    <table border="1">
      ${header}
      ${rows}
    </table>
  </body>
</html>
`;
}

export default function TodayReferrDetailScreen() {
  const { date } = useLocalSearchParams<{ date?: string }>();
  const insets = useSafeAreaInsets();
  const BOTTOM_BAR_HEIGHT = 61;
  const CELL_MAX_LINES = 1;
  const CELL_LINE_HEIGHT = 16;
  const CELL_MIN_HEIGHT = CELL_MAX_LINES * CELL_LINE_HEIGHT;
  const PHONE_COL_WIDTH = 132;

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
      primary: "#4A6CF7",
    }),
    []
  );

  const dateText = String(date ?? "").trim();
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<ReferralStatusDetailItem[]>([]);

  const handleExportExcel = useCallback(async () => {
    try {
      if (!dateText) {
        Alert.alert("오류", "날짜 정보가 없습니다.");
        return;
      }
      if (loading) {
        Alert.alert("알림", "데이터를 불러오는 중입니다. 잠시 후 다시 시도해주세요.");
        return;
      }
      if (!items || items.length === 0) {
        Alert.alert("알림", "다운로드할 추천 내역이 없습니다.");
        return;
      }

      const safeForName = dateText.replace(/[^0-9-]/g, "") || "date";
      const filename = `referrals_${safeForName}_${Date.now()}.xls`;

      const localUri = FileSystem.documentDirectory + filename;
      const html = buildReferralDetailXlsHtml({ dateText, items });
      await FileSystem.writeAsStringAsync(localUri, html, { encoding: FileSystem.EncodingType.UTF8 });

      if (Platform.OS === "android") {
        await saveToAndroidDownloads(localUri, filename);
        Alert.alert("저장 완료", "선택한 폴더에 엑셀 파일이 저장되었습니다.");
        return;
      }

      if (Platform.OS === "ios") {
        await Sharing.shareAsync(localUri, {
          mimeType: "application/vnd.ms-excel",
          dialogTitle: "엑셀 파일 열기/공유",
        });
        return;
      }

      Alert.alert("알림", "이 기기에서는 엑셀 다운로드를 지원하지 않습니다.");
    } catch (e: any) {
      Alert.alert("실패", e?.message ?? "파일 저장에 실패했습니다.");
    }
  }, [dateText, items, loading]);

  useEffect(() => {
    (async () => {
      if (!dateText) {
        setLoading(false);
        setItems([]);
        Alert.alert("오류", "날짜 정보가 없습니다.");
        return;
      }

      try {
        setLoading(true);
        const res = await Referral.statusByDate(dateText);
        if (res?.status === 0) setItems(res.items ?? []);
        else setItems([]);
      } catch {
        Alert.alert("오류", "추천 상세 정보를 불러오지 못했습니다.");
        setItems([]);
      } finally {
        setLoading(false);
      }
    })();
  }, [dateText]);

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
            <View style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Ionicons name="calendar-outline" size={18} color={colors.primary} />
              <Text style={{ fontSize: 18, fontWeight: "900", color: colors.text }}>
                추천 상세 {dateText ? `(${dateText})` : ""}
              </Text>
            </View>

            <Pressable
              onPress={handleExportExcel}
              disabled={loading || items.length === 0}
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 6,
                paddingVertical: 6,
                paddingHorizontal: 10,
                borderRadius: 10,
                borderWidth: 1,
                borderColor: colors.border,
                backgroundColor: "#fff",
                opacity: loading || items.length === 0 ? 0.35 : 1,
              }}
            >
              <Ionicons name="download-outline" size={16} color={colors.primary} />
              <Text style={{ fontSize: 12, fontWeight: "900", color: colors.text }}>엑셀 다운로드</Text>
            </Pressable>
          </View>
          <Text
            style={{
              fontSize: 12,
              color: colors.subText,
              marginTop: 4,
              fontWeight: "400",
            }}
          >
            A 회원 신규 가입 시 B 회원 추천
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
              <Text style={{ color: colors.subText }}>해당 날짜의 추천 내역이 없습니다.</Text>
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
                  paddingVertical: 10,
                  paddingLeft: 14,
                  paddingRight: 6,
                  backgroundColor: "#f8f9fa",
                  borderBottomWidth: 1,
                  borderBottomColor: colors.divider,
                }}
              >
                <Text
                  style={{
                    flex: 1.25,
                    paddingRight: 8,
                    color: colors.primary,
                    fontSize: 12,
                    fontWeight: "900",
                    lineHeight: CELL_LINE_HEIGHT,
                    minHeight: CELL_MIN_HEIGHT,
                  }}
                  numberOfLines={CELL_MAX_LINES}
                >
                  A(가입자)
                </Text>
                <Text
                  style={{
                    flex: 1.25,
                    paddingRight: 8,
                    color: colors.primary,
                    fontSize: 12,
                    fontWeight: "900",
                    lineHeight: CELL_LINE_HEIGHT,
                    minHeight: CELL_MIN_HEIGHT,
                  }}
                  numberOfLines={CELL_MAX_LINES}
                >
                  B(추천인)
                </Text>
                <Text
                  style={{
                    width: PHONE_COL_WIDTH,
                    flexShrink: 0,
                    paddingLeft: 39,
                    color: colors.primary,
                    fontSize: 12,
                    fontWeight: "900",
                    textAlign: "left",
                    lineHeight: CELL_LINE_HEIGHT,
                    minHeight: CELL_MIN_HEIGHT,
                  }}
                  numberOfLines={CELL_MAX_LINES}
                >
                  B_전화번호
                </Text>
                
              </View>

              {items.map((it, idx) => (
                <View
                  key={`${it.A_username ?? "A"}-${it.B_username ?? "B"}-${it.B_phone_number ?? it.A_phone_number ?? ""}-${idx}`}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    paddingVertical: 12,
                    paddingLeft: 14,
                    paddingRight: 6,
                    borderBottomWidth: idx === items.length - 1 ? 0 : 1,
                    borderBottomColor: colors.divider,
                  }}
                >
                  <Text
                    style={{
                      flex: 1.25,
                      paddingRight: 8,
                      color: colors.text,
                      fontSize: 13,
                      fontWeight: "800",
                      lineHeight: CELL_LINE_HEIGHT,
                      minHeight: CELL_MIN_HEIGHT,
                    }}
                    numberOfLines={CELL_MAX_LINES}
                  >
                    {it.A_username ?? ""}
                  </Text>
                  <Text
                    style={{
                      flex: 1.25,
                      paddingRight: 8,
                      color: colors.text,
                      fontSize: 13,
                      fontWeight: "800",
                      lineHeight: CELL_LINE_HEIGHT,
                      minHeight: CELL_MIN_HEIGHT,
                    }}
                    numberOfLines={CELL_MAX_LINES}
                  >
                    {it.B_username ?? ""}
                  </Text>
                  <Text
                    style={{
                      width: PHONE_COL_WIDTH,
                      flexShrink: 0,
                      color: colors.text,
                      fontSize: 13,
                      fontWeight: "800",
                      textAlign: "right",
                      lineHeight: CELL_LINE_HEIGHT,
                      minHeight: CELL_MIN_HEIGHT,
                    }}
                    numberOfLines={CELL_MAX_LINES}
                  >
                    {formatKoreanPhone(it.B_phone_number ?? it.A_phone_number)}
                  </Text>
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

