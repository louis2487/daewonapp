import React, { useState } from "react";
import {
  Image,
  Linking,
  SafeAreaView,
  ScrollView,
  Text,
  View,
  useColorScheme
} from "react-native";
import { Card } from "react-native-paper";
import type { Post } from "../../lib/api";
import BusinessIddPicker from "../BusinessIdPicker";

import NaverMap from "./navermap";

type Props = {
  post: Post;
};

const WORK_ROLES = ["업무1", "업무2", "업무3", "업무4"] as const;

export default function IdPostCard4({ post }: Props) {
  const scheme = useColorScheme();
  const isDark = scheme === "dark";
  const [showBizModal, setShowBizModal] = useState(false);
  const colors = {
    background: isDark ? "#000" : "#fff",
    card: isDark ? "#1c1c1e" : "#fff",
    text: isDark ? "#fff" : "#000",
    border: isDark ? "#333" : "#ddd",
    primary: "#4A6CF7",
    subText: isDark ? "#9ba0a6" : "#666",
    badge: isDark ? "#2f3b52" : "#eef2ff",
  };

  const sectionCard = {
    marginHorizontal: 10,
    marginTop: 10,
    marginBottom: 5,
    borderRadius: 8,
    backgroundColor: colors.card,
    borderColor: colors.border,
  } as const;


  const callAgent = () => {
    if (post.agency_call) {
      Linking.openURL(`tel:${post.agency_call.replace(/[^0-9]/g, "")}`);
    }
  };

  const createdAtText = post.created_at
    ? new Date(post.created_at).toLocaleString("ko-KR")
    : undefined;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView
        style={{ backgroundColor: colors.background }}

      >
        {/* 헤더: 작성자 / 날짜 */}
        {(post.author?.username || createdAtText) && (
          <Card mode="elevated" style={{
            marginHorizontal: 10,
            marginTop: 10,
            marginBottom: 1,
            borderRadius: 8,
            backgroundColor: colors.card,
            borderColor: colors.border,
          }}>
            <Card.Content>
              <View
                style={{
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
            </Card.Content>
          </Card>
        )}

        {/* 메인 이미지 */}
        {post.image_url && (
          <View style={{ marginHorizontal: 10 }}>
            <Image
              source={{ uri: post.image_url }}
              style={{
                width: "100%",
                height: 220,
                borderRadius: 10,
              }}
              resizeMode="cover"
            />
          </View>
        )}

        {/* 제목 + 광고 한마디 */}
        <Card mode="elevated" style={{
          marginHorizontal: 10,
          marginTop: -15,
          marginBottom: 5,
          borderRadius: 8,
          backgroundColor: colors.card,
          borderColor: colors.border,
        }}>
          <Card.Content style={{ paddingVertical: 14 }}>

            {/* 제목 */}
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
                  marginBottom: 6,
                }}
              >
                {post.highlight_content}
              </Text>
            )}
          </Card.Content>
        </Card>

        <Card mode="elevated" style={{
          marginHorizontal: 10,
          marginTop: 10,
          marginBottom: 10,
          borderRadius: 8,
          backgroundColor: colors.card,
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



        {/* 사업지 주소 (광고 상세도 현장 상세와 동일 레이아웃) */}
        <View
          style={{
            marginHorizontal: 10,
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

        <BusinessIddPicker
          visible={showBizModal}
          onClose={() => setShowBizModal(false)}
          clientId="eifczgze0p"
          initial={{
            address: post.business_address || "",
            lat: post.business_lat,
            lng: post.business_lng,
            zoom: 15,
          }}
        />
        {/* 상세 내용 */}
        <Card mode="elevated" style={{ ...sectionCard, marginBottom: 20 }}>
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
      </ScrollView>
    </SafeAreaView>
  );
}




