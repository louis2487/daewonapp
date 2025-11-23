// [id].tsx
import { useLocalSearchParams } from "expo-router";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform } from "react-native";

import IdPostCard from "../components/ui/idpostcard";
import IdPostCard2 from "../components/ui/idpostcard2";
import IdPostCard3 from "../components/ui/idpostcard3";
import IdPostCard4 from "../components/ui/idpostcard4";

import { Posts, type Post } from "../lib/api";

export default function PostDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [post, setPost] = useState<Post | null>(null);

  useEffect(() => {
    (async () => {
      if (id) {
        const numericId = parseInt(id, 10);
        if (!isNaN(numericId)) {
          setPost(await Posts.get(numericId));
        }
      }
    })();
  }, [id]);

  if (!post) return <ActivityIndicator style={{ marginTop: 40 }} />;

  const renderCard = () => {
    switch (post.post_type) {
      case 1:
        return <IdPostCard post={post} />;

      case 2:
        return <IdPostCard2 post={post} />;

      case 3:
        return <IdPostCard3 post={post} />;
        
      case 4:
        return <IdPostCard4 post={post} />;

      default:
        return <IdPostCard post={post} />;
    }
  };
  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.select({ ios: "padding", android: "height" }) as any}
      keyboardVerticalOffset={45}
    >
      {renderCard()}
    </KeyboardAvoidingView>
  );
}
