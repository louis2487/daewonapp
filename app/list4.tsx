// app/list4.tsx
import { router } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    Animated,
    Dimensions,
    FlatList,
    Image,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { PanGestureHandler, State, type PanGestureHandlerStateChangeEvent } from "react-native-gesture-handler";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import ScrollNavigator from "../components/ScrollNavigator";
import { Posts, type Post } from "../lib/api";
import { getSession } from "../utils/session";

const { width } = Dimensions.get("window");

const MAIN_CATEGORIES = ["광고", "대출", "급매물","중고장터"] as const;
const SPECIAL_CATEGORY = "광고하기";

type MainCategory = (typeof MAIN_CATEGORIES)[number];
type SpecialCategory = (typeof SPECIAL_CATEGORY)[number];
type Category = MainCategory | SpecialCategory;

function mapJobToCategory(job?: string | null): MainCategory {
  if (MAIN_CATEGORIES.includes(job as MainCategory)) {
    return job as MainCategory;
  }
  return "광고";
}
export default function AdScreen() {
  const [isLogin, setIsLogin] = useState(false);
  const [username, setUsername] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState<MainCategory>("광고");
  const [items, setItems] = useState<Post[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [cursor, setCursor] = useState<string | undefined>(undefined);
  const loadingMoreRef = useRef(false);
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<Animated.ScrollView | null>(null);
  const scrollY = useRef(new Animated.Value(0)).current;
  const [contentHeight, setContentHeight] = useState(1);
  const [layoutHeight, setLayoutHeight] = useState(1);
  const getMetrics = useCallback(
    () => ({ contentHeight, layoutHeight }),
    [contentHeight, layoutHeight]
  );

  useEffect(() => {
    (async () => {
      const s = await getSession();
      setIsLogin(s.isLogin);
      setUsername(s.username);
    })();

    (async () => {
      try {
        setLoading(true);
        const res = await Posts.listByType(4, {
          status: "published",
          limit: 100,
        });
        setItems(res.items ?? []);
        setCursor(res.next_cursor || undefined);
        setHasMore(Boolean(res.next_cursor));
      } catch (e) {
        console.log(e);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const loadMore = useCallback(async () => {
    if (!hasMore) return;
    if (!cursor) return;
    if (loadingMoreRef.current) return;
    loadingMoreRef.current = true;
    setLoadingMore(true);
    try {
      const currentCursor = cursor;
      const res = await Posts.listByType(4, {
        status: "published",
        limit: 100,
        cursor: currentCursor,
      });
      const nextItems = res.items ?? [];
      setItems((prev) => {
        const byId = new Map<number, Post>();
        [...prev, ...nextItems].forEach((p) => byId.set(p.id, p));
        return Array.from(byId.values());
      });
      // 더 이상 가져올 데이터가 없거나(빈 배열),
      // cursor가 갱신되지 않으면(무한 호출 방지) 더보기 종료
      const nextCursor = res.next_cursor || undefined;
      if (!nextCursor || nextItems.length === 0 || nextCursor === currentCursor) {
        setCursor(undefined);
        setHasMore(false);
      } else {
        setCursor(nextCursor);
        setHasMore(true);
      }
    } catch (e) {
      console.log(e);
    } finally {
      loadingMoreRef.current = false;
      setLoadingMore(false);
    }
  }, [cursor, hasMore]);


  const filteredItems = items.filter(
    (p) => mapJobToCategory(p.job_industry) === activeCategory
  );

  // 광고글(post_type=4): 1유형-2유형 경계선 + 유형별 정렬
  const orderedFilteredItems = React.useMemo(() => {
    const type1 = filteredItems.filter((p) => p.card_type === 1);
    const type2 = filteredItems.filter((p) => p.card_type === 2);
    const type3 = filteredItems.filter((p) => p.card_type === 3);
    return [...type1, ...type2, ...type3];
  }, [filteredItems]);
  const firstType2Index = React.useMemo(() => {
    for (let i = 0; i < orderedFilteredItems.length; i++) {
      if (orderedFilteredItems[i]?.card_type === 2) return i;
    }
    return -1;
  }, [orderedFilteredItems]);
  const hasType1 = React.useMemo(
    () => orderedFilteredItems.some((p) => p.card_type === 1),
    [orderedFilteredItems]
  );
  const hasType2 = firstType2Index >= 0;

  const handleChangeCategory = (c: Category) => {
    if (c === "광고하기") {
      if (!isLogin || !username) {
        Alert.alert("알림", "로그인이 필요합니다.");
        return;
      }
      router.push("/write4");
    }
    setActiveCategory(c as MainCategory);
  };

  const handleSwipeCategory = useCallback(
    (e: PanGestureHandlerStateChangeEvent) => {
      if (e.nativeEvent.state !== State.END) return;
      const { translationX, translationY } = e.nativeEvent;

      // 세로 스크롤 제스처는 무시
      // - 너무 큰 임계값이면 스와이프가 "안 먹는" 느낌이 나서 감도를 조금 더 민감하게 조정
      const MIN_SWIPE_X = 38; // px
      const HORIZONTAL_DOMINANCE_RATIO = 1.05; // x가 y보다 충분히 커야 스와이프로 판정
      if (Math.abs(translationX) < MIN_SWIPE_X) return;
      if (Math.abs(translationX) < Math.abs(translationY) * HORIZONTAL_DOMINANCE_RATIO) return;

      const idx = MAIN_CATEGORIES.indexOf(activeCategory);
      if (idx < 0) return;

      // 왼쪽으로 스와이프: 다음 카테고리
      if (translationX < 0) {
        if (idx < MAIN_CATEGORIES.length - 1) {
          setActiveCategory(MAIN_CATEGORIES[idx + 1]);
          scrollRef.current?.scrollTo?.({ y: 0, animated: true });
        }
        return;
      }

      // 오른쪽으로 스와이프: 이전 카테고리
      if (idx > 0) {
        setActiveCategory(MAIN_CATEGORIES[idx - 1]);
        scrollRef.current?.scrollTo?.({ y: 0, animated: true });
      }
    },
    [activeCategory]
  );
  interface CategoryTabsProps {
    active: Category;
    onChange: (c: Category) => void;
  }

  function CategoryTabs({ active, onChange }: CategoryTabsProps) {
    return (
      <View style={styles.tabsWrapper}>
        <View style={styles.tabsRow}>
            {MAIN_CATEGORIES.map((c) => {
              const isActive = c === active;
              return (
                <TouchableOpacity
                  key={c}
                  style={[styles.mainTab, isActive && styles.mainTabActive]}
                  onPress={() => onChange(c)}
                >
                  <Text style={[styles.mainTabText, isActive && styles.mainTabTextActive]}>
                    {c}
                  </Text>
                </TouchableOpacity>
              );
            })}

          {/* 광고등록 버튼 */}
          <TouchableOpacity
            style={styles.specialTabItem}
            onPress={() => onChange(SPECIAL_CATEGORY)}
          >
            <Text style={{
              color: "#FF8A3D",
              fontWeight: "bold",
              fontSize: 16,
            }}>
              글작성
            </Text>
          </TouchableOpacity>

        </View>
      </View>
    );
  }
  return (
    <View style={styles.container}>
      <CategoryTabs
        active={activeCategory}              // 광고 / 인테리어 / 대출 중 하나
        onChange={handleChangeCategory}
      />


      {/* 스크롤 전체 영역 */}
      <PanGestureHandler
        onHandlerStateChange={handleSwipeCategory}
        // 가로 이동은 더 민감하게(작은 슬라이딩에도 반응),
        // 세로 스크롤은 쉽게 넘겨주기(스크롤과 충돌 최소화)
        activeOffsetX={[-10, 10]}
        failOffsetY={[-12, 12]}
      >
        <Animated.View style={styles.scroll}>
          <Animated.ScrollView
            contentContainerStyle={{ paddingBottom: 24 }}
            showsVerticalScrollIndicator={false}
            ref={scrollRef}
            onContentSizeChange={(_, h) => setContentHeight(h)}
            onLayout={(e) => setLayoutHeight(e.nativeEvent.layout.height)}
            onScroll={Animated.event(
              [{ nativeEvent: { contentOffset: { y: scrollY } } }],
              {
                useNativeDriver: false,
                listener: (e: any) => {
                  const y = Number(e?.nativeEvent?.contentOffset?.y ?? 0);
                  const threshold = 220;
                  if (hasMore && !loadingMoreRef.current && y + layoutHeight >= contentHeight - threshold) {
                    loadMore();
                  }
                },
              }
            )}
            scrollEventThrottle={16}
          >


            {/* 광고 카드 리스트 */}
            {loading && items.length === 0 ? (
              <ActivityIndicator style={{ marginTop: 20 }} />
            ) : (
              <FlatList
                data={orderedFilteredItems}
                keyExtractor={(item) => String(item.id)}
                scrollEnabled={false}
                renderItem={({ item, index }) => (
                  <View>
                    {hasType1 && hasType2 && index === firstType2Index ? (
                      <View
                        style={{
                          height: 2,
                          backgroundColor: "#000",
                          marginHorizontal: 10,
                          marginTop: 10,
                          marginBottom: -4,
                          borderRadius: 2,
                        }}
                      />
                    ) : null}

                    {item.card_type === 3 ? (
                      <AdCardTitleOnly item={item} />
                    ) : (
                      <AdCardSlim item={item} />
                    )}
                  </View>
                )}
                ListFooterComponent={
                  loadingMore ? (
                    <View style={{ paddingVertical: 16 }}>
                      <ActivityIndicator />
                    </View>
                  ) : null
                }
              />
            )}
          </Animated.ScrollView>
        </Animated.View>
      </PanGestureHandler>

      {/* 커스텀 스크롤(우측 스크롤바 + 상/하 이동 버튼) */}
      <ScrollNavigator
        scrollY={scrollY}
        getMetrics={getMetrics}
        rightOffset={0}
        onTop={() => scrollRef.current?.scrollTo({ y: 0, animated: true })}
        onBottom={() =>
          scrollRef.current?.scrollTo({
            y: Math.max(contentHeight - layoutHeight, 0),
            animated: true,
          })
        }
        bottomOffset={insets.bottom + 8}
        topOffset={0}
        trackOpacity={0.22}
        thumbOpacity={0.9}
        thumbColor="#FF0000"
        barWidth={4}
      />
    </View>
  );
}

function AdCardTitleOnly({ item }: AdCardProps) {
  return (
    <TouchableOpacity
      style={styles.cardTitleOnly}
      onPress={() =>
        router.push({
          pathname: "/[id]",
          params: { id: String(item.id) },
        })
      }
      activeOpacity={0.9}
    >
      <Text style={styles.cardTitleOnlyText} numberOfLines={1}>
        {item.title}
      </Text>
    </TouchableOpacity>
  );
}

interface AdCardProps {
  item: Post;
}

function AdCardSlim({ item }: AdCardProps) {
  const source = item.image_url
    ? { uri: item.image_url }
    : require("../assets/images/brend1.png");

  const tags: string[] = [];
  if (item.job_industry) tags.push(item.job_industry);
  if (item.province && item.city) tags.push(`${item.province} ${item.city}`);
  if (item.highlight_content) tags.push("현장 한마디");

  return (
    <TouchableOpacity
      style={styles.cardSlim}
      onPress={() =>
        router.push({
          pathname: "/[id]",
          params: { id: String(item.id) },
        })
      }
      activeOpacity={0.9}
    >
      <Image source={source} style={styles.cardSlimImage} />

      <View style={styles.cardSlimContent}>

        <Text style={styles.cardTitle} numberOfLines={1}>
          {item.title}
        </Text>



      </View>
    </TouchableOpacity>
  );
}

/* ───────────────────────── 스타일 ───────────────────────── */

const PRIMARY = "#0099FF";

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#E5C196",
  },

  cardSlim: {
    marginTop: 14,
    marginHorizontal: 10,
    backgroundColor: "white",
    borderWidth: 1,
    borderColor: "#000",
    borderRadius: 14,
    overflow: "hidden",
    elevation: 2,
  },
  cardSlimImage: {
    width: "100%",
    height: 200,   // 기존 200 → 약 70% (2/3 축소)
    backgroundColor: "#DDD",
  },
  cardSlimContent: {
    height: 52,              // ← 제목 영역 높이 (조절 가능)
    justifyContent: "center",// ← 수직 중앙
    paddingHorizontal: 12,
  },

  cardTitleOnly: {
    marginTop: 12,
    marginHorizontal: 10,
    paddingVertical: 18,
    paddingHorizontal: 14,
    backgroundColor: "white",
    borderWidth: 1,
    borderColor: "#000",
    borderRadius: 12,
    elevation: 1,
    justifyContent: "center",
  },
  cardTitleOnlyText: {
    fontSize: 17,
    fontWeight: "700",
    color: "#222",
  },

  tabItem: {
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  tabItemActive: {
    borderBottomWidth: 2,
    borderBottomColor: PRIMARY,
  },
  tabText: {
    fontSize: 15,
    color: "#666",
  },
  tabTextActive: {
    color: PRIMARY,
    fontWeight: "600",
  },

  /* 상단 AD 안내 바 */
  noticeBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: "#005AC1",
  },
  noticePrefix: {
    color: "white",
    fontWeight: "700",
    marginRight: 6,
  },
  noticeText: {
    color: "white",
    flex: 1,
    fontSize: 12,
  },

  scroll: {
    flex: 1,
  },

  /* 배너 캐러셀 */
  bannerScroll: {
    marginTop: 10,
  },
  bannerSlide: {
    width,
    paddingHorizontal: 10,
  },
  bannerImage: {
    width: "100%",
    height: 200,
    borderRadius: 12,
    backgroundColor: "#CCC",
  },
  bannerBookmark: {
    position: "absolute",
    top: 16,
    right: 20,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "rgba(0,0,0,0.4)",
    alignItems: "center",
    justifyContent: "center",
  },

  /* 카드 */
  card: {
    marginTop: 14,
    marginHorizontal: 10,
    backgroundColor: "white",
    borderWidth: 1,
    borderColor: "#000",
    borderRadius: 14,
    overflow: "hidden",
    elevation: 2,
  },
  cardImage: {
    width: "100%",
    height: 200,
    backgroundColor: "#DDD",
  },
  cardContent: {
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  cardAgency: {
    fontSize: 13,
    color: PRIMARY,
    marginBottom: 2,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: "#222",
  },
  cardDescription: {
    fontSize: 13,
    color: "#666",
    lineHeight: 18,
  },

  /* 태그 */
  tagRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginTop: 8,
    gap: 6,
  },
  tagChip: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: "#EEF4FF",
  },
  tagText: {
    fontSize: 11,
    color: "#3F5BD9",
  },
  tabsWrapper: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#E1E4EA",
    backgroundColor: "white",
    paddingVertical: 0,
  },

  tabsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-start",
    paddingHorizontal: 0,
  },

  mainTab: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
  },

  mainTabActive: {
    borderBottomWidth: 2,
    borderBottomColor: PRIMARY,
  },

  mainTabText: {
    fontSize: 15,
    color: "#666",
  },

  mainTabTextActive: {
    color: PRIMARY,
    fontWeight: "600",
  },

  /* 광고등록 버튼 */
  specialTabItem: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 10,
    elevation: 3,
  },
  specialTabText: {
    color: "#005AC1",
    fontWeight: "600",
    fontSize: 15,
  },
});
