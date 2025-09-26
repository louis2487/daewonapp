import { Link } from "expo-router";
import { useState } from "react";
import { Image, Pressable, Text, View } from "react-native";
import type { Post } from "../../lib/api";

export default function Postcard({ post }: { post: Post }) {
  const [favorite, setFavorite] = useState(false);

  const toggleFavorite = () => {
    setFavorite((prev) => !prev);
    console.log(`${post.id} 즐겨찾기: ${!favorite}`);
  };

  return (
    <Link href={{ pathname: "/[id]", params: { id: post.id } }} asChild>
      <Pressable style={{ paddingVertical: 12, borderBottomWidth: 1, borderColor: "#eee" }}>
        <View style={{ flexDirection: "row" }}>
          {post.image_url && (
            <Image
              source={{ uri: post.image_url }}
              style={{ width: 100, height: 100, borderRadius: 8, marginRight: 12 }}
            />
          )}
          <Pressable
            onPress={(e) => {
              e.stopPropagation(); 
              toggleFavorite();
            }}
            style={{
              position: "absolute",
              top: -30,
              left: -12,
           
              borderRadius: 14,
              padding: 4,
            }}
          >
            <Text style={{ fontSize: 24, lineHeight: 22, textAlign: "center",   includeFontPadding: false, }}>
              {favorite ? "⭐" : "☆"}
            </Text>
          </Pressable>
   
        
        <View style={{ flex: 1 }}>
          <Text style={{ fontWeight: "bold", fontSize: 18, color: "#003366" }} numberOfLines={1}>
            🏢 {post.title}
          </Text>
          <Text style={{ color: "#666", fontSize: 15 }}>
            1차 분양 마감에 따른 추가 파격 조건 변경
          </Text>
          <Text style={{ fontSize: 15 }} numberOfLines={1}>
            {post.job_industry} · {post.job_category} · {formatToMan(post.contract_fee)}
          </Text>
          <Text style={{ fontSize: 15 }} numberOfLines={1}>
            {post.province} {post.city}
          </Text>

        </View>
      </View>
    </Pressable>
        </Link >
      );
}
function formatToMan(value?: string) {
  if (!value) return "";
  const num = parseInt(value.replace(/,/g, ""), 10);
  const man = num / 10000;
  return man % 1 === 0 ? `${man}만원` : `${man.toFixed(1)}만원`;
}