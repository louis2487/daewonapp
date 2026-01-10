import React from "react";
import { Image, SafeAreaView, ScrollView, Text, View, useColorScheme } from "react-native";
import { Card } from "react-native-paper";
import type { Post } from "../../lib/api";

type Props = {
  post: Post;
};

export default function IdPostCard6({ post }: Props) {
  const scheme = useColorScheme();
  const isDark = scheme === "dark";
  const colors = {
    background: isDark ? "#000" : "#fff",
    card: isDark ? "#1c1c1e" : "#fff",
    text: isDark ? "#fff" : "#000",
    border: isDark ? "#333" : "#ddd",
    subText: isDark ? "#9ba0a6" : "#666",
    badge: isDark ? "#2a2a2e" : "#EEF4FF",
    primary: "#4A6CF7",
  };

  const createdAtText = post.created_at
    ? new Date(post.created_at).toLocaleString("ko-KR")
    : undefined;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView
        style={{ backgroundColor: colors.background }}
        contentContainerStyle={{ padding: 16, paddingBottom: 30 }}
      >
        <Card
          mode="elevated"
          style={{
            borderRadius: 12,
            backgroundColor: colors.card,
            borderColor: colors.border,
            overflow: "hidden",
          }}
        >
          <View
            style={{
              paddingHorizontal: 16,
              paddingVertical: 12,
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 10,
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flex: 1 }}>
              <View
                style={{
                  paddingHorizontal: 10,
                  paddingVertical: 6,
                  borderRadius: 999,
                  backgroundColor: colors.badge,
                  borderWidth: 1,
                  borderColor: colors.border,
                }}
              >
                <Text style={{ color: colors.primary, fontWeight: "800", fontSize: 13 }}>
                  문의/건의
                </Text>
              </View>
              <Text style={{ fontWeight: "700", fontSize: 15, color: colors.text }} numberOfLines={1}>
                {post.author?.username ? `작성자: ${post.author.username}` : "작성자"}
              </Text>
            </View>

            {createdAtText && (
              <Text style={{ fontSize: 13, color: colors.subText }}>
                {createdAtText}
              </Text>
            )}
          </View>

          {post.image_url ? (
            <Image
              source={{ uri: post.image_url }}
              style={{ width: "100%", height: 220, backgroundColor: "#DDD" }}
              resizeMode="cover"
            />
          ) : null}

          <View style={{ padding: 16 }}>
            <Text
              style={{
                fontSize: 20,
                fontWeight: "800",
                color: colors.text,
                lineHeight: 28,
              }}
            >
              {post.title}
            </Text>
          </View>
        </Card>

        <Card
          mode="elevated"
          style={{
            marginTop: 10,
            borderRadius: 12,
            backgroundColor: colors.card,
            borderColor: colors.border,
          }}
        >
          <Card.Content>
            <Text style={{ fontSize: 15, color: colors.text, lineHeight: 22 }}>
              {post.content}
            </Text>
          </Card.Content>
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

