import { Link } from "expo-router";
import React, { useState } from "react";
import { Image, Pressable, Text, View } from "react-native";
import type { Post } from "../../lib/api";
import Heart from "./heart";
export default function Postcard({ post }: { post: Post }) {
  const [isSingleLine, setIsSingleLine] = useState(false);

  return (
    <Link href={{ pathname: "/[id]", params: { id: post.id } }} asChild>
      <Pressable style={{ paddingVertical: 0, borderWidth: 1, borderColor: "#eee", position: "relative" }}>

        <Heart
          postId={post.id}
          defaultLiked={post.liked === true}
          style={{
            position: "absolute",
            top: 50,
            right: 3,
            zIndex: 10,
          }}

        />

        <View style={{ flexDirection: "row" }}>
          {post.image_url && (
            <Image
              source={{ uri: post.image_url }}
              style={{ width: 100, height: 100, borderRadius: 4, margin: 6, marginBottom: 0 }}
            />
          )}
          <View style={{ flex: 1 }}>
            <View style={{ paddingTop: isSingleLine ? 5 : 0, minHeight: isSingleLine ? 28 : 55, justifyContent: isSingleLine ? "center" : "flex-start", }}>
              <Text style={{ fontWeight: "bold", fontSize: 19, color: "black" }} numberOfLines={2} ellipsizeMode="tail"
                onTextLayout={(e) => {
                  const lines = e.nativeEvent.lines.length;
                  setIsSingleLine(lines === 1);
                }}>
                {post.title}
              </Text></View>

            <Text allowFontScaling={false} style={{ fontSize: 17, color: "#003366", fontWeight: "bold", marginTop: isSingleLine ? 20 : 0, includeFontPadding: false }} numberOfLines={1}>
              {post.job_industry}/{simpleProvince(post.province)}/{post.city}
            </Text>

            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                marginTop: 2,
              }}
            >
              <Text style={{ fontSize: 17, color: "#8B0000", fontWeight: "bold", marginTop: 0 }} numberOfLines={1}>
                {post.job_category}/{formatToMan(post.contract_fee)}
              </Text>
            </View>
          </View>
        </View>
        <Text style={{ color: "#666", fontSize: 16, fontWeight: "bold", marginStart: 10 }}>
          1차 분양 마감에 따른 추가 파격 조건 변경
        </Text>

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