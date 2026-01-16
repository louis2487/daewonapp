import { Link } from "expo-router";
import React, { useState } from "react";
import { Image, Modal, Pressable, Text, View } from "react-native";
import type { Post } from "../../lib/api";
import Heart from "./heart2";
import ZoomableImage from "./ZoomableImage";
export default function Postcard({ post, disableImageZoom = false }: { post: Post; disableImageZoom?: boolean }) {
  const [imageZoomVisible, setImageZoomVisible] = useState(false);

  return (
    <>
      <Link href={{ pathname: "/[id]", params: { id: post.id } }} asChild>
        <Pressable style={{ paddingVertical: 0, backgroundColor: "white", position: "relative", }}>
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
              disableImageZoom ? (
                <Image
                  source={{ uri: post.image_url }}
                  style={{ width: 70, height: 70, borderRadius: 4, margin: 4, marginBottom: 4 }}
                />
              ) : (
                <Pressable
                  onPress={(e) => {
                    (e as any)?.stopPropagation?.();
                    setImageZoomVisible(true);
                  }}
                  style={{ width: 70, height: 70, borderRadius: 4, margin: 4, marginBottom: 4, overflow: "hidden" }}
                >
                  <Image
                    source={{ uri: post.image_url }}
                    style={{ width: "100%", height: "100%" }}
                  />
                </Pressable>
              )
            )}
            <View style={{ flex: 1 }}>
              <Text style={{
                fontWeight: "bold",
                fontSize: 18,
                color: "black",
                marginTop: 2,
              }}
                numberOfLines={1}
              >
                {post.title}
              </Text>

              <Text style={{
                fontSize: 15,
                color: "#003366",
                fontWeight: "bold",
                marginTop: 6,
                lineHeight: 17,
              }}
                numberOfLines={1}>
                {post.job_industry}/{simpleProvince(post.province)}/{post.city}
              </Text>

              <View
                style={{
                  flexDirection: "row",

                }}
              >
                <Text style={{ fontSize: 15, color: "#8B0000", fontWeight: "bold", marginTop: 0, lineHeight: 17, }} numberOfLines={1}>
                  {[
                    post.total_use ? "총괄" : null,
                    post.branch_use ? "본부장" : null,
                    post.leader_use ? "팀장" : null,
                    post.member_use ? "팀원" : null,
                  ]
                    .filter(Boolean)
                    .join("/") || "미정"}
                  {post.total_use ? "/" + formatToMan(post.total_fee) : ""}
                  {post.branch_use ? "/" + formatToMan(post.branch_fee) : ""}
                  {post.leader_use ? "/" + formatToMan(post.leader_fee) : ""}
                  {post.member_use ? "/" + formatToMan(post.member_fee) : ""}
                </Text>
              </View>
            </View>
          </View>
        </Pressable>
      </Link >

      {/* 목록 썸네일 확대(핀치 줌) */}
      {!disableImageZoom ? (
        <Modal
          visible={imageZoomVisible}
          transparent
          animationType="fade"
          onRequestClose={() => setImageZoomVisible(false)}
        >
          <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.92)" }}>
            {/* backdrop */}
            <Pressable
              onPress={() => setImageZoomVisible(false)}
              style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0 }}
            />
            {/* content (gesture-friendly) */}
            <View style={{ flex: 1, padding: 12 }}>
              <View style={{ flex: 1, borderRadius: 14, overflow: "hidden" }}>
                {post.image_url ? <ZoomableImage uri={post.image_url} /> : null}
              </View>
              <Pressable
                onPress={() => setImageZoomVisible(false)}
                style={{
                  position: "absolute",
                  top: 18,
                  right: 18,
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                  borderRadius: 999,
                  backgroundColor: "rgba(255,255,255,0.12)",
                  borderWidth: 1,
                  borderColor: "rgba(255,255,255,0.18)",
                }}
              >
                <Text style={{ color: "#fff", fontWeight: "800" }}>닫기</Text>
              </Pressable>
            </View>
          </View>
        </Modal>
      ) : null}
    </>
  );
}
function formatToMan(value?: string) {
  if (!value) return "";
  const num = parseInt(value.replace(/,/g, ""), 10);
  const man = num / 10000;
  return man % 1 === 0 ? `${man}` : `${man.toFixed(1)}`;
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