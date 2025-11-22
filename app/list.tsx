// app/list.tsx
import type { RootState } from "@/store";
import { useFocusEffect } from "@react-navigation/native";
import * as SecureStore from "expo-secure-store";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Alert, FlatList, Pressable, RefreshControl, Text, View } from "react-native";
import { useSelector } from "react-redux";
import BottomBar from "../components/ui/BottomBar";
import NewsPreviewSection from "../components/ui/newspreview";
import PostCard from "../components/ui/postcard";
import PostCard2 from "../components/ui/postcard2";
import { Posts, type Post } from "../lib/api";

export default function Postlist() {
  const [storedIsLogin, setStoredIsLogin] = useState<boolean>(false);
  const [username, setUsername] = useState<string | undefined>(undefined);
  const [items, setItems] = useState<Post[]>([]);
  const [cursor, setCursor] = useState<string | undefined>();
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const loadingRef = useRef(false);
  const [selectedProvince, setSelectedProvince] = useState("전체");
  const provinceFromRedux = useSelector((s: RootState) => s.region.selectedProvince);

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
    setSelectedProvince(provinceFromRedux);
  }, [provinceFromRedux]);

  const load = useCallback(
    async (reset = false) => {
      if (loadingRef.current) return;
      loadingRef.current = true;

      const { items: fetchedItems = [], next_cursor } = await Posts.list(
        reset
          ? { username, status: "published" }
          : { username, cursor, status: "published" }
      );

      const filteredItems =
        selectedProvince === "전체"
          ? fetchedItems
          : fetchedItems.filter((p) => p.province === selectedProvince);

      setItems((prev) => (reset ? filteredItems : [...prev, ...filteredItems]));
      setCursor(next_cursor);
      loadingRef.current = false;
    },
    [cursor, selectedProvince, username]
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

  const { type1Items, type2Items } = useMemo(() => {
  if (!items || items.length === 0) {
    return { type1Items: [] as Post[], type2Items: [] as Post[] };
  }
  return {
    type1Items: items.filter((p) => p.card_type !== 2),
    type2Items: items.filter((p) => p.card_type === 2),
  };
}, [items]);

  return (
    <View style={{ flex: 1 }}>

      <FlatList
        style={{ flex: 1, backgroundColor: "#E5C196", paddingHorizontal: 10, paddingTop: 3 }}
        data={type1Items}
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
                color: "black", fontSize: 30, justifyContent: "center", textAlign: "center", fontFamily: "PlusFont1", marginTop: -8,
              }}>
                분양프로 구인 광고
              </Text>

            </View>

            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                marginBottom: 9,
              }}
            >
              <View
                style={{
                  flex: 1,
                  height: 70,
                  backgroundColor: "white",
                  borderWidth: 1,
                  borderColor: "black",
                  zIndex: 20,
                  justifyContent: "center",
                  alignItems: "center",
                  elevation: 4,
                  shadowColor: "#000",
                  borderRadius: 6,
                  shadowOpacity: 0.2,
                  shadowRadius: 4,
                  marginRight: 5,
                }}
              >
                <Text style={{
                  color: "black", fontSize: 30, justifyContent: "center", textAlign: "center", fontFamily: "PlusFont1", marginTop: -8,
                }}>
                  배너 광고
                </Text>
              </View>
              {/* 두 번째 배너 */}
              <View
                style={{
                  flex: 1,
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
                  shadowRadius: 4,
                  marginLeft: 5,
                }}
              >
                <Text style={{
                  color: "black", fontSize: 25, textAlign: "center", fontFamily: "PlusFont1", marginTop: -6,
                }}>
                  분양프로
                </Text>
                <Text style={{
                  color: "black", fontSize: 25, textAlign: "center", fontFamily: "PlusFont1", marginTop: -23,
                }}>공유하기
                </Text>
              </View>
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
              {item.card_type === 2 ? (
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
          <View style={{ paddingBottom: 3 }}>
            {type2Items.map((item) => (
              <View
                key={String(item.id)}
                style={{
                  overflow: "hidden",
                  borderRadius: 10,
                  marginBottom: 4,
                  borderWidth: 1,
                  borderColor: "black",
                  backgroundColor: "white",
                  padding: 0,
                }}
              ><GuardedTouch
                enabled={!Boolean(storedIsLogin)}
                onRequireLogin={() => {
                  Alert.alert("알림", "로그인이 필요합니다.");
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