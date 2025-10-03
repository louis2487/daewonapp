// app/list.tsx
import type { RootState } from "@/store";
import { useFocusEffect } from "@react-navigation/native";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Alert, FlatList, Pressable, RefreshControl, Text, View } from "react-native";
import { useSelector } from "react-redux";
import BottomBar from "../components/ui/BottomBar";
import PostCard from "../components/ui/postcard";
import PostCard2 from "../components/ui/postcard2";
import { Posts, type Post } from "../lib/api";

export default function Postlist() {
const token = useSelector((s: RootState) => (s as any).auth?.token);
const isLoggedIn = !!token;

  const [items, setItems] = useState<Post[]>([]);
  const [cursor, setCursor] = useState<string | undefined>();
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const loadingRef = useRef(false);

  const [selectedProvince, setSelectedProvince] = useState("전체");
  const provinceFromRedux = useSelector((s: RootState) => s.region.selectedProvince);

  useEffect(() => {
    setSelectedProvince(provinceFromRedux);
  }, [provinceFromRedux]);

  const load = useCallback(
    async (reset = false) => {
      if (loadingRef.current) return;
      loadingRef.current = true;

      const { items: fetchedItems = [], next_cursor } = await Posts.list(
        reset ? { status: "published" } : { cursor, status: "published" }
      );

      const filteredItems =
        selectedProvince === "전체"
          ? fetchedItems
          : fetchedItems.filter((p) => p.province === selectedProvince);

      setItems((prev) => (reset ? filteredItems : [...prev, ...filteredItems]));
      setCursor(next_cursor);
      loadingRef.current = false;
    },
    [cursor, selectedProvince]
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

  const { headData, tailData } = useMemo(() => {
    const LAST_N = 7;
    if (!items || items.length === 0) return { headData: [], tailData: [] as Post[] };
    const headLen = Math.max(0, items.length - LAST_N);
    return {
      headData: items.slice(0, headLen),
      tailData: items.slice(-LAST_N),
    };
  }, [items]);

  return (
    <View style={{ flex: 1 }}>

      <FlatList
        style={{ flex: 1, backgroundColor: "#D2B48C", paddingStart: 4, paddingEnd: 2, paddingTop: 3 }}
        data={headData}
        keyExtractor={(p) => String(p.id)}

        ListHeaderComponent={
          <View>
            <View
              style={{
                top: 0,
                left: 0,
                right: 0,
                height: 70,
                backgroundColor: "#fff",
                borderWidth: 1,
                borderColor: "black",
                zIndex: 20,
                justifyContent: "center",
                elevation: 4,
                shadowColor: "#000",
                borderRadius: 6,
                shadowOpacity: 0.2,
                marginBottom: 3,
                shadowRadius: 4,
              }}
            >
              <Text style={{ color: "black", fontSize: 20, fontWeight: "bold", textAlign: "center" }}>
                (주)대원파트너스
              </Text>
              <Text style={{ color: "black", fontSize: 18, fontWeight: "bold", textAlign: "center", marginTop:5 }}>
                대행문의
              </Text>
            </View>

            <View
              style={{
                top: 0,
                left: 0,
                right: 0,
                height: 70,
                backgroundColor: "#fff",
                borderWidth: 1,
                borderColor: "black",
                zIndex: 20,
                justifyContent: "center",
                elevation: 4,
                shadowColor: "#000",
                borderRadius: 6,
                shadowOpacity: 0.2,
                marginBottom: 3,
                shadowRadius: 4,
              }}
            >
              <Text style={{ color: "black", fontSize: 20, fontWeight: "bold", textAlign: "center" }}>
                문자프로 
              </Text>
              <Text style={{ color: "black", fontSize: 18, fontWeight: "bold", textAlign: "center", marginTop:5 }}>
                저렴한 대량문자
              </Text>
            </View>
          </View>
        }
        renderItem={({ item }) => (
          <View
            style={{
              backgroundColor: "#fff",
              borderRadius: 3,
              marginBottom: 4,
              padding: 1,
            }}
          ><GuardedTouch
              enabled={!isLoggedIn}
              onRequireLogin={() => {
                Alert.alert("에러", "로그인 해주세요.");
              }}
            >
            <PostCard post={item} /></GuardedTouch>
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
          <View style={{ paddingBottom: 3 }}>
            {tailData.map((item) => (
              <View
                key={String(item.id)}
                style={{
                  backgroundColor: "#fff",
                  borderRadius: 3,
                  marginBottom: 4,
                  padding: 1,
                }}
              ><GuardedTouch
              enabled={!isLoggedIn}
              onRequireLogin={() => {
                Alert.alert("에러", "로그인 해주세요.");
              }}
            >
                <PostCard2 post={item} /></GuardedTouch>
              </View>
            ))}
            {loadingMore ? (
              <View style={{ padding: 16 }}>
                <ActivityIndicator />
              </View>
            ) : null}
          </View>
        }
      />
      <BottomBar />
    </View>
  );
}

function GuardedTouch({
  enabled,                    // true면 가로채기(=비로그인)
  children,
  onRequireLogin,             // 가로챌 때 실행 (Alert 등)
}: {
  enabled: boolean;
  children: React.ReactNode;
  onRequireLogin?: () => void;
}) {
  return (
    <View style={{ position: "relative" }}>
      {children}
      {/* enabled일 때만 터치 가로채기 */}
      {enabled ? (
        <Pressable
          onPress={onRequireLogin}
          style={{
            position: "absolute",
            inset: 0,
            backgroundColor: "transparent",
          }}
        />
      ) : null}
    </View>
  );
}