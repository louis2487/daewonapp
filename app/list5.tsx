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
} from "react-native";
import { useSelector } from "react-redux";
import type { Post } from "../lib/api";
import { Auth, Posts } from "../lib/api";

export default function NoticeList() {
  const username = useSelector((s: RootState) => (s as RootState).auth.username);
  const token = useSelector((s: RootState) => (s as RootState).auth.token);
  const isLoggedIn = !!username && !!token;
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminLoading, setAdminLoading] = useState(false);

  const colors = {
    background: "#E5C196",
    card: "#fff",
    text: "#000",
    border: "#ddd",
    primary: "#4A6CF7",
    subText: "#666",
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

  useEffect(() => {
    (async () => {
      // 비로그인/토큰 없음이면 관리자 아님으로 간주
      if (!isLoggedIn || !username) {
        setIsAdmin(false);
        return;
      }

      try {
        setAdminLoading(true);
        const res = await Auth.getMyPageSummary(username);
        setIsAdmin(res.status === 0 && !!res.admin_acknowledged);
      } catch (e) {
        setIsAdmin(false);
      } finally {
        setAdminLoading(false);
      }
    })();
  }, [isLoggedIn, username]);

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
              if (!isLoggedIn) {
                Alert.alert("알림", "로그인이 필요합니다.");
                return;
              }
              if (adminLoading) {
                Alert.alert("알림", "권한 확인 중입니다. 잠시만 기다려주세요.");
                return;
              }
              if (!isAdmin) {
                Alert.alert("알림", "관리자만 작성할 수 있습니다.");
                return;
              }
              router.push("/write5");
            }}
            style={{
              paddingHorizontal: 12,
              paddingVertical: 7,
              borderRadius: 16,
              backgroundColor: !isLoggedIn || adminLoading || !isAdmin ? "#9CA3AF" : colors.primary,
              opacity: !isLoggedIn || adminLoading || !isAdmin ? 0.9 : 1,
            }}
          >
            <Text style={{ fontSize: 13, color: "#fff", fontWeight: "600" }}>
              {isLoggedIn ? (isAdmin ? "글 작성" : "관리자 전용") : "글 작성"}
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

