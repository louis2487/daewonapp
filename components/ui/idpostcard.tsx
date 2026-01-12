import { KAKAO_MAP_JS_KEY } from "@/constants/keys";
import { Link } from "expo-router";
import { useEffect, useState } from "react";
import {
  Dimensions,
  Image,
  Linking,
  Modal,
  Pressable,
  SafeAreaView,
  ScrollView,
  Text,
  View,
  useColorScheme,
} from "react-native";
import { Card } from "react-native-paper";
import type { Post } from "../../lib/api";
import BusinessIddPicker from "../BusinessIdPicker";
import WorkIdPicker from "../workIdPicker";
import NaverMap from "./navermap";
import ZoomableImage from "./ZoomableImage";

const screenWidth = Dimensions.get("window").width;

export default function Postcard_detail({ post }: { post: Post }) {
  const [showWorkModal, setShowWorkModal] = useState(false);
  const [showBizModal, setShowBizModal] = useState(false);
  const [imageZoomVisible, setImageZoomVisible] = useState(false);
  const BOTTOM_ACTION_BAR_HEIGHT = 66;

  const scheme = useColorScheme();
  const isDark = scheme === "dark";
  const colors = {
    background: "#E5C196",
    card: isDark ? "#1c1c1e" : "#f9f9f9",
    text: isDark ? "#fff" : "#000",
    border: isDark ? "#333" : "#ddd",
    primary: "#4A6CF7",
    link: isDark ? "#90caf9" : "blue",
  };
  const valueDark = { color: isDark ? "#fff" : "#000" } as const;

  const sectionCard = {
    borderRadius: 8,
    marginTop: 5,
    backgroundColor: colors.card,
    marginBottom: 0,
    borderWidth: 1,
    borderColor: colors.border,
  } as const;


  const sectionCard2 = {
    borderRadius: 0,
    borderBottomLeftRadius: 8,
    borderBottomRightRadius: 8,
    marginTop: 0,
    backgroundColor: colors.card,
    marginBottom: 0,
    borderWidth: 1,
    borderColor: colors.border,
  } as const;


  const label = { fontSize: 16, color: colors.text } as const;
  const sub = { color: isDark ? "#fff" : "#000" } as const;
  const welfareItems: { label: string; value: string }[] = [];
  if (post.pay_use) {
    welfareItems.push({
      label: "일비",
      value: post.pay_sup +"원"|| "지원",
    });
  }

  if (post.meal_use) {
    welfareItems.push({
      label: "케터링",
      value: post.meal_sup ? "지원" : "미지원",
    });
  }

  if (post.house_use) {
    welfareItems.push({
      label: "숙소",
      value: post.house_sup || "지원",
    });
  }

  if (post.item1_use && post.item1_type) {
    welfareItems.push({
      label: post.item1_type,
      value: post.item1_sup+"원" || "지원",
    });
  }

  if (post.item2_use && post.item2_type) {
    welfareItems.push({
      label: post.item2_type,
      value: post.item2_sup+"원" || "지원",
    });
  }

  if (post.item3_use && post.item3_type) {
    welfareItems.push({
      label: post.item3_type,
      value: post.item3_sup+"원" || "지원",
    });
  }

  if (post.item4_use && post.item4_type) {
    welfareItems.push({
      label: post.item4_type,
      value: post.item4_sup+"원" || "지원",
    });
  }

  const contactDigits = (post.agency_call ?? "").replace(/[^0-9]/g, "");
  const openPhone = async () => {
    if (!contactDigits) {
      alert("연락처가 없습니다.");
      return;
    }
    const url = `tel:${contactDigits}`;
    const canOpen = await Linking.canOpenURL(url);
    if (!canOpen) {
      alert("전화 앱을 열 수 없습니다.");
      return;
    }
    await Linking.openURL(url);
  };

  const openSms = async () => {
    if (!contactDigits) {
      alert("연락처가 없습니다.");
      return;
    }
    const url = `sms:${contactDigits}`;
    const canOpen = await Linking.canOpenURL(url);
    if (!canOpen) {
      alert("문자 앱을 열 수 없습니다.");
      return;
    }
    await Linking.openURL(url);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background, position: "relative" }}>
      <ScrollView
        style={{ backgroundColor: colors.background, paddingHorizontal: 10 }}
        contentContainerStyle={{ paddingBottom: BOTTOM_ACTION_BAR_HEIGHT + 16 }}
      >
        <Link href={{ pathname: "/[id]", params: { id: post.id } }} asChild>
          <Pressable
            style={{
              flex: 1,
              borderBottomWidth: 1,
              borderColor: colors.border,
              backgroundColor: colors.background,
            }}
          >
            <View
              style={{
                backgroundColor: colors.card,
                padding: 12,
                borderColor: colors.border,
                borderWidth: 1,
              }}
            >
              <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <Text style={{ fontWeight: "600", fontSize: 15, color: colors.text }}>
                  {post.author.username}
                </Text>
                <Text style={{ fontSize: 14, ...sub }}>
                  {new Date(post.created_at).toLocaleString()}
                </Text>
              </View>
            </View>


            {post.image_url && (
              <DynamicImage
                uri={post.image_url}
                onPress={() => setImageZoomVisible(true)}
              />
            )}

            <Card mode="elevated" style={sectionCard2}>
              <Card.Content>
                <Text style={{ fontSize: 24, fontWeight: "bold", color: colors.text }}>
                  {post.title}
                </Text>
              </Card.Content>
            </Card>

            <WorkIdPicker
              visible={showWorkModal}
              onClose={() => setShowWorkModal(false)}
              clientId={KAKAO_MAP_JS_KEY}
              initial={{
                address: post.workplace_address || "",
                lat: post.workplace_lat,
                lng: post.workplace_lng,
                zoom: 15,
              }}
            />
            <BusinessIddPicker
              visible={showBizModal}
              onClose={() => setShowBizModal(false)}
              clientId={KAKAO_MAP_JS_KEY}
              initial={{
                address: post.business_address || "",
                lat: post.business_lat,
                lng: post.business_lng,
                zoom: 15,
              }}
            />

            <Card mode="elevated" style={sectionCard}>
              <Card.Content>
                <Text style={{
                  fontSize: 16,
                  fontWeight: "bold",
                  color: post.highlight_color === "white" || post.highlight_color === "black" ?
                    valueDark.color : post.highlight_color
                }}>
                  {post.highlight_content}
                </Text>
              </Card.Content>
            </Card>

            {/* 업종/지역 */}
            <Card mode="elevated" style={sectionCard}>
              <Card.Content>
                <Text style={label}>
                  업종 : <Text style={valueDark}>{post.job_industry ?? "-"}</Text>
                </Text>
                <Text style={[label, { paddingTop: 15 }]}>
                  지역 : <Text style={valueDark}>{post.province} {post.city}</Text>
                </Text>
              </Card.Content>
            </Card>

            {/* 모집/금액 */}
            <Card mode="elevated" style={sectionCard}>
              <Card.Content>
                <Text style={label}>
                  모집 :{" "}
                  <Text style={valueDark}>
                    {[
                      post.total_use ? "총괄" : null,
                      post.branch_use ? "본부장" : null,
                      post.leader_use ? "팀장" : null,
                      post.member_use ? "팀원" : null,
                    ]
                      .filter(Boolean)
                      .join("/") || "미정"}
                  </Text>
                </Text>
                {post.total_use && (
                  <Text style={{ fontSize: 15, paddingTop: 15, color: colors.text }}>
                    총괄 :{" "}
                    <Text style={valueDark}>
                      {post.total_fee ? `${post.total_fee}원` : "협의"}
                    </Text>
                  </Text>
                )}
                {/* 본부장 */}
                {post.branch_use && (
                  <Text style={{ fontSize: 15, paddingTop: 15, color: colors.text }}>
                    본부장 :{" "}
                    <Text style={valueDark}>
                      {post.branch_fee ? `${post.branch_fee}원` : "협의"}
                    </Text>
                  </Text>
                )}

                {/* 팀장 */}
                {post.leader_use && (
                  <Text style={{ fontSize: 15, paddingTop: 15, color: colors.text }}>
                    팀장 :{" "}
                    <Text style={valueDark}>
                      {post.leader_fee ? `${post.leader_fee}원` : "협의"}
                    </Text>
                  </Text>
                )}

                {/* 팀원 */}
                {post.member_use && (
                  <Text style={{ fontSize: 15, paddingTop: 15, color: colors.text }}>
                    팀원 :{" "}
                    <Text style={valueDark}>
                      {post.member_fee ? `${post.member_fee}원` : "협의"}
                    </Text>
                  </Text>
                )}

              </Card.Content>
            </Card>

            {/* 회사 정보 */}
            <Card mode="elevated" style={sectionCard}>
              <Card.Content>
                <Text style={label}>
                  시행사 : <Text style={valueDark}>{post.company_developer ?? "-"}</Text>
                </Text>
                <Text style={[label, { paddingTop: 15 }]}>
                  시공사 : <Text style={valueDark}>{post.company_constructor ?? "-"}</Text>
                </Text>
                <Text style={[label, { paddingTop: 15 }]}>
                  신탁사 : <Text style={valueDark}>{post.company_trustee ?? "-"}</Text>
                </Text>
                <Text style={[label, { paddingTop: 15 }]}>
                  대행사 : <Text style={valueDark}>{post.company_agency ?? "-"}</Text>
                </Text>
              </Card.Content>
            </Card>

            {/* 근무후생 */}
            <Card mode="elevated" style={sectionCard}>
              <Card.Content>
                {welfareItems.length === 0 ? (
                  <Text style={[label]}>
                    <Text style={valueDark}>지원 없음</Text>
                  </Text>
                ) : (
                  welfareItems.map((item, index) => (
                    <Text
                      key={index}
                      style={[label, { paddingTop: index === 0 ? 0 : 15 }]}
                    >
                      {item.label} :{" "}
                      <Text style={valueDark}>{item.value}</Text>
                    </Text>
                  ))
                )}
              </Card.Content>
            </Card>

            {/* 상세 내용 (본문은 라벨/값 구조가 아니라 기존 유지) */}
            <Card mode="elevated" style={sectionCard}>
              <Card.Content>
                <Text
                  style={{
                    fontSize: 16,
                    marginBottom: 0,
                    lineHeight: 30,
                    color: colors.text,
                  }}
                >
                  {post.content ? String(post.content) : ""}
                </Text>
              </Card.Content>
            </Card>

            {/* 연락처 */}
            <Card mode="elevated" style={{ ...sectionCard, borderRadius: 4, marginBottom: 5 }}>
              <Card.Content>
                <Text style={label}>
                  {post.agent} : <Text style={valueDark}>{formatPhone(post.agency_call) ?? "-"}</Text>
                </Text>
              </Card.Content>
            </Card>

            {/* 사업지 주소 */}
            <View
              style={{
                marginBottom: 5,
                borderRadius: 8,
                backgroundColor: colors.card,
                borderWidth: 1,
                borderColor: colors.border,
              }}
            >
              <Text
                style={{
                  marginBottom: -10,
                  fontWeight: "bold",
                  fontSize: 18,
                  paddingHorizontal: 16,
                  marginTop: 16,
                  color: colors.text,
                }}
              >
                사업지 주소
              </Text>

              <NaverMap
                title=""
                placeholder="사업지 주소"
                address={post.business_address}
                lat={post.business_lat}
                lng={post.business_lng}
                under={2}
                onOpenModal={() => setShowBizModal(true)}
              />
            </View>

            {/* 근무지 주소 */}
            <View
              style={{
                marginBottom: 5,
                borderRadius: 8,
                backgroundColor: colors.card,
                borderWidth: 1,
                borderColor: colors.border,
              }}
            >
              <Text
                style={{
                  paddingTop: 16,
                  marginBottom: -10,
                  fontWeight: "bold",
                  fontSize: 18,
                  paddingHorizontal: 16,
                  color: colors.text,
                }}
              >
                근무지 주소
              </Text>

              <NaverMap
                title=""
                placeholder="근무지 주소"
                address={post.workplace_address}
                lat={post.workplace_lat}
                lng={post.workplace_lng}
                onOpenModal={() => setShowWorkModal(true)}
              />
            </View>
          </Pressable>
        </Link>
      </ScrollView>

      {/* 이미지 줌(핀치) 모달 */}
      <Modal
        visible={imageZoomVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setImageZoomVisible(false)}
      >
        <Pressable
          onPress={() => setImageZoomVisible(false)}
          style={{
            flex: 1,
            backgroundColor: "rgba(0,0,0,0.92)",
          }}
        >
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={{
              flex: 1,
              padding: 12,
            }}
          >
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
          </Pressable>
        </Pressable>
      </Modal>

      {/* 스크롤해도 사라지지 않는 하단 전화/문자 버튼 */}
      <View
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: BOTTOM_ACTION_BAR_HEIGHT,
          backgroundColor: colors.card,
          borderTopWidth: 1,
          borderTopColor: colors.border,
          paddingHorizontal: 12,
          paddingVertical: 10,
          justifyContent: "center",
        }}
      >
        <View style={{ flexDirection: "row" }}>
          <Pressable
            onPress={openPhone}
            disabled={!contactDigits}
            style={({ pressed }) => ({
              flex: 1,
              marginRight: 8,
              height: 40,
              borderRadius: 10,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: !contactDigits ? "#999" : "#2E7D32",
              opacity: pressed ? 0.85 : 1,
            })}
          >
            <Text style={{ color: "white", fontWeight: "700" }}>전화</Text>
          </Pressable>

          <Pressable
            onPress={openSms}
            disabled={!contactDigits}
            style={({ pressed }) => ({
              flex: 1,
              height: 40,
              borderRadius: 10,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: !contactDigits ? "#999" : "#1565C0",
              opacity: pressed ? 0.85 : 1,
            })}
          >
            <Text style={{ color: "white", fontWeight: "700" }}>문자</Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );

}

function DynamicImage({ uri, onPress }: { uri: string; onPress?: () => void }) {
  const [height, setHeight] = useState(200);
  const horizontalPadding = 10; // 
  const cardWidth = screenWidth - horizontalPadding * 2;

  useEffect(() => {
    Image.getSize(uri, (width, height) => {
      const scale = cardWidth / width; // 
      setHeight(height * scale);
    });
  }, [uri]);

  return (
    <Pressable
      onPress={onPress}
      style={{ alignSelf: "center" }}
    >
      <Image
        source={{ uri }}
        style={{
          width: cardWidth,
          height,
          resizeMode: "cover",
          alignSelf: "center",
        }}
      />
    </Pressable>
  );
}

const formatPhone = (num?: string) => {
  if (!num) return "-";
  const digits = num.replace(/[^0-9]/g, "");
  if (digits.startsWith("02")) return digits.replace(/(02)(\d{3,4})(\d{4})$/, "$1-$2-$3");
  if (digits.startsWith("01")) return digits.replace(/(\d{3})(\d{4})(\d{4})$/, "$1-$2-$3");
  return digits.replace(/(\d{3})(\d{3,4})(\d{4})$/, "$1-$2-$3");
};

function divideFee(str: string, divisor: number): string {
  const num = Number(str.replace(/,/g, ""));
  const result = num / divisor;
  return result.toLocaleString("ko-KR");
}
