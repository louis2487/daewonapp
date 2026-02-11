import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, Alert, Pressable, Text, View } from "react-native";
import { Card } from "react-native-paper";
import type { Post } from "../../lib/api";
import { Posts } from "../../lib/api";
import { getSession } from "../../utils/session";
export default function NewsPreviewSection() {
  const [isLogin, setIsLogin] = useState(false);
  const [username, setUsername] = useState<string | null>(null);

  const colors = {
    background: "#fff",
    card: "#fff",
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
        const { items } = await Posts.listByType(2, {
          status: "published",
        });

        setItems(items.slice(0, 3));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    (async () => {
      const s = await getSession();
      setIsLogin(s.isLogin);
      setUsername(s.username);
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
      onPress={() => {
        if (!isLogin || !username) {
          Alert.alert("알림", "로그인이 필요합니다.");
          return;
        }
        router.push("/listboard")
      }}
      style={{
        marginHorizontal: 0,
        marginTop: 0,
        marginBottom: 0, 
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
        <Card.Content
          style={{
            paddingTop: 6,
            paddingBottom: 4,   // 6 → 4
            paddingHorizontal: 12,
          }}
        >
          {/* 제목 + 더보기 */}
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
              marginTop: -8,
            }}
          >
            <Text
              style={{
                fontSize: 20,

                color: colors.text,
                fontFamily: "PlusFont1"
              }}
            >
              분양 뉴스
            </Text>

            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <Text
                style={{
                  fontSize: 16,
                  fontWeight: "600",
                  color: colors.primary,
                  marginRight: 2,
                }}
              >
                더보기
              </Text>
              <Ionicons
                name="chevron-forward"
                size={16}
                color={colors.primary}
              />
            </View>
          </View>

          {items.map((post) => (
            <View
              key={post.id}
              style={{
                borderTopWidth: 0.5,
                borderTopColor: colors.border,

                height: 27, // 높이를 고정
                justifyContent: "center", // ← 세로 중앙 정렬 핵심
              }}
            >
              <Text
                style={{
                  fontSize: 15,
                  color: colors.text,

                  lineHeight: 18, // 글씨가 너무 위로 붙는 걸 방지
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
