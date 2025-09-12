import { Link } from "expo-router";
import { Image, Pressable, Text, View } from "react-native";
import type { Post } from "../../lib/api";

export default function Postcard({ post }: { post: Post }) {
  return (
        <Link href={{ pathname: "/[id]", params: { id: post.id } }} asChild>
          <Pressable style={{ padding: 12, borderBottomWidth: 1, borderColor: "#eee" }}>
            <View style={{ flexDirection: "row" }}>
              {post.image_url && (
                <Image
                  source={{ uri: post.image_url }}
                  style={{ width: 100, height: 100, borderRadius: 8, marginRight: 12 }}
                />
              )}
    
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: "bold", fontSize: 18 }} numberOfLines={1}>
                  {post.title}
                </Text>
                <Text style={{ fontSize: 15 }} numberOfLines={1}>
                  {post.job_category} · {post.job_industry} · {formatToMan(post.contract_fee)}
                </Text>
                <Text style={{  fontSize: 15 }} numberOfLines={1}>
                 {post.province} {post.city}
                </Text>
                <Text style={{ color: "#666", fontSize: 12, marginTop: 6}}>
                  {post.author.username} · {new Date(post.created_at).toLocaleString()}
                </Text>
              </View>
            </View>
          </Pressable>
        </Link>
      );
}
function formatToMan(value?: string) {
  if (!value) return "";
  const num = parseInt(value.replace(/,/g, ""), 10);
  const man = num / 10000;
  return man % 1 === 0 ? `${man}만원` : `${man.toFixed(1)}만원`;
}