import { Link } from "expo-router";
import React, { useState } from "react";
import { Image, Modal, Pressable, Text, View } from "react-native";
import type { Post } from "../../lib/api";
import Heart from "./heart";
import ZoomableImage from "./ZoomableImage";
export default function Postcard({ post, disableImageZoom = false }: { post: Post; disableImageZoom?: boolean }) {
  const [isSingleLine, setIsSingleLine] = useState(false);
  const [imageZoomVisible, setImageZoomVisible] = useState(false);

  return (
    <>
      <Link href={{ pathname: "/[id]", params: { id: post.id } }} asChild>
        <Pressable style={{ paddingVertical: 0, borderWidth: 1, borderColor: "#eee", position: "relative" }}>

          <Heart
            postId={post.id}
            postLiked={post.liked}
            style={{
              position: "absolute",
              top: 50,
              right: 3,
              zIndex: 10,
            }}
          />
          <View style={{ flexDirection: "row" }}>
            {post.image_url && (
              disableImageZoom ? (
                <Image
                  source={{ uri: post.image_url }}
                  style={{ width: 100, height: 100, borderRadius: 4, margin: 6, marginBottom: 0 }}
                />
              ) : (
                <Pressable
                  onPress={(e) => {
                    // Link(부모 Pressable)로 네비게이션되는 걸 막고, 이미지 줌만 열기
                    (e as any)?.stopPropagation?.();
                    setImageZoomVisible(true);
                  }}
                  style={{ width: 100, height: 100, borderRadius: 4, margin: 6, marginBottom: 0, overflow: "hidden" }}
                >
                  <Image
                    source={{ uri: post.image_url }}
                    style={{ width: "100%", height: "100%" }}
                  />
                </Pressable>
              )
            )}
            <View style={{ flex: 1 }}>
              <View style={{ paddingTop: isSingleLine ? 5 : 2, minHeight: isSingleLine ? 28 : 55, justifyContent: isSingleLine ? "center" : "flex-start", }}>
                <Text
                  style={{ fontWeight: "bold", fontSize: 19, color: "black" }}
                  numberOfLines={2}
                  ellipsizeMode="tail"
                  onTextLayout={(e) => {
                    const lines = e.nativeEvent.lines.length;
                    setIsSingleLine(lines === 1);
                  }}>
                  {post.title}
                </Text>
              </View>

              <Text
                allowFontScaling={false}
                style={{
                  fontSize: 17,
                  color: "#003366",
                  fontWeight: "bold",
                  // 줄이 2줄일때(=isSingleLine이 false면) 살짝 더 아래로 내려서 모집줄과 좀 더 가까워지도록
                  marginTop: isSingleLine ? 20 : 6,
                }}
                numberOfLines={1}
              >
                {post.job_industry}/{simpleProvince(post.province)}/{post.city}
              </Text>

              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  // 모집+수수료 줄을 미세하게 올리기 위해 marginTop을 -1로 조정 (기존 2)
                  marginTop: -1,
                }}
              >
                <Text style={{ fontSize: 17, color: "#8B0000", fontWeight: "bold", marginTop: 0 }} numberOfLines={1}>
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
          <Text style={{ color: post.highlight_color, fontSize: 16, fontWeight: "bold", marginStart: 5 }}
            numberOfLines={1}
          >
            {post.highlight_content}
          </Text>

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