import { Link } from "expo-router";
import { useEffect, useState } from "react";
import { Dimensions, Image, Pressable, SafeAreaView, ScrollView, Text, View } from "react-native";
import { Card, Divider } from "react-native-paper";
import type { Post } from "../../lib/api";
import BusinessIddPicker from "../BusinessIdPicker";
import WorkIdPicker from "../workIdPicker";
import NaverMap from "./navermap";
const screenWidth = Dimensions.get("window").width;

export default function Postcard_detail({ post }: { post: Post }) {
  const [showWorkModal, setShowWorkModal] = useState(false);
  const [showBizModal, setShowBizModal] = useState(false);

  return (
    <SafeAreaView style={{ flex: 1, paddingBottom: 50 }}>
      <ScrollView>
        <Link href={{ pathname: "/[id]", params: { id: post.id } }} asChild>
          <Pressable style={{ flex: 1, borderBottomWidth: 1, borderColor: "#6A5ACD", backgroundColor: "#003366" }}>

            <View style={{ backgroundColor: "#fff", padding: 12, borderColor: "black", borderWidth: 1 }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <Text style={{ fontWeight: "600", fontSize: 15 }}>{post.author.username}</Text>
                <Text style={{ color: "#666", fontSize: 14 }}>{new Date(post.created_at).toLocaleString()}</Text>
              </View>
              <Text style={{ fontSize: 24, marginTop: 8, fontWeight: "bold" }}>{post.title}</Text>
            </View>

            {post.image_url && (
              <DynamicImage uri={post.image_url} />
            )}

            <WorkIdPicker
              visible={showWorkModal}
              onClose={() => setShowWorkModal(false)}
              clientId="eifczgze0p"
              initial={{
                address: post.workplace_address || "",
                lat: post.workplace_lat,
                lng: post.workplace_lng,
                zoom: 15
              }}
            />

            <BusinessIddPicker visible={showBizModal}
              onClose={() => setShowBizModal(false)}
              clientId="eifczgze0p"
              initial={{
                address: post.business_address || "",
                lat: post.business_lat,
                lng: post.business_lng,
                zoom: 15
              }}
            />

            <Card mode="elevated" style={{ borderRadius: 8, marginTop: 5, backgroundColor: "#fff", marginBottom: 0 }}>
              <Divider style={{ marginEnd: 20, height: 1, backgroundColor: "#999" }} />
              <Card.Content>
                <Text style={{ fontSize: 16, paddingTop: 15, color:"#DAA520", fontWeight:700 }}>현장 한마디 : 1차 분양 마감에 따른 추가 파격 조건 변경</Text>
              </Card.Content>
            </Card>

            <Card mode="elevated" style={{ borderRadius: 8, marginTop: 5, backgroundColor: "#fff", marginBottom: 0 }}>
              <Divider style={{ marginEnd: 20, height: 1, backgroundColor: "#999" }} />
              <Card.Content>
                <Text style={{ fontSize: 16, paddingTop: 15 }}>업종 : {post.job_industry ?? "-"} </Text>
                <Text style={{ fontSize: 16, paddingTop: 15 }}>지역 : {post.province} {post.city}</Text>
              </Card.Content>
            </Card>

            <Card mode="elevated" style={{ borderRadius: 8, marginTop: 5, backgroundColor: "#fff", marginBottom: 0 }}>
              <Divider style={{ marginEnd: 20, height: 1, backgroundColor: "#999" }} />
              <Card.Content>

                <Text style={{ fontSize: 16, paddingTop: 15 }}>직종 : {post.job_category ?? "-"}</Text>
                <Text style={{ fontSize: 16, paddingTop: 15 }}>본부장 : 미정</Text>
                <Text style={{ fontSize: 16, paddingTop: 15 }}>팀장 : {divideFee(post.contract_fee ?? "-", 2)}원</Text>
                <Text style={{ fontSize: 16, paddingTop: 15 }}>팀원 : {post.contract_fee ?? "-"}원 </Text>
              </Card.Content>
            </Card>



            <Card mode="elevated" style={{ borderRadius: 8, marginTop: 5, backgroundColor: "#fff" }}>
              <Divider style={{ marginEnd: 20, height: 1, backgroundColor: "#999" }} />
              <Card.Content>
                <Text style={{ fontSize: 16, paddingTop: 15 }}>시행사: {post.company_developer ?? "-"}</Text>
                <Text style={{ fontSize: 16, paddingTop: 15 }}>시공사: {post.company_constructor ?? "-"}</Text>
                <Text style={{ fontSize: 16, paddingTop: 15 }}>신탁사: {post.company_trustee ?? "-"}</Text>
                <Text style={{ fontSize: 16, paddingTop: 15 }}>대행사: {post.company_agency ?? "-"}</Text>

              </Card.Content>
            </Card>

            <Card mode="elevated" style={{ borderRadius: 8, marginTop: 5, backgroundColor: "#fff", marginBottom: 0 }}>
              <Divider style={{ marginEnd: 20, height: 1, backgroundColor: "#999" }} />
              <Card.Content>
                <Text style={{ fontSize: 16, paddingTop: 15 }}>일비: {post.pay_support ? "지원" : "미지원"}</Text>
                <Text style={{ fontSize: 16, paddingTop: 15 }}>식비: {post.meal_support ? "지원" : "미지원"}</Text>
                <Text style={{ fontSize: 16, paddingTop: 15 }}>숙소: {post.house_support ? "지원" : "미지원"}</Text>
              </Card.Content>
            </Card>





            <Card mode="elevated" style={{ borderRadius: 8, marginTop: 5, backgroundColor: "#fff", marginBottom: 0 }}>
              <Divider style={{ marginEnd: 20, height: 1, backgroundColor: "#999" }} />
              <Card.Content>
                <Text style={{ fontSize: 16, marginTop: 10, marginBottom: 0, paddingTop: 8 , lineHeight: 30,    }}>{post.content}</Text>
              </Card.Content>
            </Card>

            <Card mode="elevated" style={{ borderRadius: 4, marginTop: 5, backgroundColor: "#fff", marginBottom: 5 }}>
              <Divider style={{ marginEnd: 20, height: 1, backgroundColor: "#999" }} />
              <Card.Content>
                <Text style={{ fontSize: 16, paddingTop: 15 }}>이건호 본부장 : {formatPhone(post.agency_call) ?? "-"}</Text>
              </Card.Content>
            </Card>


            <View
              style={{
                marginBottom: 5,
                borderRadius: 8,
                backgroundColor: "#fff",
                shadowColor: "#000",
                shadowOpacity: 0.1,
           
                shadowRadius: 6,
              }}
            >
              <Text style={{
                paddingTop: 16,
                marginBottom: -10,
                fontWeight: "bold",
                fontSize: 18,
                paddingHorizontal: 16,

              }}>
                근무지 주소
              </Text>

              <NaverMap
                title=""
                placeholder="근무지 주소"
                address={post.workplace_address}
                lat={post.workplace_lat}
                lng={post.workplace_lng}
                onOpenModal={() => setShowWorkModal(true)} />
            </View>

            <View
              style={{
                marginBottom: 5,
                borderRadius: 8,
                backgroundColor: "#fff",
                shadowColor: "#000",
                shadowOpacity: 0.1,
                shadowRadius: 6,
              }}
            >
              <Text style={{
                marginBottom: -10,
                fontWeight: "bold",
                fontSize: 18,
                paddingHorizontal: 16,
                marginTop: 16,
              }}>
                사업지 주소
              </Text>

              <NaverMap
                title=""
                placeholder="사업지 주소"
                address={post.business_address}
                lat={post.business_lat}
                lng={post.business_lng}
                under={2}
                onOpenModal={() => setShowBizModal(true)} />
            </View>

          </Pressable>
        </Link>
      </ScrollView>
    </SafeAreaView>
  );
}

function DynamicImage({ uri }: { uri: string }) {
  const [height, setHeight] = useState(200);

  useEffect(() => {
    Image.getSize(uri, (width, height) => {
      const scale = screenWidth / width;
      setHeight(height * scale);
    });
  }, [uri]);

  return (
    <Image
      source={{ uri }}
      style={{
        width: screenWidth,
        height,
        resizeMode: "cover",
        alignSelf: "center"
      }}
    />
  );
}
const formatPhone = (num?: string) => {
  if (!num) return "-";
  const digits = num.replace(/[^0-9]/g, "");

  if (digits.startsWith("02")) {
    return digits.replace(/(02)(\d{3,4})(\d{4})$/, "$1-$2-$3");
  } else if (digits.startsWith("01")) {
    return digits.replace(/(\d{3})(\d{4})(\d{4})$/, "$1-$2-$3");
  } else {
    return digits.replace(/(\d{3})(\d{3,4})(\d{4})$/, "$1-$2-$3");
  }
};
function divideFee(str: string, divisor: number): string {
  const num = Number(str.replace(/,/g, ""));
  const result = num / divisor;
  return result.toLocaleString('ko-KR');
}