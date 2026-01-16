import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Dimensions,
  Animated,
  Image,
  SafeAreaView,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Card } from "react-native-paper";
import type { Post } from "../../lib/api";
import BusinessIddPicker from "../BusinessIdPicker";

import NaverMap from "./navermap";
import { KAKAO_MAP_JS_KEY } from "@/constants/keys";
import ScrollNavigator from "../ScrollNavigator";

type Props = {
  post: Post;
};



export default function IdPostCard4({ post }: Props) {
  const [showBizModal, setShowBizModal] = useState(false);
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<any>(null);
  const scrollY = useRef(new Animated.Value(0)).current;
  const [contentHeight, setContentHeight] = useState(1);
  const [layoutHeight, setLayoutHeight] = useState(1);
  const getMetrics = useCallback(
    () => ({ contentHeight, layoutHeight }),
    [contentHeight, layoutHeight]
  );

  const colors = {
    // write4.tsx와 동일 톤
    background: "#E5C196",
    card: "#fff",
    text: "#000",
    border: "#000",
    primary: "#4A6CF7",
    subText: "#666",
    badge: "#eef2ff",
  };

  const cardBase = {
    marginHorizontal: 10,
    borderRadius: 8,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  } as const;

  const sectionCard = {
    marginHorizontal: 10,
    marginTop: 10,

    borderRadius: 8,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  } as const;

  const createdAtText = post.created_at
    ? new Date(post.created_at).toLocaleString("ko-KR")
    : undefined;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <Animated.ScrollView
        ref={scrollRef}
        style={{ backgroundColor: colors.background }}
        contentContainerStyle={{ paddingBottom: 120 }}
        showsVerticalScrollIndicator={false}
        onContentSizeChange={(_, h) => setContentHeight(h)}
        onLayout={(e) => setLayoutHeight(e.nativeEvent.layout.height)}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: false }
        )}
        scrollEventThrottle={16}
      >
        <Card
          mode="elevated"
          style={{
            marginHorizontal: 10,
            marginTop: 10,
            borderRadius: 12,
            backgroundColor: colors.card,
            borderWidth: 1,
            borderColor: colors.border,
            overflow: "hidden", // ⭐ 핵심
          }}
        >
          {/* 1️⃣ 저자 + 날짜 */}
          {(post.author?.username || createdAtText) && (
            <View
              style={{
                paddingHorizontal: 16,
                paddingVertical: 12,
                flexDirection: "row",
                justifyContent: "space-between",
              }}
            >
              <Text
                style={{
                  fontWeight: "600",
                  fontSize: 15,
                  color: colors.text,
                }}
              >
                {post.author?.username ?? "광고"}
              </Text>

              {createdAtText && (
                <Text
                  style={{
                    fontSize: 13,
                    color: colors.subText,
                  }}
                >
                  {createdAtText}
                </Text>
              )}
            </View>
          )}

          {post.image_url && <DynamicImage uri={post.image_url} />}

          {/* 3️⃣ 제목 + 현장 한마디 */}
          <View style={{ padding: 16 }}>
            <Text
              style={{
                fontSize: 22,
                fontWeight: "bold",
                color: colors.text,
                lineHeight: 30,
                marginBottom: post.highlight_content ? 6 : 0,
              }}
            >
              {post.title}
            </Text>

            {post.highlight_content && (
              <Text
                style={{
                  fontSize: 14,
                  fontWeight: "600",
                  color: colors.primary,
                }}
              >
                {post.highlight_content}
              </Text>
            )}
          </View>
        </Card>

        <Card mode="elevated" style={{
          marginHorizontal: 10,
          marginTop: 10,
          borderRadius: 8,
          backgroundColor: colors.card,
          borderWidth: 1,
          borderColor: colors.border,
        }}>
          <Card.Content>
            <Text
              style={{
                fontSize: 18,
                fontWeight: "bold",
                color: colors.text,
                marginBottom: 12,
              }}
            >
              광고 정보
            </Text>

            {/* 상호명 */}
            {post.company_agency && (
              <Text
                style={{
                  fontSize: 16,
                  color: colors.text,
                  marginBottom: 8,
                }}
              >
                상호명 : {post.company_agency}
              </Text>
            )}

            {/* 담당자 */}
            {post.agent && (
              <Text
                style={{
                  fontSize: 16,
                  color: colors.text,
                  marginBottom: 8,
                }}
              >
                담당자 : {post.agent}
              </Text>
            )}

            {/* 연락처 */}
            {post.agency_call && (
              <Text
                style={{
                  fontSize: 16,
                  color: colors.text,
                  marginBottom: 8,
                }}
              >
                연락처 : {post.agency_call}
              </Text>
            )}

            {/* 업무 */}
            {post.job_industry && (
              <Text
                style={{
                  fontSize: 16,
                  color: colors.text,
                  marginBottom: 8,
                }}
              >
                업무 분류 : {post.job_industry}
              </Text>
            )}

            {/* 업무1*/}
            {post.item1_use && (
              <Text
                style={{
                  fontSize: 16,
                  color: colors.text,
                  marginBottom: 8,
                }}
              >
                업무1 : {post.item1_sup}
              </Text>
            )}

            {/* 업무2*/}
            {post.item2_use && (
              <Text
                style={{
                  fontSize: 16,
                  color: colors.text,
                  marginBottom: 8,
                }}
              >
                업무2 : {post.item2_sup}
              </Text>
            )}

            {/* 업무3*/}
            {post.item3_use && (
              <Text
                style={{
                  fontSize: 16,
                  color: colors.text,
                  marginBottom: 8,
                }}
              >
                업무3 : {post.item3_sup}
              </Text>
            )}

            {/* 업무4*/}
            {post.item4_use && (
              <Text
                style={{
                  fontSize: 16,
                  color: colors.text,
                  marginBottom: 8,
                }}
              >
                업무4 : {post.item4_sup}
              </Text>
            )}

          </Card.Content>
        </Card>

        {/* 상세 내용 */}
        <Card mode="elevated" style={{ ...sectionCard }}>
          <Card.Content>
            <Text
              style={{
                color: colors.text,
                fontSize: 18,
                fontWeight: "bold",
                marginBottom: 12,
              }}
            >
              상세 내용
            </Text>
            <Text style={{ color: colors.text, lineHeight: 22, fontSize: 16, }}>
              {post.content}
            </Text>
          </Card.Content>
        </Card>


        {/* 사업지 주소 (광고 상세도 현장 상세와 동일 레이아웃) */}
        <View
          style={{
            marginHorizontal: 10,
            marginTop: 10,
            borderRadius: 8,
            backgroundColor: colors.card,
            borderWidth: 1,
            marginBottom: 10,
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

        {/* 커스텀 스크롤(우측 스크롤바 + 상/하 이동 버튼) */}
        <ScrollNavigator
          scrollY={scrollY}
          getMetrics={getMetrics}
          rightOffset={0}
          onTop={() => scrollRef.current?.scrollTo({ y: 0, animated: true })}
          onBottom={() =>
            scrollRef.current?.scrollTo({
              y: Math.max(contentHeight - layoutHeight, 0),
              animated: true,
            })
          }
          bottomOffset={insets.bottom + 8}
          topOffset={0}
          trackOpacity={0.22}
          thumbOpacity={0.9}
          thumbColor="#FF0000"
          barWidth={4}
        />

      </Animated.ScrollView>
    </SafeAreaView>
  );
}
function DynamicImage({ uri }: { uri: string }) {
  const [height, setHeight] = useState(200);

  useEffect(() => {
    Image.getSize(
      uri,
      (width, height) => {
        const screenWidth = Dimensions.get("window").width;
        const cardHorizontalMargin = 10 * 2; // Card marginHorizontal
        const cardWidth = screenWidth - cardHorizontalMargin;

        const scale = cardWidth / width;
        setHeight(height * scale);
      },
      () => {
        // 실패 시 fallback
        setHeight(200);
      }
    );
  }, [uri]);

  return (
    <Image
      source={{ uri }}
      resizeMode="cover"
      style={{
        width: "100%",
        height,
      }}
    />
  );
}




