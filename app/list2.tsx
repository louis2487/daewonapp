// app/news-list.tsx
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

export default function NewsList() {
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

  const [items, setItems] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const res = await Posts.listByType(2, {
          status: "published",
          limit: 100,
        });
        setItems(res.items);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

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
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            marginBottom: 12,
          }}
        >
          <Text
            style={{
              fontSize: 22,
              fontWeight: "bold",
              color: colors.text,
            }}
          >
            분양 뉴스
          </Text>
        </View>

        {loading && (
          <View style={{ paddingVertical: 20 }}>
            <ActivityIndicator />
          </View>
        )}

        {!loading && items.length === 0 ? (
          <Text style={{ fontSize: 13, color: colors.subText }}>
            등록된 분양 뉴스가 없습니다.
          </Text>
        ) : (
          items.map(renderNewsCard)
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
