// app/list4.tsx
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Dimensions,
  FlatList,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Posts, type Post } from "../lib/api";

const { width } = Dimensions.get("window");

const MAIN_CATEGORIES = ["광고", "인테리어", "대출"] as const;
const SPECIAL_CATEGORIES = ["광고하기"] as const;

type MainCategory = (typeof MAIN_CATEGORIES)[number];
type SpecialCategory = (typeof SPECIAL_CATEGORIES)[number];
type Category = MainCategory | SpecialCategory;
const CATEGORIES: Category[] = [...MAIN_CATEGORIES, ...SPECIAL_CATEGORIES];

function mapJobToCategory(job?: string | null): MainCategory {
  if (MAIN_CATEGORIES.includes(job as MainCategory)) {
    return job as MainCategory;
  }
  return "광고";
}
export default function AdScreen() {
  const [activeCategory, setActiveCategory] = useState<MainCategory>("광고");
  const [items, setItems] = useState<Post[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);

        const { items } = await Posts.listByType(4, {
          status: "published",
          limit: 50,
        });

        setItems(items);

      } catch (e) {
        console.log(e);
      } finally {
        setLoading(false);
      }
    })();
  }, []);


  const filteredItems = items.filter(
    (p) => mapJobToCategory(p.job_industry) === activeCategory
  );


  const bannerItems = items.filter(
    (p) =>
      p.image_url &&
      mapJobToCategory(p.job_industry) === activeCategory
  );

  const handleChangeCategory = (c: Category) => {
    if (c === "광고하기") {
      router.push("/write4");
      return;
    }
    setActiveCategory(c as MainCategory);
  };
  interface CategoryTabsProps {
    active: Category;
    onChange: (c: Category) => void;
  }

  function CategoryTabs({ active, onChange }: CategoryTabsProps) {
    return (
      <View style={styles.tabsWrapper}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {CATEGORIES.map((c) => {
            const isActive = c === active;
             const isSpecial = c === "광고하기";
          return (
            <TouchableOpacity
              key={c}
              onPress={() => onChange(c)}
              style={[
                styles.tabItem,
                isActive && !isSpecial && styles.tabItemActive,
                isSpecial && styles.specialTabItem,          // ⬅ 광고하기 전용 스타일
              ]}
            >
              <Text
                style={[
                  styles.tabText,
                  isActive && !isSpecial && styles.tabTextActive,
                  isSpecial && styles.specialTabText,        // ⬅ 광고하기 텍스트 스타일
                ]}
              >
                {c}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
  }
  return (
    <View style={styles.container}>
      <CategoryTabs
        active={activeCategory}              // 광고 / 인테리어 / 대출 중 하나
        onChange={handleChangeCategory}
      />

      {/* [AD] 안내 배너 */}
      <View style={styles.noticeBar}>
        <Text style={styles.noticePrefix}>[안내]</Text>
        <Text style={styles.noticePrefix} numberOfLines={1}>
          작성을 누르면 광고글 작성 페이지로 넘어갑니다.
        </Text>
      </View>

      {/* 스크롤 전체 영역 */}
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{ paddingBottom: 24 }}
      >


        {/* 광고 카드 리스트 */}
        {loading && items.length === 0 ? (
          <ActivityIndicator style={{ marginTop: 20 }} />
        ) : (
          <FlatList
            data={filteredItems}
            keyExtractor={(item) => String(item.id)}
            scrollEnabled={false}
            renderItem={({ item }) => <AdCard item={item} />}
          />
        )}
      </ScrollView>
    </View>
  );
}

interface CategoryTabsProps {
  active: Category;
  onChange: (c: Category) => void;
}

function CategoryTabs({ active, onChange }: CategoryTabsProps) {
  return (
    <View style={styles.tabsWrapper}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {CATEGORIES.map((c) => {
          const isActive = c === active;
          return (
            <TouchableOpacity
              key={c}
              onPress={() => onChange(c)}
              style={[styles.tabItem, isActive && styles.tabItemActive]}
            >
              <Text
                style={[styles.tabText, isActive && styles.tabTextActive]}
              >
                {c}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
}

interface BannerCarouselProps {
  items: Post[];
}

function BannerCarousel({ items }: BannerCarouselProps) {
  return (
    <ScrollView
      horizontal
      pagingEnabled
      showsHorizontalScrollIndicator={false}
      style={styles.bannerScroll}
    >
      {items.map((item) => {
        const source = item.image_url
          ? { uri: item.image_url }
          : undefined
        return (
          <TouchableOpacity
            key={item.id}
            style={styles.bannerSlide}
            onPress={() =>
              router.push({
                pathname: "/[id]",
                params: { id: String(item.id) },
              })
            }
          >
            <Image source={source} style={styles.bannerImage} />
            {/* 오른쪽 상단 모서리 북마크/즐겨찾기 아이콘 자리 */}
            <View style={styles.bannerBookmark}>
              <Text style={{ color: "white", fontSize: 18 }}>♥</Text>
            </View>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

interface AdCardProps {
  item: Post;
}

function AdCard({ item }: AdCardProps) {
  const source = item.image_url
    ? { uri: item.image_url }
    : require("../assets/images/brend1.png");

  const tags: string[] = [];
  if (item.job_industry) tags.push(item.job_industry);
  if (item.province && item.city) tags.push(`${item.province} ${item.city}`);
  if (item.highlight_content) tags.push("현장 한마디");

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={() =>
        router.push({
          pathname: "/[id]",
          params: { id: String(item.id) },
        })
      }
      activeOpacity={0.9}
    >
      {/* 카드 상단 이미지 영역 */}
      <Image source={source} style={styles.cardImage} />

      {/* 카드 텍스트 영역 */}
      <View style={styles.cardContent}>
        {item.company_agency && (
          <Text style={styles.cardAgency}>{item.company_agency}</Text>
        )}
        <Text style={styles.cardTitle}>{item.title}</Text>
        <Text style={styles.cardDescription} numberOfLines={2}>
          {item.highlight_content || item.content}
        </Text>

        {/* 태그 버튼들 */}
        {tags.length > 0 && (
          <View style={styles.tagRow}>
            {tags.map((tag) => (
              <View key={tag} style={styles.tagChip}>
                <Text style={styles.tagText}>{tag}</Text>
              </View>
            ))}
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}

/* ───────────────────────── 스타일 ───────────────────────── */

const PRIMARY = "#0099FF";

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F4F5F7",
  },

  /* 탭 */
  tabsWrapper: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#E1E4EA",
    backgroundColor: "white",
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
    marginBottom: 4,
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
  specialTabItem: {
  backgroundColor: PRIMARY,
  paddingHorizontal: 18,
  paddingVertical: 10,
  borderRadius: 999,
  marginLeft: 6,
  shadowColor: "#000",
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 0.12,
  shadowRadius: 4,
  elevation: 3,
},
  specialTabText: {
    color: "white",
    fontWeight: "700",
  },
});
