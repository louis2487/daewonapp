import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  SafeAreaView,
  ScrollView,
  Text,
  View,
  useColorScheme,
} from "react-native";
import type { Post } from "../lib/api";
import { Posts } from "../lib/api";
export default function NewBoard() {
  const scheme = useColorScheme();
  const isDark = scheme === "dark";

  const colors = {
    background: isDark ? "#000" : "#fff",
    card: isDark ? "#1c1c1e" : "#fff",
    text: isDark ? "#fff" : "#000",
    border: isDark ? "#333" : "#ddd",
    primary: "#4A6CF7",
    subText: isDark ? "#aaa" : "#666",
  };

  const [news, setNews] = useState<Post[]>([]);
  const [community, setCommunity] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const [newsRes, comRes] = await Promise.all([
          Posts.listByType(2, { status: "published", limit: 30 }),
          Posts.listByType(3, { status: "published", limit: 50 }),
        ]);
        setNews(newsRes.items.slice(0, 7));
        setCommunity(comRes.items.slice(0, 8));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const renderPostCard = (post: Post) => (
    <Pressable
      key={post.id}
      onPress={() =>
        router.push({ pathname: "/[id]", params: { id: String(post.id) } })
      }
    >
      <View
        style={{
          borderTopWidth: 1,
          borderTopColor: colors.border,
          borderBottomWidth: 1,              // ← 추가
          borderBottomColor: colors.border,   // ← 추가
          height: 32,
          justifyContent: "center",
        }}
      >
        <Text
          style={{
            fontSize: 15,
            color: colors.text,
          }}
          numberOfLines={1}
        >
          {post.title}
        </Text>
      </View>
    </Pressable>
  );

  const renderNewsCard = (post: Post) => (
    <Pressable
      key={post.id}
      onPress={() =>
        router.push({
          pathname: "/newswebview",
          params: { url: encodeURIComponent(post.agent || "") },
        })
      }
    >
      <View
        style={{
          borderTopWidth: 1,
          borderTopColor: colors.border,

          borderBottomWidth: 1,              // ← 추가
          borderBottomColor: colors.border,   // ← 추가
          height: 32,
          justifyContent: "center",
        }}
      >
        <Text
          style={{
            fontSize: 15,
            color: colors.text,
          }}
          numberOfLines={1}
        >
          {post.title}
        </Text>
      </View>
    </Pressable>
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: 12,
          paddingVertical: 12,
          backgroundColor: colors.background,
        }}
      >

        {loading && (
          <View style={{ paddingVertical: 20 }}>
            <ActivityIndicator />
          </View>
        )}


        <View style={{ marginBottom: 0 }}>

          <View style={{
            marginBottom: 10,
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center"
          }}>
            <Text
              style={{
                fontSize: 23,
                fontWeight: "bold",
                color: colors.text,
              }}
            >
              분양 뉴스
            </Text>

            <Pressable
              onPress={() => router.push("/list2")}
              style={{
                paddingHorizontal: 6,
                paddingVertical: 4,
                flexDirection: "row",
                alignItems: "center",
              }}
            >
              <Text
                style={{
                  fontSize: 16,
                  color: colors.primary,
                  marginRight: 2,
                  fontWeight: "500",
                }}
              >
                더보기
              </Text>

              <Ionicons name="chevron-forward" size={16} color={colors.primary} />
            </Pressable>
          </View>

          {news.length === 0 && !loading ? (
            <Text style={{ fontSize: 13, color: colors.subText }}>
              아직 등록된 분양 뉴스가 없습니다.
            </Text>
          ) : (
            news.map(renderNewsCard)
          )}
        </View>

        <View
          style={{
            backgroundColor: colors.border,
            marginVertical: 8,
          }}
        />
        <View style={{ marginTop: 0 }}>

          <View style={{
            marginBottom: 10,
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center"
          }}>

            <Text
              style={{
                fontSize: 23,
                fontWeight: "bold",
                color: colors.text,
              }}
            >
              분양인 수다
            </Text>

            <Pressable
              onPress={() => router.push("/list3")}
              style={{
                paddingHorizontal: 6,
                paddingVertical: 4,
                flexDirection: "row",
                alignItems: "center",
              }}
            >
              <Text
                style={{
                  fontSize: 16,
                  color: colors.primary,
                  marginRight: 2,
                  fontWeight: "500",
                }}
              >
                더보기
              </Text>

              <Ionicons name="chevron-forward" size={16} color={colors.primary} />
            </Pressable></View>

          {community.length === 0 && !loading ? (
            <Text style={{ fontSize: 13, color: colors.subText }}>
              아직 등록된 커뮤니티 글이 없습니다.
            </Text>
          ) : (
            community.map(renderPostCard)
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
