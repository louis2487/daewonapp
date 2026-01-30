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
import type { Post } from "../lib/api";
import { Auth, Posts } from "../lib/api";
import { getSession } from "../utils/session";

export default function NoticeList() {
  const [username, setUsername] = useState<string | null>(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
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

  const listCardStyle = {
    backgroundColor: colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.text,
    overflow: "hidden" as const,
  };

  const [items, setItems] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);

  // 페이지네이션 상태
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 15;
  const totalPages = Math.ceil(items.length / pageSize);
  const paginatedItems = items.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const formatDate = (iso?: string) => {
    if (!iso) return "";
    try {
      return iso.slice(0, 10);
    } catch {
      return "";
    }
  };

  const excerpt = (text?: string) => {
    const s = String(text ?? "").replace(/\s+/g, " ").trim();
    return s;
  };

  useEffect(() => {
    (async () => {
      const s = await getSession();
      setIsLoggedIn(s.isLogin);
      setUsername(s.username);
    })();

    (async () => {
      try {
        setLoading(true);
        const res = await Posts.listByType(5, {
          status: "published",
          // 서버(/community/posts/type/{post_type}) limit 상한이 100
          limit: 100,
        });
        setItems(res.items);
      } catch (e) {
        console.log(e);
        Alert.alert("오류", "공지사항 목록을 불러오지 못했습니다.");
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
          height: 32,
          justifyContent: "center",
          flexDirection: "row",
          alignItems: "center",
          paddingHorizontal: 10,
        }}
      >
        <View
          style={{
            width: 4,
            height: 4,
            borderRadius: 2,
            backgroundColor: colors.text,
            marginRight: 8,
          }}
        />
        <Text
          style={{
            fontSize: 15,
            color: colors.text,
            flex: 1,
          }}
          numberOfLines={1}
        >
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

          {/* 관리자만 "글 작성" 버튼 노출 */}
          {!adminLoading && isLoggedIn && isAdmin ? (
            <Pressable
              onPress={() => router.push("/write5")}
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
          ) : null}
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
          <View style={listCardStyle}>{paginatedItems.map(renderRow)}</View>
        )}

        {!loading && totalPages > 1 && <PageBar />}
      </ScrollView>
    </SafeAreaView>
  );
}

