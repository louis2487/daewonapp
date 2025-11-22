// app/news-list.tsx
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

export default function NewsList() {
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

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const res = await Posts.listByType(2, {
          status: "published",
          limit: 100,
        });
        setItems(res.items);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

 const renderCard = (post: Post) => (
     <Pressable
       key={post.id}
       onPress={() =>
         router.push({ pathname: "/[id]", params: { id: String(post.id) } })
       }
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
         <Card.Content
           style={{
             paddingVertical: 6,
             paddingStart: 8 // 상하 패딩 축소
           }}
         >
           {/* 제목 */}
           <Text
             style={{
               fontSize: 15,
               fontWeight: "bold",
               color: colors.text,
               marginBottom: 4,
             }}
             numberOfLines={1}
           >
             {post.title}
           </Text>
 
           {/* 하단 영역: 좌측 username / 우측 날짜시간 */}
           <View
             style={{
               flexDirection: "row",
               justifyContent: "space-between",
               marginTop: 6,
             }}
           >
             {/* 좌측: 작성자 */}
             <Text style={{ fontSize: 11, color: colors.subText }}>
               {post.author?.username ?? "익명"}
             </Text>
 
             {/* 우측: 날짜 시간 */}
             <Text style={{ fontSize: 11, color: colors.subText }}>
               {new Date(post.created_at).toLocaleString("ko-KR")}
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
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            marginBottom: 12,
          }}
        >
          <Text
            style={{
              fontSize: 22,
              fontWeight: "bold",
              color: colors.text,
            }}
          >
            분양 뉴스
          </Text>
        </View>

        {loading && (
          <View style={{ paddingVertical: 20 }}>
            <ActivityIndicator />
          </View>
        )}

        {!loading && items.length === 0 ? (
          <Text style={{ fontSize: 13, color: colors.subText }}>
            등록된 분양 뉴스가 없습니다.
          </Text>
        ) : (
          items.map(renderCard)
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
