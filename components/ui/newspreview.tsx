// components/NewsPreviewSection.tsx
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, Text, View, useColorScheme } from "react-native";
import { Card } from "react-native-paper";
import type { Post } from "../../lib/api";
import { Posts } from "../../lib/api";

export default function NewsPreviewSection() {
  const scheme = useColorScheme();
  const isDark = scheme === "dark";

  const colors = {
    background: "#fff",
    card:  "#fff",
    text: "#000",
    border: "#333",
    primary: "#4A6CF7",
  };

  const [items, setItems] = useState<Post[]>([]);
  const [loading, setLoading] = useState(false);

 useEffect(() => {
  (async () => {
    try {
      setLoading(true);
      const { items: allItems } = await Posts.list({
        status: "published",
      });
      const newsOnly = allItems.filter((item) => item.post_type === 2);
      setItems(newsOnly.slice(0, 3));
    } finally {
      setLoading(false);
    }
  })();
}, []);

  if (loading && items.length === 0) {
    return (
      <View style={{ paddingVertical: 0 }}>
        <ActivityIndicator />
      </View>
    );
  }

  if (items.length === 0) {
    return null;
  }

  return (
    <Pressable
      onPress={() => router.push("/newboard")} 
      style={{
        marginHorizontal: 0,
        marginTop: 0,
        marginBottom: 10,
      }}
    >
      <Card
        mode="elevated"
        style={{
          borderRadius: 12,
          backgroundColor: colors.card,
          borderWidth: 1,
          borderColor: colors.border,
        }}
      >
        <Card.Content>
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 4,
            }}
          >
            <Text
              style={{
                fontSize: 20,
                fontWeight: "bold",
                marginBottom:5,
                marginTop:-8,
                color: colors.text,
              }}
            >
              분양 뉴스
            </Text>
          </View>

          {items.map((post) => (
            <View
              key={post.id}
              style={{
                paddingVertical: 6,
                borderTopWidth: 0.5,
                borderTopColor: colors.border,
              }}
            >
              <Text
                style={{
                  fontSize: 15,
                  color: colors.text,
                  marginTop:-3,
                }}
                numberOfLines={1}
              >
                • {post.title}
              </Text>
            </View>
          ))}
        </Card.Content>
      </Card>
    </Pressable>
  );
}
