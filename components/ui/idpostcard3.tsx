import React, { useEffect, useRef, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  Text,
  TextInput,
  View,
  useColorScheme
} from "react-native";
import { Card } from "react-native-paper";
import type { Comment, Post } from "../../lib/api";
import { Comments } from "../../lib/api";
type Props = {
  post: Post;
};

export default function SimplePostDetail({ post }: Props) {
  const scheme = useColorScheme();
  const isDark = scheme === "dark";
  const scrollRef = useRef<ScrollView>(null);
  const handleFocus = () => {
    setTimeout(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    }, 150);
  };

  const colors = {
    background: isDark ? "#000" : "#fff",
    card: isDark ? "#1c1c1e" : "#fff",
    text: isDark ? "#fff" : "#000",
    border: isDark ? "#333" : "#ddd",
    subText: isDark ? "#aaa" : "#666",
    primary: "#4A6CF7",
  };

  const createdAt = new Date(post.created_at);

  // 댓글 상태
  const [comments, setComments] = useState<Comment[]>([]);
  const [cursor, setCursor] = useState<string | undefined>(undefined);
  const [loadingComments, setLoadingComments] = useState(true);
  const [newComment, setNewComment] = useState("");

const loadComments = async () => {
  try {
    const res = await Comments.list(post.id, cursor, 20);

    const sorted = [...res.items].sort(
      (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    );

    setComments(sorted);

    if (res.next_cursor) setCursor(res.next_cursor);
  } finally {
    setLoadingComments(false);
  }
};

  useEffect(() => {
    loadComments();
  }, []);

  // 댓글 작성
  const handleSubmit = async () => {
    if (!newComment.trim()) return;

    const username = post.author?.username ?? "guest";

    const res = await Comments.create(post.id, username, newComment.trim());

    if (res.ok && res.comment) {
      setComments((prev) => [...prev, res.comment]);
      setNewComment("");
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 20 : 90}
      >
        {/* 전체 스크롤 콘텐츠 */}
        <ScrollView
          ref={scrollRef}
          style={{ flex: 1, backgroundColor: colors.background }}
          contentContainerStyle={{ padding: 16, paddingBottom: 120 }}
        >
          {/* 제목 카드 */}
          <Card
            mode="elevated"
            style={{
              borderRadius: 10,
              backgroundColor: colors.card,
              borderWidth: 1,
              borderColor: colors.border,
              marginBottom: 12,
            }}
          >
            <Card.Content>
              <Text
                style={{
                  fontSize: 22,
                  fontWeight: "bold",
                  color: colors.text,
                  marginBottom: 8,
                }}
              >
                {post.title}
              </Text>

              <View
                style={{ flexDirection: "row", justifyContent: "space-between" }}
              >
                <Text style={{ fontSize: 13, color: colors.subText }}>
                  {post.author?.username ?? "익명"}
                </Text>
                <Text style={{ fontSize: 13, color: colors.subText }}>
                  {createdAt.toLocaleDateString("ko-KR")}{" "}
                  {createdAt.toLocaleTimeString("ko-KR", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </Text>
              </View>
            </Card.Content>
          </Card>

          {/* 내용 카드 */}
          <Card
            mode="elevated"
            style={{
              borderRadius: 10,
              backgroundColor: colors.card,
              borderWidth: 1,
              borderColor: colors.border,
              paddingBottom: 4,
              marginBottom: 20,
            }}
          >
            <Card.Content>
              <Text
                style={{
                  fontSize: 15,
                  lineHeight: 22,
                  color: colors.text,
                }}
              >
                {post.content}
              </Text>
            </Card.Content>
          </Card>

          {/* 댓글 제목 */}
          <Text
            style={{
              fontSize: 18,
              fontWeight: "bold",
              color: colors.text,
              marginBottom: 10,
            }}
          >
            댓글
          </Text>

          {loadingComments ? (
            <Text style={{ color: colors.subText }}>댓글 불러오는 중...</Text>
          ) : comments.length === 0 ? (
            <Text style={{ color: colors.subText }}>아직 댓글이 없습니다.</Text>
          ) : (
            comments.map((c) => {
              const createdAt = new Date(c.created_at);

              return (
                <View
                  key={c.id}
                  style={{
                    marginBottom: 4,
                    padding: 8,
                    borderRadius: 8,
                    backgroundColor: colors.card,
                    borderWidth: 1,
                    borderColor: colors.border,
                  }}
                >
                  {/* 작성자 / 날짜·시간 */}
                  <View
                    style={{
                      flexDirection: "row",
                      justifyContent: "space-between",
                
                    }}
                  >
                    <Text
                      style={{
                        fontWeight: "bold",
                        fontSize: 13,
                        color: colors.text,
                      }}
                    >
                      {c.username}
                    </Text>

                    <Text
                      style={{
                        fontSize: 11,
                        color: colors.subText,
                      }}
                    >
                      {createdAt.toLocaleDateString("ko-KR")}{" "}
                      {createdAt.toLocaleTimeString("ko-KR", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </Text>
                  </View>

                  {/* 댓글 내용 */}
                  <Text style={{ fontSize: 14, color: colors.text }}>
                    {c.content}
                  </Text>
                </View>
              );
            })
          )}

        </ScrollView>

        {/* 댓글 입력창: 화면 하단 고정 */}
        <View
          style={{
            position: "absolute",
            bottom: 0,
            left: 0,
            right: 0,
            flexDirection: "row",
            padding: 10,
            borderTopWidth: 1,
            borderColor: colors.border,
            backgroundColor: colors.card,
          }}
        >
          <TextInput
            value={newComment}
            onChangeText={setNewComment}
            placeholder="댓글을 입력하세요"
            placeholderTextColor={colors.subText}
            onFocus={handleFocus}
            style={{
              flex: 1,
              color: colors.text,
              paddingVertical: 8,
              paddingHorizontal: 10,
              borderWidth: 1,
              borderRadius: 8,
              borderColor: colors.border,
              backgroundColor: colors.background,
            }}
          />

          <Pressable
            onPress={handleSubmit}
            style={{
              marginLeft: 10,
              backgroundColor: colors.primary,
              paddingHorizontal: 14,
              justifyContent: "center",
              borderRadius: 8,
            }}
          >
            <Text style={{ color: "#fff", fontWeight: "bold" }}>등록</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );

}
