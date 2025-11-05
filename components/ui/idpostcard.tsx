import { Link } from "expo-router";
import { useEffect, useState } from "react";
import {
  Dimensions,
  Image,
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

const screenWidth = Dimensions.get("window").width;

export default function Postcard_detail({ post }: { post: Post }) {
  const [showWorkModal, setShowWorkModal] = useState(false);
  const [showBizModal, setShowBizModal] = useState(false);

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
  const valueDark = {color: isDark ? "#fff" : "#000" } as const; 

  const sectionCard = {
    borderRadius: 8,
    marginTop: 5,
    backgroundColor: colors.card,
    marginBottom: 0,
    borderWidth: 1,
    borderColor: colors.border,
  } as const;


  const sectionCard2 = {
    borderRadius:0,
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

 return (
  <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
    <ScrollView style={{ backgroundColor: colors.background , paddingHorizontal: 10}}>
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
          
      
          {post.image_url && <DynamicImage uri={post.image_url} />}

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
            clientId="eifczgze0p"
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
            clientId="eifczgze0p"
            initial={{
              address: post.business_address || "",
              lat: post.business_lat,
              lng: post.business_lng,
              zoom: 15,
            }}
          />

          <Card mode="elevated" style={sectionCard}>
            <Card.Content>
              <Text style={{ fontSize: 16, fontWeight: "bold", color: colors.text }}>
                1차 분양 마감에 따른 추가 파격 조건 변경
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
                모집 : <Text style={valueDark}>{post.job_category ?? "-"}</Text>
              </Text>
              <Text style={{ fontSize: 15, paddingTop: 15, color: colors.text }}>
                본부장 : <Text style={valueDark}>미정</Text>
              </Text>
              <Text style={{ fontSize: 15, paddingTop: 15, color: colors.text }}>
                팀장 : <Text style={valueDark}>{divideFee(post.contract_fee ?? "-", 2)}원</Text>
              </Text>
              <Text style={{ fontSize: 15, paddingTop: 15, color: colors.text }}>
                팀원 : <Text style={valueDark}>{post.contract_fee ?? "-"}원</Text>
              </Text>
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

          {/* 후생 */}
          <Card mode="elevated" style={sectionCard}>
            <Card.Content>
              <Text style={label}>
                일비 : <Text style={valueDark}>{post.pay_support ? "지원" : "미지원"}</Text>
              </Text>
              <Text style={[label, { paddingTop: 15 }]}>
                식비 : <Text style={valueDark}>{post.meal_support ? "지원" : "미지원"}</Text>
              </Text>
              <Text style={[label, { paddingTop: 15 }]}>
                숙소 : <Text style={valueDark}>{post.house_support ? "지원" : "미지원"}</Text>
              </Text>
            </Card.Content>
          </Card>

          {/* 상세 내용 (본문은 라벨/값 구조가 아니라 기존 유지) */}
          <Card mode="elevated" style={sectionCard}>
            <Card.Content>
              <Text
                style={{
                  fontSize: 16,
                  marginBottom: 0,
                  paddingTop: 8,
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
                이건호 본부장 : <Text style={valueDark}>{formatPhone(post.agency_call) ?? "-"}</Text>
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
  </SafeAreaView>
);

}

function DynamicImage({ uri }: { uri: string }) {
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
    <Image
      source={{ uri }}
      style={{
        width: cardWidth,
        height,
        resizeMode: "cover",
  
        alignSelf: "center",      
        
      }}
    />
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
