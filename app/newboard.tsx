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
          Posts.listByType(2,{ status: "published",  limit: 30 }), 
          Posts.listByType(3,{ status: "published",  limit: 50 }), 
        ]);
        setNews(newsRes.items);
        setCommunity(comRes.items);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const renderPostCard = (post: Post) => (
    <Pressable
      key={post.id}
      onPress={() => router.push({ pathname: "/[id]", params: { id: String(post.id) } })}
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
        <Card.Content>
          <Text
            style={{
              fontSize: 15,
              fontWeight: "bold",
              color: colors.text,
              marginBottom: 2,
            }}
            numberOfLines={2}
          >
            {post.title}
          </Text>
          <Text
            style={{
              fontSize: 12,
              color: colors.subText,
            }}
            numberOfLines={2}
          >
            {post.content}
          </Text>
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              marginTop: 6,
            }}
          >
            <Text style={{ fontSize: 11, color: colors.subText }}>
              {new Date(post.created_at).toLocaleDateString("ko-KR")}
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

  
        <View style={{ marginBottom: 20 }}>
          <Text
            style={{
              fontSize: 23,
              fontWeight: "bold",
              color: colors.text,
              marginBottom: 8,
            }}
          >
            분양 뉴스
          </Text>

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
          <Text
            style={{
              fontSize: 23,
              fontWeight: "bold",
              color: colors.text,
              marginBottom: 8,
            }}
          >
            분양인 수다
          </Text>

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
