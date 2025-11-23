import React from "react";
import {
    Alert,
    Image,
    Linking,
    SafeAreaView,
    ScrollView,
    Text,
    TouchableOpacity,
    View,
    useColorScheme,
} from "react-native";
import type { Post } from "../../lib/api";

type Props = {
  post: Post;
};

const WORK_ROLES = ["업무1", "업무2", "업무3", "업무4"] as const;

export default function IdPostCard4({ post }: Props) {
  const scheme = useColorScheme();
  const isDark = scheme === "dark";

  const colors = {
    background: isDark ? "#000" : "#fff",
    card: isDark ? "#1c1c1e" : "#fff",
    text: isDark ? "#fff" : "#000",
    border: isDark ? "#333" : "#ddd",
    primary: "#4A6CF7",
    subText: isDark ? "#9ba0a6" : "#666",
    badge: isDark ? "#2f3b52" : "#eef2ff",
  };

  const DetailRow = ({ label, value }: { label: string; value?: string }) =>
    value ? (
      <View style={{ marginBottom: 10 }}>
        <Text style={{ color: colors.subText, marginBottom: 3, fontSize: 12 }}>{label}</Text>
        <Text style={{ color: colors.text, fontSize: 15 }}>{value}</Text>
      </View>
    ) : null;

  const openMap = () => {
    if (post.business_map_url) {
      Linking.openURL(post.business_map_url);
    } else {
      Alert.alert("안내", "지도 정보가 없습니다.");
    }
  };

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
        contentContainerStyle={{
          padding: 16,
          backgroundColor: colors.background,
        }}
      >
        {/* 이미지 */}
        {post.image_url && (
          <Image
            source={{ uri: post.image_url }}
            style={{
              width: "100%",
              height: 220,
              borderRadius: 12,
              marginBottom: 16,
            }}
            resizeMode="cover"
          />
        )}

        {/* 광고 한마디 */}
        {post.highlight_content && (
          <View
            style={{
              paddingVertical: 8,
              paddingHorizontal: 12,
              borderRadius: 999,
              backgroundColor: colors.badge,
              alignSelf: "flex-start",
              marginBottom: 10,
            }}
          >
            <Text style={{ color: colors.primary, fontWeight: "600", fontSize: 13 }}>
              {post.highlight_content}
            </Text>
          </View>
        )}

        {/* 제목 */}
        <Text
          style={{
            color: colors.text,
            fontSize: 22,
            fontWeight: "bold",
            marginBottom: 8,
          }}
        >
          {post.title}
        </Text>

        {/* 부가 정보 (작성자 / 지역 / 등록일) */}
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            gap: 8,
            marginBottom: 16,
          }}
        >
          {post.author?.username && (
            <Badge
              label={`작성자 · ${post.author.username}`}
              colors={colors}
            />
          )}
          {(post.province || post.city) && (
            <Badge
              label={`지역 · ${post.province ?? ""} ${post.city ?? ""}`.trim()}
              colors={colors}
            />
          )}
          {createdAtText && <Badge label={createdAtText} colors={colors} />}
          {post.job_industry && <Badge label={post.job_industry} colors={colors} />}
        </View>

        {/* 카드 박스: 기본 정보 */}
        <View
          style={{
            backgroundColor: colors.card,
            borderRadius: 16,
            padding: 16,
            borderWidth: 1,
            borderColor: colors.border,
            marginBottom: 16,
          }}
        >
          <Text
            style={{
              color: colors.text,
              fontSize: 16,
              fontWeight: "bold",
              marginBottom: 12,
            }}
          >
            광고 정보
          </Text>

          <DetailRow label="상호명" value={post.company_agency} />
          <DetailRow label="담당자" value={post.agent} />
          <DetailRow label="연락처" value={post.agency_call} />

          {/* 연락처가 있을 때만 버튼 */}
          {post.agency_call && (
            <TouchableOpacity
              onPress={callAgent}
              style={{
                marginTop: 6,
                paddingVertical: 10,
                borderRadius: 10,
                borderWidth: 1,
                borderColor: colors.primary,
                alignItems: "center",
              }}
            >
              <Text style={{ color: colors.primary, fontWeight: "600" }}>전화 걸기</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* 카드 박스: 사업지 / 지도 */}
        {(post.business_address ||
          post.business_lat ||
          post.business_lng) && (
          <View
            style={{
              backgroundColor: colors.card,
              borderRadius: 16,
              padding: 16,
              borderWidth: 1,
              borderColor: colors.border,
              marginBottom: 16,
            }}
          >
            <Text
              style={{
                color: colors.text,
                fontSize: 16,
                fontWeight: "bold",
                marginBottom: 12,
              }}
            >
              사업지 정보
            </Text>

            <DetailRow label="사업지 주소" value={post.business_address} />

            {(post.business_lat || post.business_lng) && (
              <TouchableOpacity
                onPress={openMap}
                style={{
                  marginTop: 6,
                  paddingVertical: 10,
                  borderRadius: 10,
                  backgroundColor: colors.primary,
                  alignItems: "center",
                }}
              >
                <Text style={{ color: "#fff", fontWeight: "600" }}>지도에서 보기</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* 카드 박스: 업무 1~4 */}
        <View
          style={{
            backgroundColor: colors.card,
            borderRadius: 16,
            padding: 16,
            borderWidth: 1,
            borderColor: colors.border,
            marginBottom: 16,
          }}
        >
          <Text
            style={{
              color: colors.text,
              fontSize: 16,
              fontWeight: "bold",
              marginBottom: 12,
            }}
          >
            업무 상세
          </Text>

          {WORK_ROLES.map((role, idx) => {
            const useKey = `item${idx + 1}_use` as keyof Post;
            const supKey = `item${idx + 1}_sup` as keyof Post;

            const isUsed = post[useKey];
            const desc = post[supKey] as string | undefined;

            if (!isUsed || !desc) return null;

            return (
              <View key={role} style={{ marginBottom: 10 }}>
                <Text
                  style={{
                    color: colors.primary,
                    fontWeight: "600",
                    marginBottom: 4,
                  }}
                >
                  {role}
                </Text>
                <Text style={{ color: colors.text }}>{desc}</Text>
              </View>
            );
          })}
        </View>

        {/* 카드 박스: 상세 내용 */}
        <View
          style={{
            backgroundColor: colors.card,
            borderRadius: 16,
            padding: 16,
            borderWidth: 1,
            borderColor: colors.border,
            marginBottom: 32,
          }}
        >
          <Text
            style={{
              color: colors.text,
              fontSize: 16,
              fontWeight: "bold",
              marginBottom: 12,
            }}
          >
            상세 내용
          </Text>
          <Text style={{ color: colors.text, lineHeight: 22 }}>
            {post.content}
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Badge({
  label,
  colors,
}: {
  label: string;
  colors: {
    badge: string;
    primary: string;
    text: string;
    subText: string;
  };
}) {
  return (
    <View
      style={{
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 999,
        backgroundColor: colors.badge,
      }}
    >
      <Text style={{ color: colors.subText, fontSize: 11 }}>{label}</Text>
    </View>
  );
}

