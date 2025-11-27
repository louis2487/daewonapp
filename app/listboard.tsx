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
import { Card } from "react-native-paper";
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
        setNews(newsRes.items.slice(0, 3));
        setCommunity(comRes.items.slice(0, 5));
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
      style={{ marginBottom: 8 }}
    >
      <Card
        mode="elevated"
        style={{
          borderRadius: 10,
          backgroundColor: colors.card,
          borderWidth: 1,
          borderColor: colors.border,
        }}
      >
        <Card.Content
          style={{
            paddingVertical: 6,
            paddingStart: 8
          }}
        >
          {/* 제목 */}
          <Text
            style={{
              fontSize: 15,
              fontWeight: "bold",
              color: colors.text,
              marginBottom: 4,
            }}
            numberOfLines={1}
          >
            {post.title}
          </Text>

          {/* 하단 영역: 좌측 username / 우측 날짜시간 */}
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              marginTop: 6,
            }}
          >
            {/* 좌측: 작성자 */}
            <Text style={{ fontSize: 11, color: colors.subText }}>
              {post.author?.username ?? "익명"}
            </Text>

            {/* 우측: 날짜 시간 */}
            <Text style={{ fontSize: 11, color: colors.subText }}>
              {new Date(post.created_at).toLocaleString("ko-KR")}
            </Text>
          </View>
        </Card.Content>
      </Card>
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
            news.map(renderPostCard)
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
