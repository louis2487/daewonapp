import { Ionicons, MaterialIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import React from "react";
import { Pressable, ScrollView, Text, useColorScheme, View } from "react-native";

export default function MyPagePreview() {
    const scheme = useColorScheme();
    const isDark = scheme === "dark";

    const colors = {
        background: isDark ? "#000" : "#f5f5f7",
        card: isDark ? "#1c1c1e" : "#fff",
        text: isDark ? "#fff" : "#111",
        subText: isDark ? "#aaa" : "#666",
        border: isDark ? "#333" : "#ddd",
        primary: "#4A6CF7",
    };

    const mockCounts = {
        jobs: 3,
        talks: 5,
        ads: 1,
    };

    return (
        <ScrollView
            style={{ flex: 1, backgroundColor: colors.background }}
            contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
        >
            {/* 헤더 */}
            <Text
                style={{
                    fontSize: 24,
                    fontWeight: "bold",
                    color: colors.text,
                    marginBottom: 16,
                }}
            >
                마이페이지
            </Text>

            {/* 내 정보 카드 */}
            <View
                style={{
                    marginBottom: 16,
                    padding: 16,
                    borderRadius: 12,
                    backgroundColor: colors.card,
                    borderWidth: 1,
                    borderColor: colors.border,
                    flexDirection: "row",
                    alignItems: "center",

                }}
            >
                {/* 아바타 자리 */}
                <View
                    style={{
                        width: 56,
                        height: 56,
                        borderRadius: 28,
                        backgroundColor: isDark ? "#333" : "#e0e0e0",
                        alignItems: "center",
                        justifyContent: "center",
                        marginRight: 16,
                    }}
                >
                    <Ionicons name="person" size={28} color={colors.subText} />
                </View>

                {/* 텍스트 영역 */}
                <View style={{ flex: 1, flexDirection: "row", }}>
                    <View>
                        <Text
                            style={{
                                fontSize: 18,
                                fontWeight: "bold",

                                color: colors.text,

                            }}
                        >
                            분양인
                        </Text>
                        <Text
                            style={{
                                fontSize: 18,
                                fontWeight: "bold",

                                color: colors.text,
                                marginBottom: 10,
                            }}
                        >
                            Louis님
                        </Text></View>


                    <View style={{ flex: 1, alignItems: "flex-end" }}>
                        <Pressable
                            style={{
                                paddingHorizontal: 10,
                                paddingVertical: 6,
                                borderRadius: 8,
                                borderWidth: 1,
                                borderColor: colors.primary,
                                flexDirection: "row",
                                alignItems: "center",
                            }}
                            onPress={() => { }}
                        >
                            <Text
                                style={{
                                    fontSize: 13,
                                    color: colors.primary,
                                    marginRight: 4,
                                }}
                            >
                                내 정보 수정
                            </Text>
                            <Ionicons name="chevron-forward" size={14} color={colors.primary} />
                        </Pressable>
                    </View>

                </View>
            </View>

            {/* 내 글 관리 섹션 */}
            <View
                style={{
                    marginBottom: 16,
                    padding: 16,
                    borderRadius: 12,
                    backgroundColor: colors.card,
                    borderWidth: 1,
                    borderColor: colors.border,
                }}
            >
                <View
                    style={{
                        flexDirection: "row",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginBottom: 8,
                    }}
                >
                    <Text
                        style={{
                            fontSize: 18,
                            fontWeight: "bold",
                            color: colors.text,
                        }}
                    >
                        내 글 관리
                    </Text>
                    <Text style={{ fontSize: 12, color: colors.subText }}>
                        구인 · 수다 · 광고
                    </Text>
                </View>

                {/* 내 구인글 */}
                <Pressable
                    style={{
                        flexDirection: "row",
                        alignItems: "center",
                        paddingVertical: 10,
                        borderTopWidth: 1,
                        borderTopColor: colors.border,
                    }}
                    onPress={() => router.push("/mypage")}
                >
                    <MaterialIcons
                        name="work-outline"
                        size={20}
                        color={colors.primary}
                        style={{ marginRight: 10 }}
                    />
                    <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 15, color: colors.text }}>
                            내 구인글 관리
                        </Text>
                        <Text style={{ fontSize: 12, color: colors.subText }}>
                            작성한 구인글 {mockCounts.jobs}개
                        </Text>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color={colors.subText} />
                </Pressable>

                {/* 내 수다글 */}
                <Pressable
                    style={{
                        flexDirection: "row",
                        alignItems: "center",
                        paddingVertical: 10,
                        borderTopWidth: 1,
                        borderTopColor: colors.border,
                    }}
                    onPress={() => router.push("/mypage3")}
                >
                    <Ionicons
                        name="chatbubbles-outline"
                        size={20}
                        color={colors.primary}
                        style={{ marginRight: 10 }}
                    />
                    <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 15, color: colors.text }}>
                            내 수다글 관리
                        </Text>
                        <Text style={{ fontSize: 12, color: colors.subText }}>
                            분양인 수다에 쓴 글 {mockCounts.talks}개
                        </Text>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color={colors.subText} />
                </Pressable>

                {/* 내 광고글 */}
                <Pressable
                    style={{
                        flexDirection: "row",
                        alignItems: "center",
                        paddingTop: 10,
                        borderTopWidth: 1,
                        borderTopColor: colors.border,
                    }}
                    onPress={() => router.push("/list4")}
                >
                    <MaterialIcons
                        name="campaign"
                        size={20}
                        color={colors.primary}
                        style={{ marginRight: 10 }}
                    />
                    <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 15, color: colors.text }}>
                            내 광고글 관리
                        </Text>
                        <Text style={{ fontSize: 12, color: colors.subText }}>
                            등록한 광고글 {mockCounts.ads}개
                        </Text>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color={colors.subText} />
                </Pressable>
            </View>

            {/* 질문 / 문의 섹션 */}
            <View
                style={{
                    padding: 16,
                    borderRadius: 12,
                    backgroundColor: colors.card,
                    borderWidth: 1,
                    borderColor: colors.border,
                }}
                
            >
                <Text
                    style={{
                        fontSize: 18,
                        fontWeight: "bold",
                        color: colors.text,
                        marginBottom: 8,
                    }}
                >
                    질문 / 문의
                </Text>

                <Pressable
                    style={{
                        flexDirection: "row",
                        alignItems: "center",
                        paddingVertical: 10,
                        borderTopWidth: 1,
                        borderTopColor: colors.border,
                    }}
                 onPress={() => router.push("/write4")}
                >
                    <Ionicons
                        name="help-circle-outline"
                        size={20}
                        color={colors.primary}
                        style={{ marginRight: 10 }}
                    />
                    <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 15, color: colors.text }}>
                            자주 묻는 질문
                        </Text>
                        <Text style={{ fontSize: 12, color: colors.subText }}>
                            앱 사용법 / 기본 기능 안내 모아보기
                        </Text>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color={colors.subText} />
                </Pressable>

                <Pressable
                    style={{
                        flexDirection: "row",
                        alignItems: "center",
                        paddingTop: 10,
                        borderTopWidth: 1,
                        borderTopColor: colors.border,
                    }}
                    onPress={() => router.push("/list4")}
                >
                    <Ionicons
                        name="help-buoy-outline"
                        size={20}
                        color={colors.primary}
                        style={{ marginRight: 10 }}
                    />
                    <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 15, color: colors.text }}>
                            관리자 문의
                        </Text>
                        <Text style={{ fontSize: 12, color: colors.subText }}>
                            광고 이용 / 서비스 이용 / 제안 사항 문의
                        </Text>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color={colors.subText} />
                </Pressable>
            </View>
        </ScrollView>
    );
}
