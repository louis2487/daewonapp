import { Ionicons, MaterialIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import * as SecureStore from "expo-secure-store";
import React, { useEffect, useState } from "react";
import { Alert, Pressable, ScrollView, Text, useColorScheme, View } from "react-native";
import { Auth } from "../lib/api";
export default function MyPagePreview() {
    const scheme = useColorScheme();
    const isDark = scheme === "dark";

    const [username, setUsername] = useState<string | null>(null);

    const [summary, setSummary] = useState<{
        signup_date: string | null;
        posts: { type1: number; type3: number; type4: number };
    } | null>(null);


    const colors = {
        background: isDark ? "#000" : "#f5f5f7",
        card: isDark ? "#1c1c1e" : "#fff",
        text: isDark ? "#fff" : "#111",
        subText: isDark ? "#aaa" : "#666",
        border: isDark ? "#333" : "#ddd",
        primary: "#4A6CF7",
    };

    const mockCounts = {
        jobs: summary?.posts.type1 ?? 0,
        talks: summary?.posts.type3 ?? 0,
        ads: summary?.posts.type4 ?? 0,
    };

    useEffect(() => {
        (async () => {
            const stored = await SecureStore.getItemAsync("username");
            if (!stored) return;

            setUsername(stored);

            const res = await Auth.getMyPageSummary(stored);
            if (res.status === 0) {
                setSummary({
                    signup_date: res.signup_date,
                    posts: res.posts,
                });
            }
        })();
    }, []);

    const handleDeleteAccount = () => {
        if (!username) {
            Alert.alert("오류", "로그인 정보가 없습니다.");
            return;
        }

        Alert.alert(
            "회원 탈퇴",
            "정말로 회원을 탈퇴하시겠습니까?\n삭제 후에는 복구할 수 없습니다.",
            [
                { text: "취소", style: "cancel" },
                {
                    text: "탈퇴하기",
                    style: "destructive",
                    onPress: async () => {
                        try {
                            const res = await Auth.deleteUser(username);

                            if (res.status === 0) {
                                await SecureStore.deleteItemAsync("username");
                                await SecureStore.deleteItemAsync("token");
                                await SecureStore.deleteItemAsync("isLogin"),

                                    Alert.alert("탈퇴 완료", "회원 탈퇴가 정상적으로 처리되었습니다.");

                                router.replace("/list");
                            } else {
                                Alert.alert("오류", "회원 탈퇴 중 문제가 발생했습니다.");
                            }
                        } catch (e) {
                            Alert.alert("에러", "서버 통신 중 문제가 발생했습니다.");
                        }
                    },
                },
            ]
        );
    };

    return (
        <ScrollView
            style={{ flex: 1, backgroundColor: colors.background }}
            contentContainerStyle={{ padding: 16, paddingTop: 10 }}
        >


            {/* 내 정보 카드 */}
            <View
                style={{
                    padding: 16,
                    borderRadius: 12,
                    backgroundColor: colors.card,
                    borderWidth: 1,
                    borderColor: colors.border,
                    flexDirection: "row",
                    alignItems: "center",
                }}
            >


                {/* 텍스트 + 우측 버튼영역 */}
                <View style={{ flex: 1, flexDirection: "row", alignItems: "center" }}>
                    {/* 왼쪽: 분양인 / username */}
                    <View style={{ flex: 1, justifyContent: "center" }}>
                        <Text
                            style={{
                                fontSize: 18,
                                fontWeight: "600",
                                color: colors.text,
                                marginBottom: 2,
                            }}
                        >
                            {username}
                        </Text>
                        {/* 가입일 */}
                        <Text
                            style={{
                                fontSize: 13,
                                color: colors.subText,
                                fontWeight: "600",
                            }}
                        >
                            가입일: {summary?.signup_date}
                        </Text>
                        <Text
                            style={{
                                fontSize: 16,
                                fontWeight: "500",
                                color: colors.text,
                            }}
                        >
                            포인트 : 10000점
                        </Text>
                        <Text
                            style={{
                                fontSize: 16,
                                fontWeight: "500",
                                color: colors.text,
                            }}
                        >
                            캐시 : 10000원
                        </Text>

                    </View>

                    {/* 오른쪽: 내정보 수정 버튼 + 가입일 */}
                    <View style={{ alignItems: "flex-end", justifyContent: "center" }}>

                        <Text
                            style={{
                                fontSize: 13,
                                fontWeight: "500",
                                color: colors.text,
                                marginTop: 3,
                            }}
                        >
                            추천인 코드 : 23542
                        </Text>
                        <Pressable
                            style={{
                                paddingHorizontal: 10,
                                paddingVertical: 6,
                                borderRadius: 8,
                                borderWidth: 1,
                                borderColor: colors.primary,
                                flexDirection: "row",
                                alignItems: "center",
                                marginBottom: 3,
                                marginTop:15,
                            }}
                            onPress={() => {
                                router.push({
                                    pathname: "/signup",
                                    params: {
                                        mode: "edit",
                                        username,
                                    },
                                });
                            }}
                        >
                            <Text
                                style={{
                                    fontSize: 11,
                                    color: colors.primary,
                                    marginRight: 4,
                                    fontWeight: "600",
                                }}
                            >
                                내가 추천한 회원
                            </Text>
                            <Ionicons
                                name="chevron-forward"
                                size={14}
                                color={colors.primary}
                            />
                        </Pressable>

                        <Pressable
                            style={{
                                paddingHorizontal: 10,
                                paddingVertical: 6,
                                borderRadius: 8,
                                borderWidth: 1,
                                borderColor: colors.primary,
                                flexDirection: "row",
                                alignItems: "center",
                                marginBottom: 0,
                            }}
                            onPress={() => {
                                router.push({
                                    pathname: "/signup",
                                    params: {
                                        mode: "edit",
                                        username,
                                    },
                                });
                            }}
                        >
                            <Text
                                style={{
                                    fontSize: 11,
                                    color: colors.primary,
                                    marginRight: 4,
                                    fontWeight: "600",
                                }}
                            >
                                내 정보 수정
                            </Text>
                            <Ionicons
                                name="chevron-forward"
                                size={14}
                                color={colors.primary}
                            />
                        </Pressable>


                    </View>
                </View>
            </View>


            {/* 내 글 관리 섹션 */}
            <View
                style={{
                    marginTop: 10,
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
                            내 구인글 ({mockCounts.jobs})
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
                            내 수다글 ({mockCounts.talks})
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
                    onPress={() => router.push("/mypage4")}
                >
                    <MaterialIcons
                        name="campaign"
                        size={20}
                        color={colors.primary}
                        style={{ marginRight: 10 }}
                    />
                    <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 15, color: colors.text }}>
                            내 광고글 ({mockCounts.ads})
                        </Text>

                    </View>
                    <Ionicons name="chevron-forward" size={18} color={colors.subText} />
                </Pressable>
            </View>

            {/* 내 포인트 관리 섹션 */}
            <View
                style={{
                    padding: 16,
                    marginTop: 10,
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
                    내 포인트 관리
                </Text>

                <Pressable
                    style={{
                        flexDirection: "row",
                        alignItems: "center",
                        paddingVertical: 10,
                        borderTopWidth: 1,
                        borderTopColor: colors.border,
                    }}
                    onPress={() => { }}
                >
                    <Ionicons
                        name="wallet-outline"
                        size={20}
                        color={colors.primary}
                        style={{ marginRight: 10 }}
                    />
                    <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 15, color: colors.text }}>
                            캐시 충전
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
                    onPress={() => { }}
                >
                    <Ionicons
                        name="receipt-outline"
                        size={20}
                        color={colors.primary}
                        style={{ marginRight: 10 }}
                    />
                    <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 15, color: colors.text }}>
                            적립/사용 내역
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
                    marginTop: 10,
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
                    문의
                </Text>

                <Pressable
                    style={{
                        flexDirection: "row",
                        alignItems: "center",
                        paddingVertical: 10,
                        borderTopWidth: 1,
                        borderTopColor: colors.border,
                    }}
                    onPress={() => router.push("/write3")}
                >
                    <Ionicons
                        name="help-buoy-outline"
                        size={20}
                        color={colors.primary}
                        style={{ marginRight: 10 }}
                    />
                    <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 15, color: colors.text }}>
                            Q&A 문의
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
                    onPress={handleDeleteAccount}
                >
                    <Ionicons
                        name="person-remove-outline"
                        size={20}
                        color={colors.primary}
                        style={{ marginRight: 10 }}
                    />
                    <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 15, color: colors.text }}>
                            회원 탈퇴
                        </Text>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color={colors.subText} />
                </Pressable>
            </View>

        </ScrollView>
    );
}
