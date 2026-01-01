import React, { useEffect, useMemo, useState } from "react";
import {
    FlatList,
    KeyboardAvoidingView,
    Modal,
    Platform,
    Pressable,
    ScrollView,
    Text,
    TextInput,
    TouchableOpacity,
    View,
    useColorScheme,
} from "react-native";

const INDUSTRIES = [
    "아파트",
    "상가",
    "오피스",
    "오피스텔",
    "도시형생활주택",
    "레지던스",
    "호텔",
    "리조트",
    "지식산업센터",
    "타운하우스",
    "토지",
    "기타",
] as const;

type Props = {
    visible: boolean;
    onClose: () => void;
    onSelect: (industry: string) => void;
    selectedIndustry?: string; // ✅ 추가: 현재 선택된 업종(작성 화면의 jobIndustry)
};

export default function IndustrySelectModal({
    visible,
    onClose,
    onSelect,
    selectedIndustry = "",
}: Props) {
    const scheme = useColorScheme();
    const isDark = scheme === "dark";

    const colors = {
        dim: "rgba(0,0,0,0.45)",
        card: isDark ? "#1c1c1e" : "#fff",
        text: isDark ? "#fff" : "#000",
        border: isDark ? "#333" : "#ddd",
        subText: isDark ? "#a1a1aa" : "#666",
        // 지역모달 느낌(올리브)로 가려면 이 색 유지
        active: "#4B5A2A",
    };

    const isCustomSelected = useMemo(() => {
        if (!selectedIndustry?.trim()) return false;
        return !(INDUSTRIES as readonly string[]).includes(selectedIndustry.trim());
    }, [selectedIndustry]);

    const [picked, setPicked] = useState<string>("");       // 모달 내부에서 선택된 값
    const [otherText, setOtherText] = useState<string>(""); // 기타 입력값

    useEffect(() => {
        if (!visible) return;

        const si = selectedIndustry.trim();
        if (!si) {
            setPicked("");
            setOtherText("");
            return;
        }

        if (isCustomSelected) {
            setPicked("기타");
            setOtherText(si);
        } else {
            setPicked(si);
            setOtherText("");
        }
    }, [visible, selectedIndustry, isCustomSelected]);

    const applyOther = () => {
        const v = otherText.trim();
        if (!v) return;
        onSelect(v);
        onClose();
    };

    return (
        <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
            <Pressable style={{ flex: 1, backgroundColor: colors.dim }} onPress={onClose}>
                <KeyboardAvoidingView
                    style={{ flex: 1 }}
                    behavior={Platform.OS === "ios" ? "padding" : "height"}
                    keyboardVerticalOffset={Platform.OS === "ios" ? 24 : 0}
                >
                    <Pressable
                        onPress={(e) => e.stopPropagation()}
                        style={{
                            marginHorizontal: 16,
                            marginTop: 60,         
                            borderRadius: 16,
                            backgroundColor: colors.card,
                            borderWidth: 1,
                            borderColor: colors.border,
                            overflow: "hidden",
                            maxHeight: "85%",       
                        }}
                    >
                        <ScrollView
                            keyboardShouldPersistTaps="handled"
                            contentContainerStyle={{ paddingBottom: 14 }}
                        >
                            {/* 헤더 */}
                            <View style={{ padding: 14, paddingBottom: 8 }}>
                                <Text style={{ fontSize: 18, fontWeight: "700", color: colors.text }}>업종 선택</Text>
                                <Text style={{ marginTop: 4, fontSize: 13, marginBottom: 2, color: colors.subText }}>
                                    아래 항목 중 하나를 선택하세요
                                </Text>
                            </View>

                            {/* ✅ 3x4 그리드 */}
                            <FlatList
                                data={INDUSTRIES as unknown as string[]}
                                keyExtractor={(item) => item}
                                numColumns={3}
                                scrollEnabled={false}
                                contentContainerStyle={{ paddingHorizontal: 12, paddingTop: 0, paddingBottom: 8 }}
                                renderItem={({ item }) => {
                                    const active = picked === item;
                                    return (
                                        <View style={{ width: "33.3333%", padding: 5 }}>
                                            <TouchableOpacity
                                                activeOpacity={0.85}
                                                onPress={() => {
                                                    if (item === "기타") {
                                                        setPicked("기타");
                                                        return;
                                                    }
                                                    setPicked(item);
                                                    onSelect(item);
                                                    onClose();
                                                }}
                                                style={{
                                                    borderRadius: 12,
                                                    borderWidth: 1,
                                                    borderColor: active ? colors.active : colors.border,
                                                    backgroundColor: active ? colors.active : "transparent",
                                                    alignItems: "center",
                                                    justifyContent: "center",
                                                    paddingVertical: 10,
                                                    minHeight: 48,
                                                    paddingHorizontal: 4,
                                                }}
                                            >
                                                <Text
                                                    numberOfLines={1}
                                                    ellipsizeMode="tail"
                                                    adjustsFontSizeToFit
                                                    minimumFontScale={0.9}
                                                    style={{
                                                        fontSize: 12,
                                                        fontWeight: "700",
                                                        color: active ? "#fff" : colors.text,
                                                    }}
                                                >
                                                    {item}
                                                </Text>
                                            </TouchableOpacity>
                                        </View>
                                    );
                                }}
                            />

                            {/* ✅ 기타 선택 시 입력 */}
                            {picked === "기타" && (
                                <View style={{ paddingHorizontal: 14, paddingBottom: 12 }}>
                                    <Text style={{ fontSize: 13, fontWeight: "700", color: colors.text, marginBottom: 8 }}>
                                        기타 업종 입력
                                    </Text>

                                    <TextInput
                                        value={otherText}
                                        onChangeText={setOtherText}
                                        placeholder="예) 연립/빌라, 공장, 물류센터..."
                                        placeholderTextColor={colors.subText}
                                        style={{
                                            borderWidth: 1,
                                            borderColor: colors.border,
                                            borderRadius: 12,
                                            paddingVertical: 12,
                                            paddingHorizontal: 12,
                                            color: colors.text,
                                        }}
                                    />

                                    <View style={{ flexDirection: "row", gap: 10, marginTop: 10 }}>
                                        <TouchableOpacity
                                            onPress={onClose}
                                            style={{
                                                flex: 1,
                                                borderRadius: 12,
                                                paddingVertical: 12,
                                                alignItems: "center",
                                                borderWidth: 1,
                                                borderColor: colors.border,
                                            }}
                                        >
                                            <Text style={{ color: colors.text, fontWeight: "700" }}>취소</Text>
                                        </TouchableOpacity>

                                        <TouchableOpacity
                                            onPress={applyOther}
                                            disabled={!otherText.trim()}
                                            style={{
                                                flex: 1,
                                                borderRadius: 12,
                                                paddingVertical: 12,
                                                alignItems: "center",
                                                backgroundColor: otherText.trim() ? colors.active : colors.border,
                                            }}
                                        >
                                            <Text style={{ color: "#fff", fontWeight: "800" }}>적용</Text>
                                        </TouchableOpacity>
                                    </View>
                                </View>
                            )}
                        </ScrollView>
                    </Pressable>
                </KeyboardAvoidingView>
            </Pressable>
        </Modal>
    );
}
