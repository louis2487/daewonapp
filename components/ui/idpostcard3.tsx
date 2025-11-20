import { useEffect, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  Text,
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

  // 댓글 불러오기
  const loadComments = async () => {
    try {
      const res = await Comments.list(post.id, cursor, 20);
      setComments(res.items);
      if (res.next_cursor) setCursor(res.next_cursor);
    } finally {
      setLoadingComments(false);
    }
  };

  useEffect(() => {
    loadComments();
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
        behavior={Platform.select({ ios: "padding", android: undefined })}
      >
        <ScrollView
          style={{ flex: 1, backgroundColor: colors.background }}
          contentContainerStyle={{ paddingHorizontal: 14, paddingVertical: 16 }}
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
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                }}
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

      
          <View style={{ height: 60 }} />
        </ScrollView>

      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
