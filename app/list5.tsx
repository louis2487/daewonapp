// app/notice-list.tsx
import type { RootState } from "@/store";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  SafeAreaView,
  ScrollView,
  Text,
  View,
  useColorScheme,
} from "react-native";
import { useSelector } from "react-redux";
import type { Post } from "../lib/api";
import { Posts } from "../lib/api";

export default function NoticeList() {
  const username = useSelector((s: RootState) => (s as RootState).auth.username);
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

  // 페이지네이션 상태
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 15;
  const totalPages = Math.ceil(items.length / pageSize);
  const paginatedItems = items.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const res = await Posts.listByType(5, {
          status: "published",
          limit: 200,
        });
        setItems(res.items);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const renderRow = (post: Post) => (
    <Pressable
      key={post.id}
      onPress={() => router.push({ pathname: "/[id]", params: { id: String(post.id) } })}
    >
      <View
        style={{
          borderTopWidth: 1,
          borderTopColor: colors.border,
          borderBottomWidth: 1,
          borderBottomColor: colors.border,
          height: 36,
          justifyContent: "center",
          paddingHorizontal: 6,
        }}
      >
        <Text style={{ fontSize: 15, color: colors.text }} numberOfLines={1}>
          {post.title}
        </Text>
      </View>
    </Pressable>
  );

  const PageBar = () => (
    <View style={{ flexDirection: "row", justifyContent: "center", marginTop: 16, gap: 8 }}>
      {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
        <Pressable
          key={page}
          onPress={() => setCurrentPage(page)}
          style={{
            paddingHorizontal: 10,
            paddingVertical: 6,
            borderRadius: 6,
            backgroundColor: currentPage === page ? colors.primary : colors.card,
            borderWidth: 1,
            borderColor: colors.border,
          }}
        >
          <Text style={{ color: currentPage === page ? "#fff" : colors.text, fontWeight: "600" }}>
            {page}
          </Text>
        </Pressable>
      ))}
    </View>
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: 12,
          paddingVertical: 12,
          paddingBottom: 30,
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 12,
          }}
        >
          <Text style={{ fontSize: 22, fontWeight: "bold", color: colors.text }}>
            공지사항
          </Text>

          <Pressable
            onPress={() => {
              if (!username) {
                Alert.alert("알림", "로그인이 필요합니다.");
                return;
              }
              router.push("/write5");
            }}
            style={{
              paddingHorizontal: 12,
              paddingVertical: 7,
              borderRadius: 16,
              backgroundColor: colors.primary,
            }}
          >
            <Text style={{ fontSize: 13, color: "#fff", fontWeight: "600" }}>
              글 작성
            </Text>
          </Pressable>
        </View>

        {loading && (
          <View style={{ paddingVertical: 20 }}>
            <ActivityIndicator />
          </View>
        )}

        {!loading && paginatedItems.length === 0 ? (
          <Text style={{ fontSize: 13, color: colors.subText }}>
            등록된 공지사항이 없습니다.
          </Text>
        ) : (
          paginatedItems.map(renderRow)
        )}

        {!loading && totalPages > 1 && <PageBar />}
      </ScrollView>
    </SafeAreaView>
  );
}

