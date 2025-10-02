// app/list.tsx
import type { RootState } from "@/store";
import { useFocusEffect } from "@react-navigation/native";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, FlatList, RefreshControl, Text, View } from "react-native";
import { useSelector } from "react-redux";
import BottomBar from "../components/ui/BottomBar";
import PostCard from "../components/ui/postcard"; // 1유형
import PostCard2 from "../components/ui/postcard2"; // 2유형(아래 2개)
import { Posts, type Post } from "../lib/api";

export default function Postlist() {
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
    <View style={{ flex: 1, backgroundColor: "#D8BFD8" }}>
      {/* 상단 고정 배너 */}
      <View
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: 70,
          backgroundColor: "#00BFFF",
          borderWidth: 1,
          borderColor: "black",
          zIndex: 20,
          justifyContent: "center",
          elevation: 4,
          shadowColor: "#000",
          borderRadius: 6,
          shadowOpacity: 0.2,
          marginBottom: 32,
          shadowRadius: 4,
        }}
      >
        <Text style={{ color: "white", fontSize: 18, fontWeight: "bold", textAlign: "center" }}>
          (주)대원파트너스 분양대행
        </Text>
        <Text style={{ color: "white", fontSize: 18, fontWeight: "bold", textAlign: "center" }}>
          접수
        </Text>
      </View>

      <FlatList
        style={{ flex: 1, backgroundColor: "#D2B48C", paddingStart: 4, paddingEnd: 2, paddingTop: 3, marginTop: 72 }}
        data={headData}
        keyExtractor={(p) => String(p.id)}
        renderItem={({ item }) => (
          <View
            style={{
              backgroundColor: "#fff",
              borderRadius: 3,
              marginBottom: 4,
              padding: 1,
            }}
          >
            <PostCard post={item} />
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
              >
                <PostCard2 post={item} />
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
