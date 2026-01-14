// app/list.tsx
import { KAKAO_MAP_JS_KEY } from "@/constants/keys";
import type { RootState } from "@/store";
import { setCity, setProvince } from "@/store/regionSlice";
import { useFocusEffect } from "@react-navigation/native";
import { router } from "expo-router";
import * as SecureStore from "expo-secure-store";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Alert, Animated, BackHandler, Easing, FlatList, Modal, Pressable, RefreshControl, Text, ToastAndroid, TouchableOpacity, useColorScheme, View } from "react-native";
import { useDispatch, useSelector } from "react-redux";
import MapMaker from "../components/MapMaker";
import ScrollNavigator from "../components/ScrollNavigator";
import BottomBar from "../components/ui/BottomBar";
import NewsPreviewSection from "../components/ui/newspreview";
import PointEventModal from "../components/ui/PointEventModal";
import PostCard from "../components/ui/postcard";
import PostCard2 from "../components/ui/postcard2";
import PostCard3 from "../components/ui/postcard3";
import { Auth, Popup, Posts, type Post } from "../lib/api";

const PAGE_SIZE = 100;
// 이벤트 팝업(PointEventModal) 자동 노출 여부
// 나중에 다시 사용하려면 true로 변경하세요.
const ENABLE_POINT_EVENT_POPUP = false;

const normalizeCity = (v?: string) =>
  v?.replace(/시|군|구/g, "");

const toLocalYmd = (d: Date) => {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
};

export default function Postlist() {
  const dispatch = useDispatch();
  const [exitConfirmVisible, setExitConfirmVisible] = useState(false);
  const [contentHeight, setContentHeight] = useState(1);
  const [layoutHeight, setLayoutHeight] = useState(1);
  const [storedIsLogin, setStoredIsLogin] = useState<boolean>(false);
  const [username, setUsername] = useState<string | undefined>(undefined);
  const [items, setItems] = useState<Post[]>([]);
  const [cursor, setCursor] = useState<string | undefined>();
  const [pageCursors, setPageCursors] = useState<Map<number, string>>(new Map()); // 페이지별 cursor 저장
  const [refreshing, setRefreshing] = useState(false);
  const loadingRef = useRef(false);
  const scheme = useColorScheme();
  const isDark = scheme === "dark";
  const { selectedProvince, selectedCity } = useSelector(
    (s: RootState) => s.region
  );
  const BOTTOM_BAR_HEIGHT = 61;
  const [mapSearchOpen, setMapSearchOpen] = useState(false);
  const [mapSelectedPostId, setMapSelectedPostId] = useState<string | null>(null);
  const [mapMarkerMode, setMapMarkerMode] = useState<"business" | "workplace">("business");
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
  const isNationwide = selectedProvince === "전체";
  const marqueeX = useRef(new Animated.Value(0)).current;
  const [marqueeAreaW, setMarqueeAreaW] = useState(0);
  const [marqueeSeqW, setMarqueeSeqW] = useState(0);
  useFocusEffect(
    useCallback(() => {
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

      return () => sub.remove();
    }, [mapSearchOpen])
  );
  const colors = {
    background: isDark ? "#000" : "#fff",
    card: isDark ? "#1c1c1e" : "#f9f9f9",
    text: isDark ? "#fff" : "#000",
    border: isDark ? "#333" : "#ddd",
    primary: "#4A6CF7",
    link: isDark ? "#90caf9" : "blue",
  };
  const islogin = useCallback(async () => {
    const [isLoginStr, storedUsername] = await Promise.all([
      SecureStore.getItemAsync("isLogin"),
      SecureStore.getItemAsync("username"),
    ]);
    setStoredIsLogin(isLoginStr === "true");
    setUsername(storedUsername ?? undefined);
  }, []);

  useEffect(() => { islogin(); }, [islogin]);

  useEffect(() => {
    setCursor(undefined);
    setCurrentPage(1);
    setPageCursors(new Map());
    setItems([]);
  }, [selectedProvince, selectedCity]);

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

  const load = useCallback(
    async (pageNum: number, reset = false) => {
      if (loadingRef.current) return;
      loadingRef.current = true;
      setLoading(true);

      try {
        // 서버 측 지역 필터링 사용
        const province = selectedProvince === "전체" ? undefined : selectedProvince;
        const city = selectedCity === "전체" ? undefined : selectedCity;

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
          city
        });

        if (reset || pageNum === 1) {
          setItems(fetchedItems);
          setPageCursors(new Map());
          if (next_cursor) {
            setPageCursors(new Map([[1, next_cursor]]));
          }
        } else {
          // 기존 아이템에 추가
          setItems((prev) => [...prev, ...fetchedItems]);
          if (next_cursor) {
            setPageCursors((prev) => new Map(prev).set(pageNum, next_cursor));
          }
        }
        setCursor(next_cursor);
      } finally {
        loadingRef.current = false;
        setLoading(false);
      }
    },
    [selectedProvince, selectedCity, username, pageCursors]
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
    return (items || [])
      .filter((p) =>
        isBiz ? (p.business_lat && p.business_lng) : (p.workplace_lat && p.workplace_lng)
      )
      .map((p) => ({
        id: String(p.id),
        lat: (isBiz ? p.business_lat : p.workplace_lat)!,
        lng: (isBiz ? p.business_lng : p.workplace_lng)!,
        title: p.title,
        desc: (isBiz ? p.business_address : p.workplace_address) ?? "",
      }));
  }, [items, mapMarkerMode]);

  const mapSelectedPost = useMemo(() => {
    if (!mapSelectedPostId) return null;
    return (items || []).find((p) => String(p.id) === mapSelectedPostId) ?? null;
  }, [items, mapSelectedPostId]);

  const renderListCard = useCallback((post: Post) => {
    if (post.card_type === 3) return <PostCard3 post={post} />;
    if (post.card_type === 2) return <PostCard2 post={post} />;
    return <PostCard post={post} />;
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

  const regionLabel =
    convertRegionName(selectedProvince) === "전체"
      ? "전국"
      : selectedCity === "전체"
        ? selectedProvince
        : `${convertRegionName(selectedProvince)} ${selectedCity}`;

  // 전국검색(전체)일 때 상단 띠 위에 흐르는 텍스트(마퀴) 노출
  useEffect(() => {
    if (!isNationwide) return;
    if (marqueeSeqW <= 0) return;

    // 끊김 없는 연속 마퀴:
    // 같은 텍스트 시퀀스를 2개 붙여놓고, 0 -> -seqW 만큼만 이동 후 0으로 즉시 리셋
    marqueeX.setValue(0);
    const distance = marqueeSeqW;
    const duration = Math.max(5000, Math.floor(distance * 18)); // 대략 55px/s 수준

    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(marqueeX, {
          toValue: -marqueeSeqW,
          duration,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
        Animated.timing(marqueeX, {
          toValue: 0,
          duration: 0,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
      ])
    );

    anim.start();
    return () => {
      anim.stop();
    };
  }, [isNationwide, marqueeSeqW, marqueeX]);

  const nationwideMarqueeText = useMemo(() => {
    // 여러 문구가 이어서 흐르도록 구성 (필요하면 여기 문구만 추가/수정)
    const messages = [
      "분양프로 추천인가입 1000점 지급 출석체크 시 매일 200점 지급",
    ];
    const sep = "     ·     ";
    // 시퀀스 자체를 충분히 길게 (측정 폭이 화면보다 작을 때 빈 구간 방지)
    return `${messages.join(sep)}${sep}${messages.join(sep)}`;
  }, []);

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

      {/* 지역검색: 기존 파란 띠 유지 */}
      {selectedProvince !== "전체" && (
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
              dispatch(setProvince("전체"));
              dispatch(setCity("전체"));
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
          {/* 마퀴 영역 */}
          <View
            onLayout={(e) => setMarqueeAreaW(Math.floor(e.nativeEvent.layout.width))}
            style={{
              height: 18,
              overflow: "hidden",
              justifyContent: "center",
            }}
          >
            <Animated.View
              style={{
                transform: [{ translateX: marqueeX }],
              }}
            >
              <View style={{ flexDirection: "row", alignItems: "center" }}>
                <Text
                  onLayout={(e) => {
                    const w = Math.ceil(e.nativeEvent.layout.width);
                    // 0/1px 튐 방지 + 불필요한 setState 방지
                    if (w > 0 && Math.abs(w - marqueeSeqW) > 1) setMarqueeSeqW(w);
                  }}
                  style={{
                    fontSize: 13,
                    fontWeight: "900",
                    color: "#FFFFFF",
                    includeFontPadding: false,
                    flexShrink: 0, // 말줄임(...) 대신 자연스럽게 흘러가게
                  }}
                  numberOfLines={1}
                  ellipsizeMode="clip"
                >
                  {nationwideMarqueeText}
                </Text>
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: "900",
                    color: "#FFFFFF",
                    includeFontPadding: false,
                    flexShrink: 0,
                  }}
                  numberOfLines={1}
                  ellipsizeMode="clip"
                >
                  {nationwideMarqueeText}
                </Text>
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
                backgroundColor: "white",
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
                분양프로 무료 구인등록 <Text style={{ color: "red" }}>이벤트</Text>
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


            <View
              style={{
                top: 0,
                left: 0,
                right: 0,
                height: 70,
                backgroundColor: "white",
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
                분양프로 공유하기 추천 <Text style={{ color: "red" }}>이벤트</Text>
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
            </View>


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
              clientId={KAKAO_MAP_JS_KEY}
              markers={mapMarkers}
              onSelectMarker={(id) => {
                setMapSelectedPostId(id);
              }}
              onMapStateChange={onMapStateChange}
              getRestoreViewState={getRestoreViewState}
            />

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

              <View style={{ width: 1, backgroundColor: "#E5E7EB" }} />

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
            </View>

            {/* 마커 선택 시: 목록 카드 프리뷰 */}
            {mapSelectedPost ? (
              <View
                pointerEvents="box-none"
                style={{
                  position: "absolute",
                  left: 10,
                  right: 10,
                  bottom: 0,
                }}
              >
                <View
                  style={{
                    backgroundColor: "white",
                    borderRadius: 12,
                    overflow: "hidden",
                    borderWidth: 1,
                    borderColor: "#e5e5e5",
                  }}
                >
                  {/* 목록과 동일한 카드 렌더(선택하면 상세로 이동) */}
                  {renderListCard(mapSelectedPost)}
                </View>
                <Pressable
                  onPress={() => setMapSelectedPostId(null)}
                  style={{ alignSelf: "flex-end", marginTop: 8, padding: 6 }}
                >
                  <Text style={{ color: "#007aff", fontWeight: "700" }}>카드 닫기</Text>
                </Pressable>
              </View>
            ) : null}
          </View>
        </View>
      ) : null}

      <BottomBar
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