import { clearToken } from "@/store/authSlice";
import { Ionicons, MaterialIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import * as SecureStore from "expo-secure-store";
import React, { useEffect, useState } from "react";
import { Alert, Pressable, ScrollView, Text, useColorScheme, View } from "react-native";
import { useDispatch } from "react-redux";
import { Auth, type MyPageSummaryResponse } from "../lib/api";
export default function MyPagePreview() {
    const scheme = useColorScheme();
    const isDark = scheme === "dark";
    const dispatch = useDispatch();

    const [username, setUsername] = useState<string | null>(null);

    const [summary, setSummary] = useState<MyPageSummaryResponse | null>(null);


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
            try {
                const stored = await SecureStore.getItemAsync("username");
                if (!stored) {
                    console.warn("myboard: username not found in SecureStore");
                    return;
                }

                setUsername(stored);

                const res = await Auth.getMyPageSummary(stored);
                console.log("myboard: getMyPageSummary response:", res);
                
                if (res.status === 0) {
                    setSummary({
                        status: res.status,
                        signup_date: res.signup_date,
                        posts: res.posts,
                        point_balance: res.point_balance ?? 0,
                        cash_balance: res.cash_balance ?? 0,
                        admin_acknowledged: res.admin_acknowledged ?? false,
                        referral_code: res.referral_code ?? null,
                    });
                } else {
                    console.error("myboard: getMyPageSummary failed with status:", res.status);
                    Alert.alert("오류", "회원 정보를 불러올 수 없습니다.");
                }
            } catch (error) {
                console.error("myboard: error loading user data:", error);
                Alert.alert("오류", "회원 정보를 불러오는데 실패했습니다.");
            }
        })();
    }, []);

    const handleLogout = () => {
        Alert.alert("로그아웃", "정말 로그아웃할까요?", [
            { text: "취소", style: "cancel" },
            {
                text: "로그아웃",
                style: "destructive",
                onPress: async () => {
                    await Promise.all([
                        SecureStore.deleteItemAsync("isLogin"),
                        SecureStore.deleteItemAsync("username"),
                        SecureStore.deleteItemAsync("token"),
                    ]);
                    dispatch(clearToken());
                    router.replace("/list");
                },
            },
        ]);
    };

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
                                await SecureStore.deleteItemAsync("isLogin");
                                dispatch(clearToken());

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
                    padding: 20,
                    borderRadius: 16,
                    backgroundColor: colors.card,
                    borderWidth: 1,
                    borderColor: colors.border,
                    shadowColor: isDark ? "#000" : "#000",
                    shadowOffset: { width: 0, height: 2 },
                    shadowOpacity: isDark ? 0.3 : 0.1,
                    shadowRadius: 4,
                    elevation: 3,
                }}
            >
                {/* 프로필 헤더 */}
                <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 16 }}>
                    <View
                        style={{
                            width: 56,
                            height: 56,
                            borderRadius: 28,
                            backgroundColor: colors.primary,
                            justifyContent: "center",
                            alignItems: "center",
                            marginRight: 12,
                        }}
                    >
                        <Ionicons name="person" size={28} color="#fff" />
                    </View>
                    <View style={{ flex: 1 }}>
                        <Text
                            style={{
                                fontSize: 20,
                                fontWeight: "700",
                                color: colors.text,
                                marginBottom: 4,
                            }}
                        >
                            {username}
                        </Text>
                        <View style={{ flexDirection: "row", alignItems: "center" }}>
                            <Ionicons name="calendar-outline" size={12} color={colors.subText} />
                            <Text
                                style={{
                                    fontSize: 12,
                                    color: colors.subText,
                                    marginLeft: 4,
                                }}
                            >
                                가입일: {summary?.signup_date || "정보 없음"}
                            </Text>
                        </View>
                    </View>
                </View>

                {/* 포인트 & 캐시 정보 */}
                <View
                    style={{
                        flexDirection: "row",
                        borderTopWidth: 1,
                        borderTopColor: colors.border,
                        paddingTop: 16,
                        gap: 12,
                    }}
                >
                    <View
                        style={{
                            flex: 1,
                            backgroundColor: isDark ? "#2a2a2e" : "#f8f9fa",
                            padding: 12,
                            borderRadius: 10,
                            borderWidth: 1,
                            borderColor: colors.border,
                        }}
                    >
                        <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 6 }}>
                            <Ionicons name="star" size={16} color="#FFD700" />
                            <Text
                                style={{
                                    fontSize: 12,
                                    color: colors.subText,
                                    marginLeft: 6,
                                    fontWeight: "500",
                                }}
                            >
                                포인트
                            </Text>
                        </View>
                        <Text
                            style={{
                                fontSize: 18,
                                fontWeight: "700",
                                color: colors.text,
                            }}
                        >
                            {summary?.point_balance?.toLocaleString() || 0}점
                        </Text>
                    </View>
                    <View
                        style={{
                            flex: 1,
                            backgroundColor: isDark ? "#2a2a2e" : "#f8f9fa",
                            padding: 12,
                            borderRadius: 10,
                            borderWidth: 1,
                            borderColor: colors.border,
                        }}
                    >
                        <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 6 }}>
                            <Ionicons name="wallet" size={16} color={colors.primary} />
                            <Text
                                style={{
                                    fontSize: 12,
                                    color: colors.subText,
                                    marginLeft: 6,
                                    fontWeight: "500",
                                }}
                            >
                                캐시
                            </Text>
                        </View>
                        <Text
                            style={{
                                fontSize: 18,
                                fontWeight: "700",
                                color: colors.text,
                            }}
                        >
                            {summary?.cash_balance?.toLocaleString() || 0}원
                        </Text>
                    </View>
                </View>
            </View>

            {/* 추가로 분리된 "추천/내 정보 관리" 섹션 */}
            <View
                style={{
                    marginTop: 10,
                    paddingTop: 16,
                    paddingHorizontal: 16,
                    paddingBottom: 8,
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
                    내 정보 관리
                </Text>
                {/* 추천인 코드 */}
                <View
                    style={{
                        flexDirection: "row",
                        alignItems: "center",
                        paddingVertical: 10,
                        borderTopWidth: 1,
                        borderTopColor: colors.border,
                    }}
                >
                    <Ionicons
                        name="key-outline"
                        size={20}
                        color={colors.primary}
                        style={{ marginRight: 10 }}
                    />
                    <Text
                        style={{
                            fontSize: 15,
                            color: colors.text,
                        }}
                    >
                        추천인 코드 : {summary?.referral_code || "없음"}
                    </Text>
                </View>
                {/* 내가 추천한 회원 */}
                <Pressable
                    style={{
                        flexDirection: "row",
                        alignItems: "center",
                        paddingVertical: 10,
                        borderTopWidth: 1,
                        borderTopColor: colors.border,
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
                    <Ionicons
                        name="people-outline"
                        size={20}
                        color={colors.primary}
                        style={{ marginRight: 10 }}
                    />
                    <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 15, color: colors.text }}>
                            나를 추천한 회원
                        </Text>
                    </View>
                    <Ionicons
                        name="chevron-forward"
                        size={18}
                        color={colors.subText}
                    />
                </Pressable>
                {/* 내 정보 수정 */}
                <Pressable
                    style={{
                        flexDirection: "row",
                        alignItems: "center",
                        paddingVertical: 10,
                        borderTopWidth: 1,
                        borderTopColor: colors.border,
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
                    <Ionicons
                        name="create-outline"
                        size={20}
                        color={colors.primary}
                        style={{ marginRight: 10 }}
                    />
                    <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 15, color: colors.text }}>
                            내 정보 수정
                        </Text>
                    </View>
                    <Ionicons
                        name="chevron-forward"
                        size={18}
                        color={colors.subText}
                    />
                </Pressable>
                {/* 내 포인트 적립 내역 */}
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
                        name="star-outline"
                        size={20}
                        color={colors.primary}
                        style={{ marginRight: 10 }}
                    />
                    <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 15, color: colors.text }}>
                            내 포인트 적립 내역
                        </Text>
                    </View>
                    <Ionicons
                        name="chevron-forward"
                        size={18}
                        color={colors.subText}
                    />
                </Pressable>
            </View>

            {/* 내 캐시 관리 섹션 */}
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
                    내 캐시 관리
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
                             관리자 문의
                        </Text>

                    </View>
                    <Ionicons name="chevron-forward" size={18} color={colors.subText} />
                </Pressable>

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
                        name="chatbubble-ellipses-outline"
                        size={20}
                        color={colors.primary}
                        style={{ marginRight: 10 }}
                    />
                    <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 15, color: colors.text }}>
                            건의사항
                        </Text>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color={colors.subText} />
                </Pressable>

                <Pressable
                    style={{
                        flexDirection: "row",
                        alignItems: "center",
                        paddingVertical: 10,
                        borderTopWidth: 1,
                        borderTopColor: colors.border,
                    }}
                    onPress={handleLogout}
                >
                    <Ionicons
                        name="log-out-outline"
                        size={20}
                        color={colors.primary}
                        style={{ marginRight: 10 }}
                    />
                    <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 15, color: colors.text }}>
                            로그아웃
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

            {/* 관리자 카드 섹션 */}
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
                    관리자 메뉴
                </Text>
                <Pressable
                    style={{
                        flexDirection: "row",
                        alignItems: "center",
                        paddingVertical: 10,
                        borderTopWidth: 1,
                        borderTopColor: colors.border,
                    }}
                    onPress={() => router.push("/admin/usersearch")}
                >
                    <Ionicons
                        name="search-outline"
                        size={20}
                        color={colors.primary}
                        style={{ marginRight: 10 }}
                    />
                    <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 15, color: colors.text }}>
                            회원 검색
                        </Text>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color={colors.subText} />
                </Pressable>
                <Pressable
                    style={{
                        flexDirection: "row",
                        alignItems: "center",
                        paddingVertical: 10,
                        borderTopWidth: 1,
                        borderTopColor: colors.border,
                    }}
                    onPress={() => router.push("/admin/point")}
                >
                    <Ionicons
                        name="gift-outline"
                        size={20}
                        color={colors.primary}
                        style={{ marginRight: 10 }}
                    />
                    <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 15, color: colors.text }}>
                            포인트 지급
                        </Text>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color={colors.subText} />
                </Pressable>
                <Pressable
                    style={{
                        flexDirection: "row",
                        alignItems: "center",
                        // 문의 카드처럼 "마지막 항목"은 아래쪽이 두꺼워 보이지 않게 top padding만 적용
                        paddingTop: 10,
                        borderTopWidth: 1,
                        borderTopColor: colors.border,
                    }}
                    onPress={() => router.push("/admin/banposts")}
                >
                    <Ionicons
                        name="remove-circle-outline"
                        size={20}
                        color={colors.primary}
                        style={{ marginRight: 10 }}
                    />
                    <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 15, color: colors.text }}>
                            글 제한 현황
                        </Text>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color={colors.subText} />
                </Pressable>
            </View>

            {/* 회사 정보 섹션 */}
            <View
                style={{
                    paddingHorizontal: 16,
                    paddingTop: 20,
                    paddingBottom: 20,
                    marginTop: 10,
                    alignItems: "center",
                }}
            >
                <Text
                    style={{
                        fontSize: 11,
                        color: colors.subText,
                        marginBottom: 2,
                        lineHeight: 16,
                        textAlign: "center",
                    }}
                >
                    (주)대원파트너스 대표이사 김대원
                </Text>
              
                <Text
                    style={{
                        fontSize: 11,
                        color: colors.subText,
                        marginBottom: 2,
                        lineHeight: 16,
                        textAlign: "center",
                    }}
                >
                    경기도 평택시 고덕면 도시지원1길 116, 113호(지1지식산업센터)
                </Text>
                <Text
                    style={{
                        fontSize: 11,
                        color: colors.subText,
                        marginBottom: 2,
                        lineHeight: 16,
                        textAlign: "center",
                    }}
                >
                    사업자등록번호 219-87-04066
                </Text>
                <Text
                    style={{
                        fontSize: 11,
                        color: colors.subText,
                        marginBottom: 2,
                        lineHeight: 16,
                        textAlign: "center",
                    }}
                >
                    통신판매업신고번호 제2026-분양프로-0001호
                </Text>
                <Text
                    style={{
                        fontSize: 11,
                        color: colors.subText,
                        marginBottom: 2,
                        lineHeight: 16,
                        textAlign: "center",
                    }}
                >
                    이메일 daewon469@naver.com
                </Text>
                <Text
                    style={{
                        fontSize: 11,
                        color: colors.subText,
                        lineHeight: 16,
                        textAlign: "center",
                    }}
                >
                    고객센터 031-664-1119
                </Text>
            </View>

        </ScrollView>
    );
}
