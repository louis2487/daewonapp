import { useLocalSearchParams, useRouter } from "expo-router";
import * as SecureStore from "expo-secure-store";
import React, { useEffect, useState } from "react";
import {
    KeyboardAvoidingView,
    Platform,
    SafeAreaView,
    Text,
    TextInput,
    TouchableOpacity,
    useColorScheme,
    View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Posts } from "../lib/api";

export default function SimplePostCreate() {
    const scheme = useColorScheme();
    const isDark = scheme === "dark";
    const insets = useSafeAreaInsets();
    const router = useRouter();

    // 🔥 수정모드용 id 받기
    const { id } = useLocalSearchParams<{ id?: string }>();

    const [title, setTitle] = useState("");
    const [content, setContent] = useState("");

    const [loading, setLoading] = useState(false);
    const isEditMode = Boolean(id); // true = 수정 모드

    const colors = {
        background: isDark ? "#000000" : "#FFFFFF",
        card: isDark ? "#1E1E1F" : "#FFFFFF",
        text: isDark ? "#FFFFFF" : "#000000",
        border: isDark ? "#333333" : "#DDDDDD",
        subText: isDark ? "#AAAAAA" : "#666666",
        primary: "#4A6CF7",
    };

    const inputStyle = {
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 12,
        padding: 12,
        backgroundColor: colors.card,
        color: colors.text,
    } as const;

    useEffect(() => {
        if (!id) return; 

        (async () => {
            setLoading(true);
            try {
                const post = await Posts.get(Number(id)); 
                setTitle(post.title);
                setContent(post.content);
            } catch (e) {
                console.log(e);
                alert("글 정보를 불러오지 못했습니다.");
            } finally {
                setLoading(false);
            }
        })();
    }, [id]);

    const handleSubmit = async () => {
        if (!title.trim()) return alert("제목을 입력하세요.");
        if (!content.trim()) return alert("내용을 입력하세요.");

        const username = await SecureStore.getItemAsync("username");
        if (!username) return alert("로그인 필요");

        try {
            if (isEditMode) {
                // 🔥 수정 모드
                await Posts.update(Number(id), {
                    title,
                    content,
                    status: "published",
                });

                alert("수정 완료!");
            } else {
                // 🔥 신규 작성 모드
                await Posts.createByType(
                    {
                        title,
                        content,
                        status: "published",
                    },
                    username,
                    3 // postType
                );
                alert("등록 완료!");
            }

            router.back();
        } catch (e) {
            console.log(e);
            alert("저장 실패. 다시 시도해주세요.");
        }
    };

    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
            <KeyboardAvoidingView
                behavior={Platform.OS === "ios" ? "padding" : undefined}
                keyboardVerticalOffset={insets.bottom + 20}
                style={{ flex: 1 }}
            >
                <View style={{ flex: 1, padding: 16 }}>
                    <Text style={{ color: colors.text, marginBottom: 8, fontSize: 16 }}>
                        제목
                    </Text>

                    <TextInput
                        value={title}
                        onChangeText={setTitle}
                        placeholder="제목을 입력하세요"
                        placeholderTextColor={colors.subText}
                        style={{
                            borderWidth: 1,
                            borderColor: colors.border,
                            backgroundColor: colors.card,
                            color: colors.text,
                            padding: 12,
                            borderRadius: 8,
                            marginBottom: 20,
                            fontSize: 16,
                        }}
                    />

                    {/* 내용 입력 */}
                    <Text style={{ color: colors.text, marginBottom: 8, fontSize: 16 }}>
                        내용
                    </Text>

                    <TextInput
                        placeholder="내용을 입력하세요"
                        placeholderTextColor={colors.subText}
                        value={content}
                        onChangeText={setContent}
                        multiline
                        style={[inputStyle, { minHeight: 200, textAlignVertical: "top",fontSize: 15, }]}
                    />

                    {/* 등록 or 수정 버튼 */}
                    <View style={{ marginTop: 20 }}>
                        <TouchableOpacity
                            onPress={handleSubmit}
                            style={{
                                backgroundColor: colors.primary,
                                paddingVertical: 14,
                                borderRadius: 10,
                                alignItems: "center",
                            }}
                        >
                            <Text
                                style={{ color: "#FFFFFF", fontWeight: "bold", fontSize: 16 }}
                            >
                                {isEditMode ? "수정하기" : "등록하기"}
                            </Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}
