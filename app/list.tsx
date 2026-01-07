// app/list.tsx
import type { RootState } from "@/store";
import { setCity, setProvince } from "@/store/regionSlice";
import { useFocusEffect } from "@react-navigation/native";
import { router } from "expo-router";
import * as SecureStore from "expo-secure-store";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Alert, Animated, BackHandler, FlatList, Modal, Pressable, RefreshControl, Text, ToastAndroid, TouchableOpacity, useColorScheme, View } from "react-native";
import { useDispatch, useSelector } from "react-redux";
import ScrollNavigator from "../components/ScrollNavigator";
import BottomBar from "../components/ui/BottomBar";
import NewsPreviewSection from "../components/ui/newspreview";
import PointEventModal from "../components/ui/PointEventModal";
import PostCard from "../components/ui/postcard";
import PostCard2 from "../components/ui/postcard2";
import PostCard3 from "../components/ui/postcard3";
import { Posts, type Post } from "../lib/api";

const PAGE_SIZE = 100;

const normalizeCity = (v?: string) =>
  v?.replace(/시|군|구/g, "");

export default function Postlist() {
  const dispatch = useDispatch();
  const [exitConfirmVisible, setExitConfirmVisible] = useState(false);
  const [contentHeight, setContentHeight] = useState(1);
  const [layoutHeight, setLayoutHeight] = useState(1);
  const [storedIsLogin, setStoredIsLogin] = useState<boolean>(false);
  const [username, setUsername] = useState<string | undefined>(undefined);
  const [items, setItems] = useState<Post[]>([]);
  const [cursor, setCursor] = useState<string | undefined>();
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const loadingRef = useRef(false);
  const scheme = useColorScheme();
  const isDark = scheme === "dark";
  const { selectedProvince, selectedCity } = useSelector(
    (s: RootState) => s.region
  );
  const BOTTOM_BAR_HEIGHT = 61;
  const [currentPage, setCurrentPage] = useState(1);
  const scrollY = useRef(new Animated.Value(0)).current;
  const listRef = useRef<FlatList>(null);
  const lastBackPressed = useRef<number>(0);
  const [pointEventModalVisible, setPointEventModalVisible] = useState(false);
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener("hardwareBackPress", () => {
        const now = Date.now();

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
    }, [])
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
  }, [selectedProvince, selectedCity]);

  // 팝업 표시 여부 확인 (화면 진입 시)
  useFocusEffect(
    useCallback(() => {
      const checkAndShowPopup = async () => {
        try {
          const today = new Date().toISOString().split("T")[0]; // YYYY-MM-DD 형식
          const dontShowDate = await SecureStore.getItemAsync("pointEventDontShowDate");
          
          if (dontShowDate !== today) {
            setPointEventModalVisible(true);
          }
        } catch (e) {
          console.warn("팝업 표시 확인 오류:", e);
        }
      };
      
      checkAndShowPopup();
    }, [])
  );

  const handleDontShowToday = async () => {
    try {
      const today = new Date().toISOString().split("T")[0];
      await SecureStore.setItemAsync("pointEventDontShowDate", today);
    } catch (e) {
      console.warn("팝업 숨김 설정 오류:", e);
    }
  };

  const load = useCallback(
    async (reset = false) => {
      if (loadingRef.current) return;
      loadingRef.current = true;

      const { items: fetchedItems = [], next_cursor } = await Posts.list(
        reset
          ? { username, status: "published" }
          : { username, cursor, status: "published" }
      );

      const filteredItems = fetchedItems.filter((p) => {
        if (selectedProvince === "전체") return true;
        if (p.province !== selectedProvince) return false;
        if (selectedCity === "전체") return true;
        return normalizeCity(p.city) === normalizeCity(selectedCity);
      });

      setItems((prev) => (reset ? filteredItems : [...prev, ...filteredItems]));
      setCursor(next_cursor);
      loadingRef.current = false;
    },
    [cursor, selectedProvince, selectedCity, username]
  );

  useFocusEffect(
    useCallback(() => {
      (async () => {
        setRefreshing(true);
        await load(true);
        setRefreshing(false);
      })();
    }, [load])
  );

  const { type1Items, type2Items, type3Items } = useMemo(() => {
    if (!items || items.length === 0) {
      return { type1Items: [] as Post[], type2Items: [] as Post[], type3Items: [] as Post[] };
    }
    return {
      type1Items: items.filter((p) => p.card_type === 1),
      type2Items: items.filter((p) => p.card_type === 2),
      type3Items: items.filter((p) => p.card_type === 3)
    };
  }, [items]);

  const orderedItems = [...type1Items, ...type2Items, ...type3Items];

  const totalPages = Math.max(1, Math.ceil(orderedItems.length / PAGE_SIZE));

  const regionLabel =
    convertRegionName(selectedProvince) === "전체"
      ? "전국"
      : selectedCity === "전체"
        ? selectedProvince
        : `${convertRegionName(selectedProvince)} ${selectedCity}`;

  const paginatedItems = useMemo(() => {
    const startIndex = (currentPage - 1) * PAGE_SIZE;
    const endIndex = startIndex + PAGE_SIZE;
    return orderedItems.slice(startIndex, endIndex);
  }, [orderedItems, currentPage]);

  const startPage = Math.floor((currentPage - 1) / 5) * 5 + 1;
  const endPage = Math.min(startPage + 4, totalPages);
  const pageNumbers = [];
  for (let p = startPage; p <= endPage; p++) {
    pageNumbers.push(p);
  }

  const getMetrics = useCallback(() => ({
    contentHeight,
    layoutHeight,
  }), [contentHeight, layoutHeight]);

  return (
    <View style={{ flex: 1 }}>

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
          <Text style={{ fontSize: 13, color: "#FFFFFF" /* ✅ 흰색 */ }}>
            <Text style={{ fontWeight: "800", color: "#FFFFFF" }}>
              '{regionLabel}'
            </Text>
            {" 검색중 입니다."}
          </Text>

          <Pressable
            onPress={() => {
              dispatch(setProvince("전체"));
              dispatch(setCity("전체"));
            }}
          >
            <Text
              style={{
                fontSize: 13,
                color: "#FF7A00", // ✅ 주황
                fontWeight: "800",
              }}
            >
              전체지역 보기
            </Text>
          </Pressable>
        </View>
      )}

      <FlatList
        onContentSizeChange={(_, h) => {
          setContentHeight(h);
        }}

        onLayout={(e) => {
          setLayoutHeight(e.nativeEvent.layout.height - BOTTOM_BAR_HEIGHT);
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
              {item.card_type === 3 ? (
                <PostCard3 post={item} />
              ) : item.card_type === 2 ? (
                <PostCard2 post={item} />
              ) : (
                <PostCard post={item} />
              )}
            </GuardedTouch>
          </View>
        )}

        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={async () => {
              setCursor(undefined);
              setRefreshing(true);
              await load(true);
              setRefreshing(false);

            }}
          />
        }
        onEndReachedThreshold={0.3}
        onEndReached={async () => {
          if (!cursor || loadingMore) return;
          setLoadingMore(true);
          await load(false);
          setLoadingMore(false);
        }}
        ListFooterComponent={
          totalPages > 1 ? (
            <View
              style={{
                paddingVertical: 10,
                justifyContent: "center",
                alignItems: "center",
              }}
            >
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {startPage > 1 && (
                  <TouchableOpacity
                    onPress={() => setCurrentPage(startPage - 1)}
                    style={{
                      paddingHorizontal: 8,
                      paddingVertical: 4,
                      marginHorizontal: 2,
                      borderRadius: 6,
                      borderWidth: 1,
                      borderColor: "black",
                      backgroundColor: "white",
                    }}
                  >
                    <Text style={{ fontSize: 16 }}>{"<"}</Text>
                  </TouchableOpacity>
                )}

                {pageNumbers.map((p) => (
                  <TouchableOpacity
                    key={p}
                    onPress={() => setCurrentPage(p)}
                    style={{
                      paddingHorizontal: 10,
                      paddingVertical: 6,
                      marginHorizontal: 2,
                      borderRadius: 6,
                      borderWidth: 1,
                      borderColor: "black",
                      backgroundColor:
                        p === currentPage ? "#4A6CF7" : "white",
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 16,
                        color: p === currentPage ? "white" : "black",
                      }}
                    >
                      {p}
                    </Text>
                  </TouchableOpacity>
                ))}

                {endPage < totalPages && (
                  <TouchableOpacity
                    onPress={() => setCurrentPage(endPage + 1)}
                    style={{
                      paddingHorizontal: 8,
                      paddingVertical: 4,
                      marginHorizontal: 2,
                      borderRadius: 6,
                      borderWidth: 1,
                      borderColor: "black",
                      backgroundColor: "white",
                    }}
                  >
                    <Text style={{ fontSize: 16 }}>{">"}</Text>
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
            offset: Math.max(
              contentHeight - layoutHeight,
              0
            ),
            animated: true,
          })
        }
        bottomOffset={BOTTOM_BAR_HEIGHT+0}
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
      />

      <BottomBar />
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