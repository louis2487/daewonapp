import { useRouter } from "expo-router"; // 또는 react-navigation useNavigation
import * as SecureStore from "expo-secure-store";
import React, { useState } from "react";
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

    const [title, setTitle] = useState("");
    const [content, setContent] = useState("");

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

    const handleSubmit = async () => {
        if (!title.trim()) return alert("제목을 입력하세요.");
        if (!content.trim()) return alert("내용을 입력하세요.");

        const [isLogin, username] = await Promise.all([
            SecureStore.getItemAsync("isLogin"),
            SecureStore.getItemAsync("username"),
        ]);
        if (!isLogin) return alert("로그인 안됨");
        const payload = {
            title,
            content,
            status: "published",
        };
        try {
            await Posts.createByType(payload, username ?? "", 3);
            alert("등록 완료!");

            router.back();
        } catch (e) {
            console.log(e);
            alert("등록 실패. 다시 시도해주세요.");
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
                        placeholder="컨텍스트를 입력하세요"
                        placeholderTextColor="내용을 입력하세요"
                        value={content}
                        onChangeText={setContent}
                        multiline
                        style={[
                            inputStyle,
                            { minHeight: 200, textAlignVertical: "top" },
                        ]}
                    />

                    {/* 등록 버튼 */}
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
                                등록하기
                            </Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}
