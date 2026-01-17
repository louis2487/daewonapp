// app/list.tsx
import { KAKAO_MAP_JS_KEY } from "@/constants/keys";
import type { RootState } from "@/store";
import { setRegions } from "@/store/regionSlice";
import { useFocusEffect } from "@react-navigation/native";
import Constants from "expo-constants";
import { router, useLocalSearchParams } from "expo-router";
import * as SecureStore from "expo-secure-store";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Alert, Animated, BackHandler, Easing, FlatList, Linking, Modal, Platform, Pressable, RefreshControl, Share, Text, ToastAndroid, TouchableOpacity, View, type TextStyle, type ViewStyle } from "react-native";
import { useDispatch, useSelector } from "react-redux";
import MapMaker from "../components/MapMaker";
import ScrollNavigator from "../components/ScrollNavigator";
import BottomBar from "../components/ui/BottomBar";
import ForceUpdateModal from "../components/ui/ForceUpdateModal";
import NewsPreviewSection from "../components/ui/newspreview";
import PointEventModal from "../components/ui/PointEventModal";
import PostCard from "../components/ui/postcard";
import PostCard2 from "../components/ui/postcard2";
import PostCard3 from "../components/ui/postcard3";
import { AppMeta, Auth, Points, Popup, Posts, type Post } from "../lib/api";
import { getSession } from "../utils/session";
import { compareVersions } from "../utils/compareVersions";

const PAGE_SIZE = 100;
const MAP_PAGE_SIZE = 500;
const MAP_CHUNK_SIZE = 100;
// 이벤트 팝업(PointEventModal) 자동 노출 여부
// 나중에 다시 사용하려면 true로 변경하세요.
const ENABLE_POINT_EVENT_POPUP = false;

const normalizeCity = (v?: string) =>
  v?.replace(/시|군|구/g, "");

const regionToCode = (r: { province: string; city: string }) => {
  const p = (r?.province || "").trim();
  const c = (r?.city || "").trim() || "전체";
  if (!p || p === "전체") return "전체";
  return c === "전체" ? p : `${p} ${c}`;
};

const toLocalYmd = (d: Date) => {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
};

const DEFAULT_SYMBOL_FONT_FAMILY = Platform.select({
  ios: "System",
  android: "sans-serif",
  default: undefined,
});

function OutlinedText({
  text,
  containerStyle,
  textStyle,
  outlineColor = "#000",
  outlineWidth = 1,
}: {
  text: string;
  containerStyle?: ViewStyle;
  textStyle: TextStyle;
  outlineColor?: string;
  outlineWidth?: number;
}) {
  const outlineStyle: TextStyle = {
    ...(textStyle as TextStyle),
    position: "absolute",
    left: 0,
    top: 0,
    color: outlineColor,
  };

  const dx = outlineWidth;
  const dy = outlineWidth;

  return (
    <View style={[{ position: "relative" }, containerStyle]}>
      <Text style={[outlineStyle, { transform: [{ translateX: -dx }, { translateY: 0 }] }]}>
        {text}
      </Text>
      <Text style={[outlineStyle, { transform: [{ translateX: dx }, { translateY: 0 }] }]}>
        {text}
      </Text>
      <Text style={[outlineStyle, { transform: [{ translateX: 0 }, { translateY: -dy }] }]}>
        {text}
      </Text>
      <Text style={[outlineStyle, { transform: [{ translateX: 0 }, { translateY: dy }] }]}>
        {text}
      </Text>
      <Text style={textStyle}>{text}</Text>
    </View>
  );
}

export default function Postlist() {
  const dispatch = useDispatch();
  const { openMap, openRegion } = useLocalSearchParams<{ openMap?: string; openRegion?: string }>();
  const didInitMapFromParamRef = useRef(false);
  const didCheckForceUpdateRef = useRef(false);
  const [forceUpdateVisible, setForceUpdateVisible] = useState(false);
  const [forceUpdateInfo, setForceUpdateInfo] = useState<{
    currentVersion?: string | null;
    latestVersion?: string | null;
    storeUrl?: string | null;
    message?: string | null;
  }>({});
  const [exitConfirmVisible, setExitConfirmVisible] = useState(false);
  const [contentHeight, setContentHeight] = useState(1);
  const [layoutHeight, setLayoutHeight] = useState(1);
  const [storedIsLogin, setStoredIsLogin] = useState(false);
  const [username, setUsername] = useState<string | undefined>(undefined);
  const [items, setItems] = useState<Post[]>([]);
  // 지도검색(오버레이)은 지역검색 필터와 무관하게 항상 "전국" 데이터로 렌더링
  const [mapItems, setMapItems] = useState<Post[]>([]);
  const mapLoadingRef = useRef(false);
  const [mapLoading, setMapLoading] = useState(false);
  const [cursor, setCursor] = useState<string | undefined>();
  const [pageCursors, setPageCursors] = useState<Map<number, string>>(new Map()); // 페이지별 cursor 저장
  const [refreshing, setRefreshing] = useState(false);
  const loadingRef = useRef(false);
  const { selectedProvince, selectedCity, selectedRegions } = useSelector(
    (s: RootState) => s.region
  );
  const isNationwide = useMemo(
    () => (selectedRegions || []).some((r) => r.province === "전체"),
    [selectedRegions]
  );
  const selectedRegionsKey = useMemo(() => {
    const list = selectedRegions || [];
    return list.map((r) => `${r.province}__${r.city}`).join("|");
  }, [selectedRegions]);
  const BOTTOM_BAR_HEIGHT = 61;
  const [mapSearchOpen, setMapSearchOpen] = useState(false);
  const [mapSelectedPostId, setMapSelectedPostId] = useState<string | null>(null);
  // 지도검색 진입 시 디폴트는 "근무지 기준"
  const [mapMarkerMode, setMapMarkerMode] = useState<"business" | "workplace">("workplace");
  const mapViewRef = useRef<{ lat: number; lng: number; level: number } | null>(null);
  const getRestoreViewState = useCallback(() => mapViewRef.current, []);
  const onMapStateChange = useCallback((s: { lat: number; lng: number; level: number }) => {
    mapViewRef.current = s;
  }, []);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const scrollY = useRef(new Animated.Value(0)).current;
  const listRef = useRef<FlatList>(null);
  const lastBackPressed = useRef<number>(0);
  const [pointEventModalVisible, setPointEventModalVisible] = useState(false);
  const [referralModalVisible, setReferralModalVisible] = useState(false);
  const [referralCode, setReferralCode] = useState<string | null>(null);
  const [referralLoading, setReferralLoading] = useState(false);
  const [attendanceCtaVisible, setAttendanceCtaVisible] = useState(false);
  const [attendanceLoading, setAttendanceLoading] = useState(false);
  const [attendanceSupported, setAttendanceSupported] = useState(true);
  const [attendanceAmount, setAttendanceAmount] = useState(200);
  const [attendanceEffectVisible, setAttendanceEffectVisible] = useState(false);
  const [attendancePopTextVisible, setAttendancePopTextVisible] = useState(false);
  const attendanceBtnScale = useRef(new Animated.Value(1)).current;
  const attendanceRingScale = useRef(new Animated.Value(0.2)).current;
  const attendanceRingOpacity = useRef(new Animated.Value(0)).current;
  const attendancePopY = useRef(new Animated.Value(0)).current;
  const attendancePopOpacity = useRef(new Animated.Value(0)).current;
  // 세로 티커: 한 줄을 "정중앙"에 안정적으로 배치하려면
  // Text에 lineHeight/height를 직접 강제하기보다, 고정 높이 래퍼(View) + justifyContent:center가 안정적입니다.
  // 상단에서 위로 올라가는 텍스트(세로 티커) 글씨 크기 조절은 여기만 변경하면 됩니다.
  const TICKER_FONT_SIZE = 14;
  const TICKER_HEIGHT = Math.ceil(TICKER_FONT_SIZE * 1.5);
  // 첫 화면 파란 띠(세로 티커) 속도 조절
  // - transition(이동 시간): 텍스트가 위로 올라가는 속도
  // - dwell(머무는 시간): 한 줄이 화면에 "서있는" 시간
  // JS 타이머(setInterval/setTimeout)는 간헐적으로 타이밍이 어긋나
  // 빈 프레임처럼 보일 수 있어, 네이티브 드라이버 루프(Animated.loop)로 운용합니다.
  const TICKER_TRANSITION_MS = 3500;
  const TICKER_DWELL_MS = 4500;
  const tickerY = useRef(new Animated.Value(0)).current;
  const tickerLoopRef = useRef<Animated.CompositeAnimation | null>(null);
  const tickerLines = useMemo(
    () => [
      "추천인가입 이벤트 포인트 1000점 지급.",
      "출석체크 포인트 매일 200점 지급.",
    ],
    []
  );
  // 티커는 "두 문장만" 교대로 노출(빈 줄 방지)
  const tickerA = tickerLines[0] ?? "";
  const tickerB = tickerLines[1] ?? tickerLines[0] ?? "";

  const buildTickerLoop = useCallback(() => {
    // 두 문장 교대:
    // - 0(A) -> -H(B) -> -2H(A복제) 로 "계속 위로" 올린 뒤
    // - 화면에 보이는 문장이 A일 때(복제 A), 0으로 순간 리셋하면 시각적으로 튀지 않습니다.
    if (tickerLines.length <= 1) return null;

    const steps: Animated.CompositeAnimation[] = [
      // 시작 상태 보정
      Animated.timing(tickerY, {
        toValue: 0,
        duration: 0,
        useNativeDriver: true,
      }),
      // A 머무른 뒤 B로 올라감
      Animated.timing(tickerY, {
        toValue: -TICKER_HEIGHT,
        duration: TICKER_TRANSITION_MS,
        delay: TICKER_DWELL_MS,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      // B 머무른 뒤 A(복제)로 한 번 더 위로 올라감
      Animated.timing(tickerY, {
        toValue: -TICKER_HEIGHT * 2,
        duration: TICKER_TRANSITION_MS,
        delay: TICKER_DWELL_MS,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      // A(복제)가 보이는 상태에서 0으로 순간 리셋(내용 동일이라 튀지 않음)
      Animated.timing(tickerY, {
        toValue: 0,
        duration: 0,
        delay: TICKER_DWELL_MS,
        useNativeDriver: true,
      }),
    ];

    return Animated.loop(Animated.sequence(steps));
  }, [tickerLines.length, tickerY, TICKER_HEIGHT, TICKER_TRANSITION_MS, TICKER_DWELL_MS]);
  useFocusEffect(
    useCallback(() => {
      // 첫 화면 진입 시 최신 버전 체크 → 필요 시 강제 업데이트 모달
      if (!didCheckForceUpdateRef.current) {
        didCheckForceUpdateRef.current = true;
        (async () => {
          // 개발 중에는 강제 업데이트로 막히지 않게 스킵
          if (__DEV__) return;
          try {
            const os = Platform.OS;
            if (os !== "android" && os !== "ios") return;

            const currentVersion: string =
              ((Constants.expoConfig as any)?.version as string) ??
              ((Constants as any)?.manifest?.version as string) ??
              "0.0.0";

            const res = await AppMeta.checkVersion(os, currentVersion);
            const latest = res?.latest_version ?? res?.min_supported_version;

            const pkg =
              ((Constants.expoConfig as any)?.android?.package as string) ??
              "com.smartgauge.bunyangpro";
            const fallbackStoreUrl =
              os === "android"
                ? `market://details?id=${encodeURIComponent(pkg)}`
                : null;

            const storeUrl = res?.store_url ?? fallbackStoreUrl;
            const needUpdate =
              !!res?.force_update ||
              (!!latest && compareVersions(currentVersion, latest) < 0);

            if (needUpdate) {
              setForceUpdateInfo({
                currentVersion,
                latestVersion: latest ?? null,
                storeUrl,
                message: res?.message ?? null,
              });
              setForceUpdateVisible(true);
            }
          } catch {
            // 네트워크 실패 등은 업데이트 강제하지 않음
          }
        })();
      }

      // 로그인 상태는 isLogin 기준으로만 유지 (토큰/Redux 기반 판정 X)
      let alive = true;
      (async () => {
        const s = await getSession();
        if (!alive) return;
        setStoredIsLogin(s.isLogin);
        setUsername(s.username ?? undefined);
      })();

      const sub = BackHandler.addEventListener("hardwareBackPress", () => {
        const now = Date.now();

        // 지도검색 오버레이가 열려있으면 먼저 닫기
        if (mapSearchOpen) {
          setMapSearchOpen(false);
          setMapSelectedPostId(null);
          return true;
        }

        // 2초 안에 두 번이면 종료
        if (now - lastBackPressed.current < 2000) {
          BackHandler.exitApp();
          return true;
        }

        lastBackPressed.current = now;

        // 첫 번째는 안내 토스트
        ToastAndroid.showWithGravity(
          "두 번 누르면 종료됩니다.",
          ToastAndroid.SHORT,
          ToastAndroid.BOTTOM
        );

        return true; // 기본 뒤로가기 막기
      });

      return () => {
        alive = false;
        sub.remove();
      };
    }, [mapSearchOpen])
  );
  const colors = {
    background: "#fff",
    card: "#f9f9f9",
    text: "#000",
    border: "#ddd",
    primary: "#4A6CF7",
    link: "blue",
  };
  // 세션 복원(자동로그인)은 isLogin/username 기준으로만 동작합니다.

  // 외부 화면(맞춤현장/관심현장 등)에서 "지도검색" 버튼으로 진입 시
  // /list?openMap=1 형태로 들어오면 지도검색 오버레이를 자동으로 엽니다.
  useEffect(() => {
    if (didInitMapFromParamRef.current) return;
    const shouldOpen =
      openMap === "1" || openMap === "true" || openMap === "yes";
    if (!shouldOpen) return;
    didInitMapFromParamRef.current = true;
    setMapSearchOpen(true);
  }, [openMap]);

  const shouldAutoOpenRegion = useMemo(() => {
    return (
      openRegion === "1" || openRegion === "true" || openRegion === "yes"
    );
  }, [openRegion]);

  const loadNationwideForMap = useCallback(async () => {
    if (mapLoadingRef.current) return;
    mapLoadingRef.current = true;
    setMapLoading(true);
    try {
      // 500개를 한 번에 가져오면 응답이 커져 타임아웃/실패 가능성이 있어
      // 100개씩 커서 페이징으로 누적 로드합니다.
      setMapItems([]);
      let nextCursor: string | undefined = undefined;
      let loaded = 0;
      while (loaded < MAP_PAGE_SIZE) {
        const { items: chunk = [], next_cursor } = await Posts.list({
          username,
          cursor: nextCursor,
          status: "published",
          limit: Math.min(MAP_CHUNK_SIZE, MAP_PAGE_SIZE - loaded),
          // 지역 파라미터(province/city/regions)를 주지 않으면 서버에서 전국으로 조회됩니다.
        });

        if (!chunk || chunk.length === 0) break;
        loaded += chunk.length;
        nextCursor = next_cursor;

        // id 기준 중복 제거하며 누적
        setMapItems((prev) => {
          const byId = new Map<number, Post>();
          [...prev, ...chunk].forEach((p) => byId.set(p.id, p));
          return Array.from(byId.values());
        });

        if (!nextCursor) break;
      }
    } catch (e) {
      console.warn("지도검색(전국) 로드 실패:", e);
      setMapItems([]);
    } finally {
      mapLoadingRef.current = false;
      setMapLoading(false);
    }
  }, [username]);

  // 지도검색이 열릴 때마다 "전국" 데이터를 로드(지역검색 선택과 무관)
  useEffect(() => {
    if (!mapSearchOpen) return;
    if (mapItems.length > 0) return;
    loadNationwideForMap();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapSearchOpen, loadNationwideForMap]);

  // 지도검색에서 마커가 0개면 모드 자동 전환(사업지/근무지 좌표 중 있는 쪽)
  const markerCounts = useMemo(() => {
    const business = (mapItems || []).filter((p) => p.business_lat && p.business_lng).length;
    const workplace = (mapItems || []).filter((p) => p.workplace_lat && p.workplace_lng).length;
    return { business, workplace };
  }, [mapItems]);

  useEffect(() => {
    if (!mapSearchOpen) return;
    if (mapMarkerMode === "business" && markerCounts.business === 0 && markerCounts.workplace > 0) {
      setMapMarkerMode("workplace");
      return;
    }
    if (mapMarkerMode === "workplace" && markerCounts.workplace === 0 && markerCounts.business > 0) {
      setMapMarkerMode("business");
    }
  }, [mapSearchOpen, mapMarkerMode, markerCounts.business, markerCounts.workplace]);

  const installLink = "https://play.google.com/store/apps/details?id=com.smartgauge.bunyangpro";

  const buildReferralMessage = useCallback(
    (code: string | null) => {
      const codeText = code ? code : "없음";
      return `분양프로 설치 링크\n${installLink}\n\n내 추천인코드: ${codeText}`;
    },
    [installLink]
  );

  const handleRecommendKakao = useCallback(async () => {
    if (!referralCode) {
      Alert.alert("알림", "추천인코드가 없습니다.");
      return;
    }
    try {
      await Share.share({ message: buildReferralMessage(referralCode) });
    } catch (e) {
      Alert.alert("오류", "공유를 실행할 수 없습니다.");
    } finally {
      setReferralModalVisible(false);
    }
  }, [Alert, Share, buildReferralMessage, referralCode]);

  const handleRecommendSms = useCallback(async () => {
    if (!referralCode) {
      Alert.alert("알림", "추천인코드가 없습니다.");
      return;
    }
    try {
      const body = encodeURIComponent(buildReferralMessage(referralCode));
      const url = Platform.OS === "ios" ? `sms:&body=${body}` : `sms:?body=${body}`;
      await Linking.openURL(url);
    } catch (e) {
      Alert.alert("오류", "문자 앱을 열 수 없습니다.");
    } finally {
      setReferralModalVisible(false);
    }
  }, [Alert, Linking, Platform, buildReferralMessage, referralCode]);

  const openReferralModalFromBanner = useCallback(async () => {
    if (!storedIsLogin || !username) {
      Alert.alert("알림", "로그인이 필요합니다.");
      router.push("/login");
      return;
    }
    if (referralLoading) return;

    // 이미 조회된 코드가 있으면 바로 모달
    if (referralCode) {
      setReferralModalVisible(true);
      return;
    }

    try {
      setReferralLoading(true);
      const res = await Auth.getMyPageSummary(String(username));
      const code = (res as any)?.referral_code ?? null;
      setReferralCode(code);
      if (!code) {
        Alert.alert("알림", "추천인코드가 없습니다.");
        return;
      }
      setReferralModalVisible(true);
    } catch (e) {
      Alert.alert("오류", "추천인코드를 불러올 수 없습니다.");
    } finally {
      setReferralLoading(false);
    }
  }, [storedIsLogin, username, referralLoading, referralCode]);

  const syncAttendanceCta = useCallback(async () => {
    // 로그인 상태가 아니면 버튼을 숨김 (오늘 미출석 여부를 안정적으로 판별 불가)
    // - storedIsLogin이 stale일 수 있어, SecureStore 세션을 한 번 더 확인합니다.
    const s = await getSession();
    if (!s.isLogin || !s.username) {
      setAttendanceCtaVisible(false);
      return;
    }

    try {
      setAttendanceLoading(true);
      const res = await Points.attendanceStatus(String(s.username));

      if (res?.status === 0) {
        const claimed = Boolean(res.claimed);
        setAttendanceAmount(res.amount ?? 200);
        setAttendanceSupported(true);
        setAttendanceCtaVisible(!claimed);
        return;
      }

      // 상태 코드가 애매하면 우선 버튼은 노출(서버가 최종 방어)
      setAttendanceSupported(true);
      setAttendanceCtaVisible(true);
    } catch (e) {
      const status = (e as any)?.response?.status;
      if (status === 404) {
        setAttendanceSupported(false);
        setAttendanceCtaVisible(false);
        return;
      }
      // 네트워크 실패 시에는 버튼을 보여주되, 누르면 서버가 막아줌
      setAttendanceSupported(true);
      setAttendanceCtaVisible(true);
    } finally {
      setAttendanceLoading(false);
    }
  }, [storedIsLogin, username]);

  // 홈 화면 포커스/로그인 정보 변경 시 출석 버튼 노출 여부 동기화
  useFocusEffect(
    useCallback(() => {
      syncAttendanceCta();
      return undefined;
    }, [syncAttendanceCta])
  );

  useEffect(() => {
    setCursor(undefined);
    setCurrentPage(1);
    setPageCursors(new Map());
    setItems([]);
  }, [selectedRegionsKey]);

  // 팝업 표시 여부 확인 (화면 진입 시)
  useFocusEffect(
    useCallback(() => {
      // 첫 화면에서 팝업 자동 노출 비활성화(필요 시 ENABLE_POINT_EVENT_POPUP을 true로)
      if (!ENABLE_POINT_EVENT_POPUP) return;

      const checkAndShowPopup = async () => {
        try {
          const today = toLocalYmd(new Date()); // 로컬(기기) 기준 YYYY-MM-DD
          const dontShowDate = await SecureStore.getItemAsync("pointEventDontShowDate");
          // 로컬에서 이미 오늘 숨김이면 종료
          if (dontShowDate === today) return;

          // 로그인 상태면 서버 popup_last_seen_at도 같이 확인
          const storedUsername = await SecureStore.getItemAsync("username");
          if (storedUsername) {
            try {
              const res = await Auth.getUser(storedUsername);
              const last = res?.user?.popup_last_seen_at || null;
              const lastDate = last ? toLocalYmd(new Date(String(last))) : null;
              if (lastDate === today) return;
            } catch {
              // 네트워크 실패 시 로컬 기준으로만 판단
            }
          }

          setPointEventModalVisible(true);
        } catch (e) {
          console.warn("팝업 표시 확인 오류:", e);
        }
      };
      
      checkAndShowPopup();
    }, [])
  );

  const handleDontShowToday = async () => {
    try {
      const today = toLocalYmd(new Date());
      await SecureStore.setItemAsync("pointEventDontShowDate", today);
      // 서버에도 기록(토큰 필요). 실패해도 로컬은 유지.
      try {
        await Popup.markSeenToday();
      } catch {}
    } catch (e) {
      console.warn("팝업 숨김 설정 오류:", e);
    }
  };

  const playAttendancePressEffect = useCallback(() => {
    setAttendancePopTextVisible(false);
    setAttendanceEffectVisible(true);

    attendanceRingScale.setValue(0.25);
    attendanceRingOpacity.setValue(0.85);
    attendancePopOpacity.setValue(0);

    Animated.parallel([
      Animated.timing(attendanceRingScale, {
        toValue: 1.35,
        duration: 420,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.timing(attendanceRingOpacity, {
        toValue: 0,
        duration: 420,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
    ]).start(() => {
      // 성공 이펙트(팝 텍스트)가 이어서 실행되면 여기서 끄지 않음
      setAttendanceEffectVisible(false);
    });
  }, [attendanceRingOpacity, attendanceRingScale, attendancePopOpacity]);

  const playAttendanceEffect = useCallback((amount: number) => {
    setAttendanceAmount(amount);
    setAttendancePopTextVisible(true);
    setAttendanceEffectVisible(true);

    attendanceRingScale.setValue(0.2);
    attendanceRingOpacity.setValue(0.9);
    attendancePopY.setValue(0);
    attendancePopOpacity.setValue(1);

    Animated.parallel([
      Animated.timing(attendanceRingScale, {
        toValue: 1.6,
        duration: 650,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.timing(attendanceRingOpacity, {
        toValue: 0,
        duration: 650,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.timing(attendancePopY, {
        toValue: -26,
        duration: 900,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.timing(attendancePopOpacity, {
        toValue: 0,
        duration: 900,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
    ]).start(() => {
      setAttendanceEffectVisible(false);
      setAttendancePopTextVisible(false);
    });
  }, [attendancePopOpacity, attendancePopY, attendanceRingOpacity, attendanceRingScale]);

  const onPressAttendanceCta = useCallback(async () => {
    if (!attendanceSupported) return;
    // 버튼 클릭 시점 기준으로 SecureStore 세션을 다시 확인(최신 로그인 상태 보장)
    const s = await getSession();
    if (!s.isLogin || !s.username) {
      Alert.alert("알림", "로그인이 필요합니다.");
      router.push("/login");
      return;
    }
    if (attendanceLoading) return;

    // 누르는 순간 바로 이펙트(링) 표시
    playAttendancePressEffect();

    Animated.sequence([
      Animated.timing(attendanceBtnScale, {
        toValue: 0.94,
        duration: 80,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.spring(attendanceBtnScale, {
        toValue: 1,
        friction: 4,
        tension: 120,
        useNativeDriver: true,
      }),
    ]).start();

    try {
      setAttendanceLoading(true);
      const res = await Points.attendanceClaim(String(s.username));
      if (res?.status === 0) {
        const amount = res.amount ?? 200;
        setAttendanceCtaVisible(false);
        playAttendanceEffect(amount);
        Alert.alert("출석체크 완료", `포인트 ${amount}점이 지급되었습니다.`);
        return;
      }
      if (res?.status === 2) {
        setAttendanceCtaVisible(false);
        Alert.alert("알림", "오늘은 이미 출석체크를 완료했습니다.");
        return;
      }
      Alert.alert("오류", "출석체크 처리에 실패했습니다.");
    } catch (e) {
      const status = (e as any)?.response?.status;
      if (status === 404) {
        setAttendanceSupported(false);
        setAttendanceCtaVisible(false);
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
  }, [
    attendanceBtnScale,
    attendanceLoading,
    attendanceSupported,
    playAttendancePressEffect,
    playAttendanceEffect,
    storedIsLogin,
    username,
  ]);

  const load = useCallback(
    async (pageNum: number, reset = false) => {
      if (loadingRef.current) return;
      loadingRef.current = true;
      setLoading(true);

      try {
        // 서버 측 지역 필터링 사용 (단일/복수 지원)
        let province: string | undefined = undefined;
        let city: string | undefined = undefined;
        let regions: string | undefined = undefined;

        const regs = (selectedRegions || []).filter(Boolean);
        const nationwide = regs.some((r) => r.province === "전체");
        if (!nationwide && regs.length > 0) {
          if (regs.length === 1) {
            province = regs[0].province;
            city = regs[0].city === "전체" ? undefined : regs[0].city;
          } else {
            regions = regs.map(regionToCode).filter(Boolean).join(",");
          }
        }

        // 페이지별 cursor 가져오기
        let pageCursor: string | undefined = undefined;
        if (pageNum > 1) {
          // 이전 페이지들의 cursor를 순차적으로 사용하여 현재 페이지까지 이동
          // 단순화: 첫 페이지부터 순차적으로 로드
          const prevCursor = pageCursors.get(pageNum - 1);
          if (prevCursor) {
            pageCursor = prevCursor;
          } else {
            // 이전 페이지의 데이터가 없으면 첫 페이지부터 로드
            pageCursor = undefined;
          }
        }

        const { items: fetchedItems = [], next_cursor } = await Posts.list({
          username,
          cursor: reset ? undefined : pageCursor,
          status: "published",
          limit: PAGE_SIZE,
          province,
          city,
          regions,
        });

        // 서버가 next_cursor를 "항상" 내려주는 경우가 있어서,
        // 실제로 다음 페이지가 존재하는지(=limit 만큼 꽉 찼는지)로 보정합니다.
        const effectiveNextCursor =
          fetchedItems.length >= PAGE_SIZE ? next_cursor : undefined;

        if (reset || pageNum === 1) {
          setItems(fetchedItems);
          setPageCursors(new Map());
          if (effectiveNextCursor) {
            setPageCursors(new Map([[1, effectiveNextCursor]]));
          }
        } else {
          // 기존 아이템에 추가
          setItems((prev) => [...prev, ...fetchedItems]);
          if (effectiveNextCursor) {
            setPageCursors((prev) => new Map(prev).set(pageNum, effectiveNextCursor));
          }
        }
        setCursor(effectiveNextCursor);
      } finally {
        loadingRef.current = false;
        setLoading(false);
      }
    },
    [selectedRegionsKey, selectedRegions, username, pageCursors]
  );

  // 페이지 변경 시 해당 페이지 데이터 로드
  const loadPage = useCallback(
    async (pageNum: number) => {
      if (pageNum === currentPage) return; // 이미 해당 페이지
      
      // 필요한 페이지까지의 데이터가 있는지 확인
      const maxLoadedPage = pageCursors.size === 0 ? 0 : Math.max(...Array.from(pageCursors.keys()));
      
      if (pageNum <= maxLoadedPage) {
        // 이미 로드된 페이지면 바로 표시
        setCurrentPage(pageNum);
        // 해당 페이지의 데이터만 표시하도록 items에서 추출
        // 단순화: 모든 로드된 데이터를 유지하고 표시만 변경
        return;
      }
      
      // 필요한 페이지까지 순차적으로 로드
      for (let p = Math.max(1, maxLoadedPage + 1); p <= pageNum; p++) {
        await load(p, p === 1 && maxLoadedPage === 0);
      }
      setCurrentPage(pageNum);
    },
    [load, pageCursors, currentPage]
  );

  useFocusEffect(
    useCallback(() => {
      (async () => {
        // 지도검색 오버레이가 열린 상태로 상세로 갔다가 돌아오면,
        // 목록/마커를 다시 로드하지 않아 지도 화면이 "새로고침"처럼 보이지 않게 함
        if (mapSearchOpen) return;
        setRefreshing(true);
        await load(1, true);
        setRefreshing(false);
      })();
    }, [load, mapSearchOpen])
  );

  // card_type별 정렬 (type1, type2, type3 순서)
  const orderedItems = useMemo(() => {
    if (!items || items.length === 0) {
      return [];
    }
    const type1Items = items.filter((p) => p.card_type === 1);
    const type2Items = items.filter((p) => p.card_type === 2);
    const type3Items = items.filter((p) => p.card_type === 3);
    return [...type1Items, ...type2Items, ...type3Items];
  }, [items]);

  const mapMarkers = useMemo(() => {
    const isBiz = mapMarkerMode === "business";
    return (mapItems || [])
      .filter((p) =>
        isBiz ? (p.business_lat && p.business_lng) : (p.workplace_lat && p.workplace_lng)
      )
      .map((p) => ({
        id: String(p.id),
        lat: (isBiz ? p.business_lat : p.workplace_lat)!,
        lng: (isBiz ? p.business_lng : p.workplace_lng)!,
        title: p.title,
        desc: (isBiz ? p.business_address : p.workplace_address) ?? "",
        selected: String(p.id) === String(mapSelectedPostId ?? ""),
      }));
  }, [mapItems, mapMarkerMode, mapSelectedPostId]);

  const mapSelectedPost = useMemo(() => {
    if (!mapSelectedPostId) return null;
    return (mapItems || []).find((p) => String(p.id) === mapSelectedPostId) ?? null;
  }, [mapItems, mapSelectedPostId]);

  const renderListCard = useCallback((post: Post) => {
    if (post.card_type === 3) return <PostCard3 post={post} />;
    // list.tsx에서는 이미지 탭으로 "확대(줌) 모달"로 연결되지 않게 처리
    if (post.card_type === 2) return <PostCard2 post={post} disableImageZoom />;
    return <PostCard post={post} disableImageZoom />;
  }, []);

  // 현재 페이지의 아이템만 표시
  // 각 페이지는 PAGE_SIZE(100)개의 아이템을 가져오므로,
  // 현재 페이지 범위의 데이터만 표시
  const paginatedItems = useMemo(() => {
    const startIndex = (currentPage - 1) * PAGE_SIZE;
    const endIndex = startIndex + PAGE_SIZE;
    return orderedItems.slice(startIndex, endIndex);
  }, [orderedItems, currentPage]);

  // 다음 페이지가 있는지 확인 (cursor가 있으면 다음 페이지 있음)
  const hasNextPage = !!cursor;
  // 실제 로드된 아이템이 100개를 넘으면 페이지 바 표시 (다음 페이지가 있으면 항상 표시)
  const shouldShowPagination = orderedItems.length > PAGE_SIZE || hasNextPage;
  // 전체 페이지 수 계산 (다음 페이지가 있으면 현재+1, 없으면 현재 페이지만)
  const totalPages = hasNextPage ? currentPage + 1 : Math.max(1, Math.ceil(orderedItems.length / PAGE_SIZE));

  const regionLabel = useMemo(() => {
    if (isNationwide) return "전국";
    const regs = (selectedRegions || []).filter((r) => r.province !== "전체");
    if (regs.length === 0) return "전국";
    if (regs.length > 1) return `${regs.length}개 지역`;
    const one = regs[0];
    return one.city === "전체"
      ? convertRegionName(one.province)
      : `${convertRegionName(one.province)} ${one.city}`;
  }, [isNationwide, selectedRegions]);

  useEffect(() => {
    // 전국검색일 때만 노출
    if (!isNationwide) return;

    // 진입/변경 시 위치 리셋
    tickerY.setValue(0);

    if (tickerLines.length <= 1) return;
    tickerLoopRef.current?.stop();
    tickerLoopRef.current = buildTickerLoop();
    tickerLoopRef.current?.start();

    return () => {
      tickerLoopRef.current?.stop();
      tickerLoopRef.current = null;
      tickerY.stopAnimation();
    };
  }, [isNationwide, buildTickerLoop, tickerLines.length, tickerY]);

  // 페이지 번호 계산 (1, 2, 3... 형태로 표시)
  const startPage = Math.floor((currentPage - 1) / 5) * 5 + 1;
  const endPage = Math.min(startPage + 4, totalPages);
  const pageNumbers = useMemo(() => {
    const nums: number[] = [];
    for (let p = startPage; p <= endPage; p++) {
      nums.push(p);
    }
    return nums;
  }, [startPage, endPage]);

  const getMetrics = useCallback(() => ({
    contentHeight,
    layoutHeight,
  }), [contentHeight, layoutHeight]);

  return (
    <View style={{ flex: 1 }}>
      <ForceUpdateModal
        visible={forceUpdateVisible}
        currentVersion={forceUpdateInfo.currentVersion}
        latestVersion={forceUpdateInfo.latestVersion}
        storeUrl={forceUpdateInfo.storeUrl}
        message={forceUpdateInfo.message}
      />

      {/* 지역검색: 기존 파란 띠 유지 */}
      {!isNationwide && (
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            paddingHorizontal: 16,
            paddingVertical: 3,
            backgroundColor: "#4A6CF7",
          }}
        >
          <Text style={{ fontSize: 13, color: "#FFFFFF" }}>
            <Text style={{ fontWeight: "800", color: "#FFFFFF" }}>
              {"'" + regionLabel + "'"}
            </Text>
            {" 검색중 입니다."}
          </Text>

          <Pressable
            onPress={() => {
              dispatch(setRegions([{ province: "전체", city: "전체" }]));
            }}
            style={{
              paddingHorizontal: 0,
              paddingVertical: 0,
              backgroundColor: "transparent",
              borderWidth: 0,
              borderRadius: 0,
              minHeight: undefined,
              minWidth: undefined,
              elevation: 0,
              alignSelf: "flex-start",
            }}
          >
            {/* 강조 효과를 주기 위해 Text 두 번 겹치기 */}
            <Text
              style={{
                position: "absolute",
                left: 0,
                right: 0,
                fontSize: 13,
                fontWeight: "800",
                color: "#000",
                paddingHorizontal: 5,
                paddingVertical: 1,
                textShadowColor: "#000",
                textShadowOffset: { width: 0.5, height: 0.5 },
                textShadowRadius: 1.5,
                zIndex: 1,
                textAlign: "center",
                opacity: 0.38,
                includeFontPadding: false,
              }}
              pointerEvents="none"
            >
              전체지역 보기
            </Text>
            <Text
              style={{
                fontSize: 13,
                color: "#FF7A00", // 주황색
                fontWeight: "800",
                paddingHorizontal: 5,
                paddingVertical: 1,
                textAlign: "center",
                zIndex: 2,
                // 원본 텍스트가 위에 오도록 함
              }}
            >
              전체지역 보기
            </Text>
          </Pressable>

        </View>
      )}

      {/* 전국검색: "지역 검색중" 띠는 숨기고, 안내 문구 마퀴만 노출 */}
      {isNationwide && (
        <View
          style={{
            backgroundColor: "#4A6CF7",
            paddingHorizontal: 16,
            paddingVertical: 3,
          }}
        >
          {/* 세로 티커 영역 */}
          <View
            style={{
              height: TICKER_HEIGHT,
              overflow: "hidden",
              // 내부(2줄) 컨텐츠를 중앙정렬하면 두 줄이 한 줄 영역에 "겹쳐" 보일 수 있어
              // 상단 정렬로 고정합니다.
              justifyContent: "flex-start",
            }}
          >
            <Animated.View
              style={{
                transform: [{ translateY: tickerY }],
              }}
            >
              <View>
                <View style={{ height: TICKER_HEIGHT, justifyContent: "center" }}>
                  <Text
                    style={{
                      fontSize: TICKER_FONT_SIZE,
                      lineHeight: TICKER_HEIGHT,
                      fontWeight: "600",
                      color: "#FFFFFF",
                      includeFontPadding: false,
                    }}
                    numberOfLines={1}
                    ellipsizeMode="tail"
                  >
                    ※ {tickerA}
                  </Text>
                </View>
                <View style={{ height: TICKER_HEIGHT, justifyContent: "center" }}>
                  <Text
                    style={{
                      fontSize: TICKER_FONT_SIZE,
                      lineHeight: TICKER_HEIGHT,
                      fontWeight: "600",
                      color: "#FFFFFF",
                      includeFontPadding: false,
                    }}
                    numberOfLines={1}
                    ellipsizeMode="tail"
                  >
                    ※ {tickerB}
                  </Text>
                </View>
                {/* A를 한 번 더 복제해서 (B -> A) 전환도 위로 올라가며 자연스럽게 보이도록 함 */}
                <View style={{ height: TICKER_HEIGHT, justifyContent: "center" }}>
                  <Text
                    style={{
                      fontSize: TICKER_FONT_SIZE,
                      lineHeight: TICKER_HEIGHT,
                      fontWeight: "600",
                      color: "#FFFFFF",
                      includeFontPadding: false,
                    }}
                    numberOfLines={1}
                    ellipsizeMode="tail"
                  >
                    ※ {tickerA}
                  </Text>
                </View>
              </View>
            </Animated.View>
          </View>
        </View>
      )}

      <FlatList
        onContentSizeChange={(_, h) => {
          // 소수점/반올림 오차로 maxScroll이 1~2px 부족해지는 문제 방지
          // contentHeight는 올림 처리해서 "바닥"에 정확히 닿도록 보정
          setContentHeight(Math.ceil(h));
        }}

        onLayout={(e) => {
          // layoutHeight는 "실제 FlatList 레이아웃 높이" 그대로 써야
          // contentHeight - layoutHeight (=실제 스크롤 가능 범위)와 정확히 맞습니다.
          // 하단 바(BottomBar) 보정은 contentContainerStyle.paddingBottom / ScrollNavigator.bottomOffset로 처리.
          setLayoutHeight(Math.floor(e.nativeEvent.layout.height));
        }}
        showsVerticalScrollIndicator={false}
        style={{ flex: 1, backgroundColor: "#E5C196", paddingHorizontal: 10, paddingTop: 3 }}
        contentContainerStyle={{ paddingBottom: BOTTOM_BAR_HEIGHT + 2 }}
        data={paginatedItems}
        ref={listRef}
        keyExtractor={(p) => String(p.id)}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: false }
        )
        }
        scrollEventThrottle={16}


        ListHeaderComponent={
          <View>


            <Pressable
              onPress={() => {
                router.push("/write");
              }}
              style={{
                top: 0,
                left: 0,
                right: 0,
                height: 70,
                backgroundColor: "#FFF6D2",
                borderWidth: 1,
                borderColor: "black",
                zIndex: 20,
                justifyContent: "center",
                elevation: 4,
                shadowColor: "#000",
                borderRadius: 6,
                shadowOpacity: 0.2,
                marginBottom: 5,
                shadowRadius: 4,
              }}
            >
              <Text
                style={{
                  color: "black",
                  fontSize: 25,
                  textAlign: "center",
                  fontFamily: "PlusFont1",
                  marginTop: 0, // ✅ 기존 -8 보다 덜 올림
                  lineHeight: 28,
                }}
              >
                <Text style={{ fontFamily: DEFAULT_SYMBOL_FONT_FAMILY }}>※ </Text>
                무료 구인등록{" "}
                <Text style={{ color: "red" }}>이벤트 </Text>
                <Text style={{ color: "#000", fontSize: 18 }}>(클릭)</Text>
              </Text>

              <Text
                style={{
                  color: "blue",
                  fontSize: 25,
                  textAlign: "center",
                  fontFamily: "PlusFont1",
                  marginTop: 0, // ✅ 기존 -20 -> -12 (줄 간격 감소)
                  lineHeight: 28,
                }}
              >
                포인트 적립 1000점
              </Text>

            </Pressable>


            <Pressable
              onPress={openReferralModalFromBanner}
              style={{
                top: 0,
                left: 0,
                right: 0,
                height: 70,
                backgroundColor: "#FFF6D2",
                borderWidth: 1,
                borderColor: "black",
                zIndex: 20,
                justifyContent: "center",
                elevation: 4,
                shadowColor: "#000",
                borderRadius: 6,
                shadowOpacity: 0.2,
                marginBottom: 5,
                shadowRadius: 4,
              }}
            >
              <Text
                style={{
                  color: "black",
                  fontSize: 25,
                  textAlign: "center",
                  fontFamily: "PlusFont1",
                  marginTop: 0,
                  lineHeight: 28,
                }}
              >
                <Text style={{ fontFamily: DEFAULT_SYMBOL_FONT_FAMILY }}>※ </Text>
                공유하기 추천{" "}
                <Text style={{ color: "red" }}>이벤트 </Text>
                <Text style={{ color: "#000", fontSize: 18 }}>(클릭)</Text>
              </Text>

              <Text
                style={{
                  color: "blue",
                  fontSize: 15,
                  textAlign: "center",
                  fontFamily: "PlusFont1",
                  marginTop: 0,
                  lineHeight: 28,
                }}
              >
                추천한 회원 1000점 / 추천받은 회원 1000점
              </Text>
            </Pressable>


            <NewsPreviewSection />
          </View>
        }
        renderItem={({ item }) => (
          <View
            style={{
              backgroundColor: "#fff",
              borderRadius: 15,
              marginBottom: 4,
              overflow: "hidden",
              padding: 1,
              borderWidth: 1,
              borderColor: "black",
            }}
          >
            <GuardedTouch
              enabled={!Boolean(storedIsLogin)}
              onRequireLogin={() => {
                Alert.alert("알림", "로그인이 필요합니다.");
              }}
            >
              {renderListCard(item)}
            </GuardedTouch>
          </View>
        )}

        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={async () => {
              setCursor(undefined);
              setPageCursors(new Map());
              setCurrentPage(1);
              setRefreshing(true);
              await load(1, true);
              setRefreshing(false);
            }}
          />
        }
        ListFooterComponent={
          shouldShowPagination && totalPages > 1 ? (
            <View
              style={{
                paddingVertical: 10,
                justifyContent: "center",
                alignItems: "center",
                backgroundColor: "#E5C196",
              }}
            >
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 4,
                }}
              >
                {startPage > 1 && (
                  <TouchableOpacity
                    onPress={() => loadPage(startPage - 1)}
                    disabled={loading}
                    style={{
                      paddingHorizontal: 10,
                      paddingVertical: 8,
                      borderRadius: 6,
                      borderWidth: 1,
                      borderColor: "#333",
                      backgroundColor: "#fff",
                    }}
                  >
                    <Text style={{ fontSize: 16, fontWeight: "600" }}>{"<"}</Text>
                  </TouchableOpacity>
                )}

                {pageNumbers.map((p) => (
                  <TouchableOpacity
                    key={p}
                    onPress={() => !loading && loadPage(p)}
                    disabled={loading}
                    style={{
                      paddingHorizontal: 12,
                      paddingVertical: 8,
                      borderRadius: 6,
                      borderWidth: 1,
                      borderColor: p === currentPage ? "#4A6CF7" : "#333",
                      backgroundColor: p === currentPage ? "#4A6CF7" : "#fff",
                      minWidth: 40,
                      alignItems: "center",
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 16,
                        fontWeight: p === currentPage ? "700" : "500",
                        color: p === currentPage ? "#fff" : "#000",
                      }}
                    >
                      {p}
                    </Text>
                  </TouchableOpacity>
                ))}

                {endPage < totalPages && (
                  <TouchableOpacity
                    onPress={() => loadPage(endPage + 1)}
                    disabled={loading}
                    style={{
                      paddingHorizontal: 10,
                      paddingVertical: 8,
                      borderRadius: 6,
                      borderWidth: 1,
                      borderColor: "#333",
                      backgroundColor: "#fff",
                    }}
                  >
                    <Text style={{ fontSize: 16, fontWeight: "600" }}>{">"}</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          ) : null
        }
      />
      <ScrollNavigator
        scrollY={scrollY}
        getMetrics={getMetrics}
        rightOffset={0}
        onTop={() =>
          listRef.current?.scrollToOffset({
            offset: 0,
            animated: true,
          })
        }
        onBottom={() =>
          listRef.current?.scrollToOffset({
            // FlatList의 실제 최대 오프셋 = contentHeight - layoutHeight
            offset: Math.max(Math.ceil(contentHeight - layoutHeight), 0),
            animated: true,
          })
        }
        bottomOffset={BOTTOM_BAR_HEIGHT + 2}
        topOffset={0}
        trackOpacity={0.6}
        thumbOpacity={1.0}
        thumbColor={"#FF0000"}
        barWidth={4}
      />



      <Modal
        visible={exitConfirmVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setExitConfirmVisible(false)}
      >
        {/* 배경 클릭 시 닫기(원하면 제거 가능) */}
        <Pressable
          style={{
            flex: 1,
            backgroundColor: "rgba(0,0,0,0.45)",
            justifyContent: "center",
            alignItems: "center",
          }}
          onPress={() => setExitConfirmVisible(false)}
        >
          {/* 카드 클릭은 닫히지 않게 */}
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={{
              width: "82%",
              backgroundColor: "white",
              borderRadius: 14,
              padding: 16,
            }}
          >
            <Text style={{ fontSize: 16, fontWeight: "800", marginBottom: 10 }}>
              종료하시겠습니까?
            </Text>

            <Text style={{ fontSize: 13, color: "#666", marginBottom: 14 }}>
              뒤로가기를 한 번 더 누르면 앱이 종료됩니다.
            </Text>

            <View style={{ flexDirection: "row", gap: 10 }}>
              <TouchableOpacity
                onPress={() => setExitConfirmVisible(false)}
                style={{
                  flex: 1,
                  paddingVertical: 12,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: "#ddd",
                  alignItems: "center",
                }}
              >
                <Text style={{ fontWeight: "700" }}>취소</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => BackHandler.exitApp()}
                style={{
                  flex: 1,
                  paddingVertical: 12,
                  borderRadius: 12,
                  backgroundColor: "#4A6CF7",
                  alignItems: "center",
                }}
              >
                <Text style={{ fontWeight: "800", color: "white" }}>종료</Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      <PointEventModal
        visible={pointEventModalVisible}
        onClose={() => setPointEventModalVisible(false)}
        onDontShowToday={handleDontShowToday}
        username={username ?? null}
      />

      {/* 추천하기 모달 (카톡/문자) - 내 페이지와 동일 동작 */}
      <Modal
        visible={referralModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setReferralModalVisible(false)}
      >
        <Pressable
          style={{
            flex: 1,
            backgroundColor: "rgba(0,0,0,0.4)",
            justifyContent: "center",
            alignItems: "center",
            padding: 16,
          }}
          onPress={() => setReferralModalVisible(false)}
        >
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: 380,
              borderRadius: 14,
              backgroundColor: colors.card,
              borderWidth: 1,
              borderColor: "#000",
              padding: 16,
            }}
          >
            <Text
              style={{
                fontSize: 16,
                fontWeight: "700",
                color: colors.text,
                marginBottom: 6,
              }}
            >
              추천하기
            </Text>
            <Text
              style={{
                fontSize: 13,
                color: "#666",
                marginBottom: 12,
                lineHeight: 18,
              }}
            >
              설치 링크와 추천인코드가 함께 전송됩니다.
            </Text>

            <View style={{ gap: 10 }}>
              <Pressable
                onPress={handleRecommendKakao}
                style={{
                  backgroundColor: "#FEE500",
                  borderRadius: 12,
                  paddingVertical: 12,
                  alignItems: "center",
                }}
              >
                <Text style={{ color: "#111", fontWeight: "700", fontSize: 15 }}>
                  카톡 추천
                </Text>
              </Pressable>

              <Pressable
                onPress={handleRecommendSms}
                style={{
                  backgroundColor: colors.primary,
                  borderRadius: 12,
                  paddingVertical: 12,
                  alignItems: "center",
                }}
              >
                <Text style={{ color: "#fff", fontWeight: "700", fontSize: 15 }}>
                  문자 추천
                </Text>
              </Pressable>

              <Pressable
                onPress={() => setReferralModalVisible(false)}
                style={{
                  borderRadius: 12,
                  paddingVertical: 12,
                  alignItems: "center",
                  borderWidth: 1,
                  borderColor: colors.border,
                  backgroundColor: "#fff",
                }}
              >
                <Text style={{ color: colors.text, fontWeight: "700", fontSize: 15 }}>
                  취소
                </Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* 출석체크(출첵) 플로팅 버튼: 오늘 미출석일 때만 노출 */}
      {attendanceCtaVisible && !mapSearchOpen ? (
        <View
          pointerEvents="box-none"
          style={{
            position: "absolute",
            right: 23,
            bottom: BOTTOM_BAR_HEIGHT + 14 + 50 + 30,
            zIndex: 80,
          }}
        >
          {/* 이펙트(링 + +포인트) */}
          {attendanceEffectVisible ? (
            <View
              pointerEvents="none"
              style={{
                position: "absolute",
                left: -8,
                top: -8,
                width: 78,
                height: 78,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Animated.View
                style={{
                  position: "absolute",
                  width: 66,
                  height: 66,
                  borderRadius: 33,
                  borderWidth: 3,
                  borderColor: "#FFD400",
                  opacity: attendanceRingOpacity,
                  transform: [{ scale: attendanceRingScale }],
                }}
              />
              <Animated.View
                style={{
                  transform: [{ translateY: attendancePopY }],
                  opacity: attendancePopOpacity,
                }}
              >
                {attendancePopTextVisible ? (
                  <Text
                    style={{
                      fontWeight: "900",
                      color: "#FFD400",
                      textShadowColor: "rgba(0,0,0,0.4)",
                      textShadowOffset: { width: 0, height: 1 },
                      textShadowRadius: 2,
                    }}
                  >
                    +{attendanceAmount}P
                  </Text>
                ) : null}
              </Animated.View>
            </View>
          ) : null}

          <Animated.View style={{ transform: [{ scale: attendanceBtnScale }] }}>
            <Pressable
              onPress={onPressAttendanceCta}
              disabled={!attendanceSupported || attendanceLoading}
              style={({ pressed }) => ({
                width: 54,
                height: 54,
                borderRadius: 27,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: "#E53935", // 빨간 배경
                borderWidth: 1,
                borderColor: "rgba(0,0,0,0.25)",
                opacity: pressed ? 0.9 : 1,
                shadowColor: "#000",
                shadowOpacity: 0.25,
                shadowRadius: 8,
                shadowOffset: { width: 0, height: 4 },
                elevation: 6,
              })}
            >
              <View style={{ alignItems: "center" }}>
                <OutlinedText
                  text={"출첵"}
                  outlineColor={"#000"}
                  outlineWidth={1}
                  containerStyle={{ marginLeft: -2 }}
                  textStyle={{
                    textAlign: "center",
                    fontWeight: "900",
                    fontFamily: "PlusFont1",
                    color: "#FFD400", // 노란 텍스트
                    fontSize: 14,
                    lineHeight: 15,
                    includeFontPadding: false,
                  }}
                />
                <OutlinedText
                  text={attendanceLoading ? "..." : `${attendanceAmount}점`}
                  outlineColor={"#000"}
                  outlineWidth={1}
                  containerStyle={{ marginTop: 2 }}
                  textStyle={{
                    textAlign: "center",
                    fontWeight: "900",
                    fontFamily: "PlusFont1",
                    color: "#FFD400",
                    fontSize: 12,
                    lineHeight: 13,
                    includeFontPadding: false,
                  }}
                />
              </View>
            </Pressable>
          </Animated.View>
        </View>
      ) : null}

      {/* 지도검색 오버레이: 상단 TopBar/하단 BottomBar를 가리지 않도록 list 화면 안에서 inline 렌더 */}
      {mapSearchOpen ? (
        <View
          pointerEvents="box-none"
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: 0,
            bottom: BOTTOM_BAR_HEIGHT,
            zIndex: 50,
          }}
        >
          <View style={{ flex: 1, backgroundColor: colors.background }}>
            <MapMaker
              visible={true}
              onClose={() => {
                setMapSearchOpen(false);
                setMapSelectedPostId(null);
              }}
              presentation="inline"
              showHeader={false}
              showMarkerInfoWindow={false}
              clientId={KAKAO_MAP_JS_KEY}
              markers={mapMarkers}
              onSelectMarker={(id) => {
                setMapSelectedPostId(id);
              }}
              onMapStateChange={onMapStateChange}
              getRestoreViewState={getRestoreViewState}
            />

            {/* 전국 데이터 로딩 중 표시(지역검색 필터와 무관) */}
            {mapLoading && mapItems.length === 0 ? (
              <View
                pointerEvents="none"
                style={{
                  position: "absolute",
                  top: 18,
                  right: 0,
                  left: 0,
                  alignItems: "center",
                  zIndex: 65,
                }}
              >
                <ActivityIndicator />
              </View>
            ) : null}

            {/* 사업지/근무지 토글: 지도 화면 위 오버레이 */}
            <View
              style={{
                position: "absolute",
                top: 12,
                left: 12,
                zIndex: 60,
                flexDirection: "row",
                borderRadius: 14,
                overflow: "hidden",
                borderWidth: 1,
                borderColor: "#E5E7EB",
                backgroundColor: "#FFFFFF",
                shadowColor: "#000",
                shadowOpacity: 0.08,
                shadowRadius: 6,
                shadowOffset: { width: 0, height: 2 },
                elevation: 2,
              }}
            >
              <Pressable
                onPress={() => {
                  setMapMarkerMode("workplace");
                  setMapSelectedPostId(null);
                }}
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 9,
                  backgroundColor: mapMarkerMode === "workplace" ? "#2F6BFF" : "#FFFFFF",
                }}
              >
                <Text
                  style={{
                    color: mapMarkerMode === "workplace" ? "#FFFFFF" : "#111827",
                    fontWeight: "900",
                    fontSize: 13,
                  }}
                >
                  근무지 기준
                </Text>
              </Pressable>

              <View style={{ width: 1, backgroundColor: "#E5E7EB" }} />

              <Pressable
                onPress={() => {
                  setMapMarkerMode("business");
                  setMapSelectedPostId(null);
                }}
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 9,
                  backgroundColor: mapMarkerMode === "business" ? "#2F6BFF" : "#FFFFFF",
                }}
              >
                <Text
                  style={{
                    color: mapMarkerMode === "business" ? "#FFFFFF" : "#111827",
                    fontWeight: "900",
                    fontSize: 13,
                  }}
                >
                  사업지 기준
                </Text>
              </Pressable>
            </View>

            {/* 마커 선택 시: 목록 카드 프리뷰 */}
            {mapSelectedPost ? (
              <View
                pointerEvents="box-none"
                style={{
                  position: "absolute",
                  left: 10,
                  right: 10,
                  bottom: 10,
                }}
              >
                <View
                  style={{
                    backgroundColor: "white",
                    borderRadius: 12,
                    overflow: "hidden",
                    borderWidth: 1,
                    borderColor: "#000",
                  }}
                >
                  {/* 목록과 동일한 카드 렌더(선택하면 상세로 이동) */}
                  {renderListCard(mapSelectedPost)}
                </View>
                <Pressable
                  onPress={() => setMapSelectedPostId(null)}
                  style={{
                    alignSelf: "flex-end",
                    marginTop: 10,
                    marginRight: 6,
                    paddingHorizontal: 14,
                    paddingVertical: 10,
                    borderRadius: 10,
                    backgroundColor: "#2F6BFF",
                  }}
                >
                  <Text style={{ color: "#fff", fontWeight: "900" }}>카드 닫기</Text>
                </Pressable>
              </View>
            ) : null}
          </View>
        </View>
      ) : null}

      <BottomBar
        openRegionOnMount={shouldAutoOpenRegion}
        onPressRegionSearch={
          mapSearchOpen
            ? () => {
                setMapSearchOpen(false);
                setMapSelectedPostId(null);
              }
            : undefined
        }
        onToggleMapSearch={() => {
          setMapSearchOpen((prev) => {
            const next = !prev;
            if (!next) setMapSelectedPostId(null);
            return next;
          });
        }}
      />
    </View>



  );
}

function GuardedTouch({
  enabled,
  children,
  onRequireLogin,
}: {
  enabled: boolean;
  children: React.ReactNode;
  onRequireLogin?: () => void;
}) {
  return (
    <View style={{ position: "relative" }}>
      <View pointerEvents={enabled ? "none" : "auto"}>
        {children}
      </View>

      {enabled ? (
        <Pressable
          onPress={onRequireLogin}
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 1,
          }}
        />
      ) : null}
    </View>
  );
}
const convertRegionName = (name: string) => {
  let short = name.replace(/특별시|광역시|특별자치시|특별자치도|도/g, "");
  short = short
    .replace(/^충청/, "충")
    .replace(/^경상/, "경")
    .replace(/^전라/, "전");

  return short;
};