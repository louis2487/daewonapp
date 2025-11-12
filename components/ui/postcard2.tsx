import { Link } from "expo-router";
import { Image, Pressable, Text, View } from "react-native";
import type { Post } from "../../lib/api";
import Heart from "./heart2";
export default function Postcard({ post }: { post: Post }) {

  return (
    <Link href={{ pathname: "/[id]", params: { id: post.id } }} asChild>
         <Pressable style={{ paddingVertical: 0, backgroundColor:"white", position: "relative", }}>
        <Heart
         postId={post.id}
          postLiked={post.liked} 
          style={{
            position: "absolute",
            top: 23,
            right: 3,
            zIndex: 10,
          }}
        />
        <View style={{ flexDirection: "row" }}>
          {post.image_url && (
            <Image
              source={{ uri: post.image_url }}
              style={{ width: 70, height: 70, borderRadius: 4, margin: 4, marginBottom: 4 }}
            />
          )}
          <View style={{ flex: 1 }}>
            <Text style={{ fontWeight: "bold", fontSize: 17, color: "black",includeFontPadding: false }} allowFontScaling={false} numberOfLines={1}>
              {post.title}
            </Text>

            <Text style={{ fontSize: 15, color: "#003366", fontWeight: "bold", marginTop: 4 }} numberOfLines={1}>
              {post.job_industry}/{simpleProvince(post.province)}/{post.city}
            </Text>

            <View
              style={{
                flexDirection: "row",
                marginTop: 3,
              }}
            >
              <Text style={{ fontSize: 15, color: "#8B0000", fontWeight: "bold" }} numberOfLines={1}>
                {post.job_category}/{formatToMan(post.contract_fee)}
              </Text>
            </View>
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
function simpleProvince(p?: string) {
  if (!p) return "";

  const map: Record<string, string> = {
    "충청북도": "충북",
    "충청남도": "충남",
    "경상북도": "경북",
    "경상남도": "경남",
    "전라북도": "전북",
    "전라남도": "전남",
    "강원도": "강원"
  };
  if (map[p]) return map[p];

  return p.replace(/(특별시|광역시|자치시|자치도|특별자치도|도|특별자치시)$/g, "");
}