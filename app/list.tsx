// app/list.tsx
import type { RootState } from "@/store";
import { useFocusEffect } from "@react-navigation/native";
import * as SecureStore from "expo-secure-store";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Alert, FlatList, Pressable, RefreshControl, Text, TouchableOpacity, View } from "react-native";
import { useSelector } from "react-redux";
import BottomBar from "../components/ui/BottomBar";
import NewsPreviewSection from "../components/ui/newspreview";
import PostCard from "../components/ui/postcard";
import PostCard2 from "../components/ui/postcard2";
import PostCard3 from "../components/ui/postcard3";
import { Posts, type Post } from "../lib/api";
const PAGE_SIZE = 100;

const normalizeCity = (v?: string) =>
  v?.replace(/시|군|구/g, "");

export default function Postlist() {
  const [storedIsLogin, setStoredIsLogin] = useState<boolean>(false);
  const [username, setUsername] = useState<string | undefined>(undefined);
  const [items, setItems] = useState<Post[]>([]);
  const [cursor, setCursor] = useState<string | undefined>();
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const loadingRef = useRef(false);
  const { selectedProvince, selectedCity } = useSelector(
    (s: RootState) => s.region
  );

  const [currentPage, setCurrentPage] = useState(1);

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


  const paginatedItems = useMemo(() => {
    const startIndex = (currentPage - 1) * PAGE_SIZE;
    const endIndex = startIndex + PAGE_SIZE;
    return orderedItems.slice(startIndex, endIndex);
  }, [orderedItems, currentPage]);

  // ★ 페이지 번호 묶음(5개씩) 계산: [1 2 3 4 5] / [6 7 8 9 10] 이런 식
  const startPage = Math.floor((currentPage - 1) / 5) * 5 + 1;
  const endPage = Math.min(startPage + 4, totalPages);
  const pageNumbers = [];
  for (let p = startPage; p <= endPage; p++) {
    pageNumbers.push(p);
  }


  return (
    <View style={{ flex: 1 }}>

      <FlatList
        style={{ flex: 1, backgroundColor: "#E5C196", paddingHorizontal: 10, paddingTop: 3 }}
        data={paginatedItems}
        keyExtractor={(p) => String(p.id)}

        ListHeaderComponent={
          <View>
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
              <Text style={{
                color: "black", fontSize: 25, textAlign: "center", fontFamily: "PlusFont1", marginTop: -8,
              }}>
                분양프로 글 올리기
              </Text>
              <Text style={{
                color: "black", fontSize: 25, textAlign: "center", fontFamily: "PlusFont1", marginTop: -20,
              }}>
                포인트 적립 1000점
              </Text>

            </View>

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
              <Text style={{
                color: "black", fontSize: 25, textAlign: "center", fontFamily: "PlusFont1", marginTop: -8,
              }}>
                분양프로 공유
              </Text>
              <Text style={{

                color: "black", fontSize: 25, textAlign: "center", fontFamily: "PlusFont1", marginTop: -20,
              }}>
                포인트 적립 1000점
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
                        p === currentPage ? "black" : "white",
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