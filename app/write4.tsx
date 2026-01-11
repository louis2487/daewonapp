import * as FileSystem from "expo-file-system";
import * as ImagePicker from "expo-image-picker";
import { router, useLocalSearchParams } from "expo-router";
import * as SecureStore from "expo-secure-store";
import React, { useEffect, useState } from "react";
import {
    Alert,
    Image,
    KeyboardAvoidingView,
    Platform,
    SafeAreaView,
    ScrollView,
    Text,
    TextInput,
    TouchableOpacity,
    View,
    useColorScheme,
} from "react-native";
import BusinessPicker from "../components/BusinessMapPicker";
import NaverMap from "../components/ui/navermap";
import { Posts } from "../lib/api";
import { KAKAO_MAP_JS_KEY } from "@/constants/keys";
import { buildKakaoMapUrl } from "../utils/map";

// 전화번호 포맷
const mobile = (value: string) => {
    const digits = value.replace(/[^0-9]/g, "");
    if (digits.length < 4) return digits;
    if (digits.length < 8) return `${digits.slice(0, 3)}-${digits.slice(3)}`;
    return `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7, 11)}`;
};

// 업무 분류 배열 (원하는 값으로 수정 가능)
const JOB_INDUSTRIES = [
    "광고",
    "대출",
    "급매물",
    "중고장터"
];
type AdPost = {
    id: number;

    title: string;
    content: string;
    image_url?: string | null;
    highlight_content?: string | null;

    company_agency?: string | null;
    agent?: string | null;
    agency_call?: string | null;

    business_address?: string | null;
    business_map_url?: string | null;
    business_lat?: number | null;
    business_lng?: number | null;

    job_industry?: string | null;

    item1_use?: boolean;
    item1_sup?: string | null;

    item2_use?: boolean;
    item2_sup?: string | null;

    item3_use?: boolean;
    item3_sup?: string | null;

    item4_use?: boolean;
    item4_sup?: string | null;

    province?: string | null;
    city?: string | null;
};

type LocationSel = {
    lat: number;
    lng: number;
    address?: string;
};

export default function AdPostWrite() {
    const scheme = useColorScheme();
    const isDark = scheme === "dark";
    const { id } = useLocalSearchParams<{ id?: string }>();
    const isEdit = !!id;
    const colors = {
        background: isDark ? "#000" : "#fff",
        card: isDark ? "#1c1c1e" : "#fff",
        text: isDark ? "#fff" : "#000",
        border: isDark ? "#333" : "#ddd",
        primary: "#4A6CF7",
        link: isDark ? "#90caf9" : "blue",
        subText: isDark ? "#8e8e93" : "#666",
    };

    const label = {
        fontSize: 16,
        fontWeight: "bold",
        color: colors.text,
    } as const;

    const inputStyle = {
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 12,
        padding: 12,
        backgroundColor: colors.card,
        color: colors.text,
    } as const;

    // 이미지
    const [imageUri, setImageUri] = useState<string | null>(null);

    // 기본 필드
    const [title, setTitle] = useState("");
    const [highlight, setHighlight] = useState(""); // 현장 한마디

    const [companyAgency, setCompanyAgency] = useState("");
    const [agent, setAgent] = useState("");
    const [agencyCall, setAgencyCall] = useState("");

    const [businessAddress, setBusinessAddress] = useState<string | undefined>(undefined);
    const [businessMapUrl, setBusinessMapUrl] = useState<string | undefined>(undefined);
    const [businessLat, setBusinessLat] = useState<number | undefined>(undefined);
    const [businessLng, setBusinessLng] = useState<number | undefined>(undefined);

    const [jobIndustry, setJobIndustry] = useState<string | undefined>(undefined);
    const [showBizModal, setShowBizModal] = useState(false);
    // 업무 1~4 동적폼
    const WORK_ROLES = ["업무1", "업무2", "업무3", "업무4"] as const;
    type WorkRole = (typeof WORK_ROLES)[number];
    const [loading, setLoading] = useState(false);
    // 어떤 업무가 선택되었는지
    const [selectedWorks, setSelectedWorks] = useState<Set<WorkRole>>(new Set());
    const toggleWork = (role: WorkRole) => {
        setSelectedWorks(prev => {
            const next = new Set(prev);
            if (next.has(role)) {
                next.delete(role);
            } else {
                next.add(role);
            }
            return next;
        });
    };
    // 각 업무별 텍스트
    const [workText, setWorkText] = useState<Record<WorkRole, string>>({
        업무1: "",
        업무2: "",
        업무3: "",
        업무4: "",
    });
    const [content, setContent] = useState("");

    const [selectedRegion, setSelectedRegion] = useState<{
        province: string;
        city: string;
    } | null>(null);

    const pickImage = async () => {
        const res = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            quality: 0.8,
        });
        if (!res.canceled) {
            setImageUri(res.assets[0].uri);
        }
    };

    const onPickBiz = ({ address, lat, lng }: LocationSel) => {
        setBusinessAddress(address);
        setBusinessMapUrl(buildKakaoMapUrl(lat, lng));
        setBusinessLat(lat);
        setBusinessLng(lng);
    };

    const submit = async () => {
        if (!title.trim()) {
            Alert.alert("알림", "제목을 입력해주세요.");
            return;
        }
        if (!content.trim()) {
            Alert.alert("알림", "상세 내용을 입력해주세요.");
            return;
        }

        const [isLogin, username] = await Promise.all([
            SecureStore.getItemAsync("isLogin"),
            SecureStore.getItemAsync("username"),
        ]);

        if (!isLogin) {
            Alert.alert("로그인 필요", "로그인 후 작성할 수 있습니다.");
            return;
        }

        try {
            setLoading(true);
            let imageUrl: string | undefined;

            // 로컬 이미지일 경우 업로드
            if (imageUri && !imageUri.startsWith("http")) {
                const b64 = await FileSystem.readAsStringAsync(imageUri, {
                    encoding: "base64",
                });
                const upload = await fetch("https://api.smartgauge.co.kr/upload/base64", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        filename: `ad_${Date.now()}.jpg`,
                        base64: b64,
                    }),
                });
                const data = await upload.json();
                imageUrl = data.url;
            } else if (imageUri) {
                imageUrl = imageUri;
            }

            const payload = {
                title,
                content,
                status: "published",

                image_url: imageUrl,
                highlight_content: highlight || undefined,

                company_agency: companyAgency || undefined,
                agent: agent || undefined,
                agency_call: agencyCall || undefined,

                business_address: businessAddress || undefined,
                business_map_url: businessMapUrl || undefined,
                business_lat: businessLat || undefined,
                business_lng: businessLng || undefined,

                job_industry: jobIndustry || undefined,

                item1_use: selectedWorks.has("업무1"),
                item1_sup: workText["업무1"] || undefined,

                item2_use: selectedWorks.has("업무2"),
                item2_sup: workText["업무2"] || undefined,

                item3_use: selectedWorks.has("업무3"),
                item3_sup: workText["업무3"] || undefined,

                item4_use: selectedWorks.has("업무4"),
                item4_sup: workText["업무4"] || undefined,

                province: selectedRegion?.province || undefined,
                city: selectedRegion?.city || undefined,
            };

            if (isEdit && id) {
                // ✅ 수정
                await Posts.update(Number(id), payload as any);
                Alert.alert("완료", "광고글이 수정되었습니다.");
            } else {
                // ✅ 신규 작성
                await Posts.createByType(payload as any, username ?? "", 4);
                Alert.alert("완료", "광고글이 등록되었습니다.");
            }

            router.back();
        } catch (e: any) {
            console.log(e);
            Alert.alert("오류", e?.message ?? "저장에 실패했습니다. 잠시 후 다시 시도해주세요.");
        } finally {
            setLoading(false);
        }
    };



    useEffect(() => {
        if (!id) return;

        (async () => {
            try {
                setLoading(true);
                const post = (await Posts.get(Number(id))) as AdPost;

                setTitle(post.title ?? "");
                setContent(post.content ?? "");
                setImageUri(post.image_url ?? null);

                setHighlight(post.highlight_content ?? "");

                setCompanyAgency(post.company_agency ?? "");
                setAgent(post.agent ?? "");
                setAgencyCall(post.agency_call ?? "");

                setBusinessAddress(post.business_address ?? undefined);
                setBusinessMapUrl(post.business_map_url ?? undefined);
                setBusinessLat(post.business_lat ?? undefined);
                setBusinessLng(post.business_lng ?? undefined);

                setJobIndustry(post.job_industry ?? undefined);

                // 업무 1~4
                const nextSelected = new Set<WorkRole>();
                const nextText: Record<WorkRole, string> = {
                    업무1: "",
                    업무2: "",
                    업무3: "",
                    업무4: "",
                };

                if (post.item1_use) {
                    nextSelected.add("업무1");
                    nextText["업무1"] = post.item1_sup ?? "";
                }
                if (post.item2_use) {
                    nextSelected.add("업무2");
                    nextText["업무2"] = post.item2_sup ?? "";
                }
                if (post.item3_use) {
                    nextSelected.add("업무3");
                    nextText["업무3"] = post.item3_sup ?? "";
                }
                if (post.item4_use) {
                    nextSelected.add("업무4");
                    nextText["업무4"] = post.item4_sup ?? "";
                }

                setSelectedWorks(nextSelected);
                setWorkText(nextText);

                if (post.province || post.city) {
                    setSelectedRegion({
                        province: post.province ?? "",
                        city: post.city ?? "",
                    });
                } else {
                    setSelectedRegion(null);
                }
            } catch (e: any) {
                console.log(e);
                Alert.alert("오류", e?.message ?? "게시글을 불러오지 못했습니다.");
            } finally {
                setLoading(false);
            }
        })();
    }, [id]);

    return (

        <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
            <KeyboardAvoidingView
                style={{ flex: 1 }}
                behavior={Platform.select({ ios: "padding", android: "height" }) as any}
                keyboardVerticalOffset={100}
            >
                <ScrollView
                    contentContainerStyle={{
                        padding: 16,
                        backgroundColor: colors.background,
                    }}
                >
                    <Text
                        style={{
                            fontSize: 18,
                            fontWeight: "bold",
                            marginBottom: 10,
                            color: colors.text,
                        }}
                    >
                        광고글을 등록해주세요
                    </Text>

                    {/* 이미지 업로드 */}
                    <View style={{ marginBottom: 16 }}>
                        <Text style={[label, { marginBottom: 8, fontSize: 16 }]}>광고 이미지</Text>
                        {imageUri && (
                            <View style={{ marginBottom: 8 }}>
                                <Image
                                    source={{ uri: imageUri }}
                                    style={{
                                        width: "100%",
                                        height: 180,
                                        borderRadius: 12,
                                    }}
                                    resizeMode="cover"
                                />

                                {/* X 버튼 */}
                                <TouchableOpacity
                                    onPress={() => setImageUri(null)}
                                    style={{
                                        position: "absolute",
                                        top: 6,
                                        right: 6,
                                        backgroundColor: "rgba(0,0,0,0.6)",
                                        width: 28,
                                        height: 28,
                                        borderRadius: 14,
                                        alignItems: "center",
                                        justifyContent: "center",
                                    }}
                                >
                                    <Text style={{ color: "#fff", fontSize: 18, fontWeight: "bold" }}>×</Text>
                                </TouchableOpacity>
                            </View>
                        )}
                        <TouchableOpacity
                            onPress={pickImage}
                            style={{
                                backgroundColor: colors.primary,
                                borderRadius: 12,
                                paddingVertical: 12,
                                alignItems: "center",
                            }}
                        >
                            <Text style={{ color: "#fff", fontWeight: "600" }}>이미지 선택</Text>
                        </TouchableOpacity>
                    </View>

                    {/* 제목 */}
                    <View style={{ marginBottom: 16 }}>
                        <Text style={[label, { marginBottom: 8 }]}>제목</Text>
                        <TextInput
                            placeholder="광고 제목을 입력하세요"
                            placeholderTextColor={colors.subText}
                            value={title}
                            onChangeText={setTitle}
                            style={inputStyle}
                        />
                    </View>

                    {/* 광고 한마디 */}
                    <View style={{ marginBottom: 16 }}>
                        <Text style={[label, { marginBottom: 8 }]}>광고 한마디</Text>
                        <TextInput
                            placeholder="예) 건당 100원 발송 현장 바로 콜 뜨는 광고"
                            placeholderTextColor={colors.subText}
                            value={highlight}
                            onChangeText={setHighlight}
                            maxLength={40}
                            style={inputStyle}
                        />
                    </View>

                    {/* 상호 / 담당자 / 연락처 */}
                    <View style={{ marginBottom: 16 }}>
                        <Text style={[label, { marginBottom: 8 }]}>상호</Text>
                        <TextInput
                            placeholder="예) 대원파트너스"
                            placeholderTextColor={colors.subText}
                            value={companyAgency}
                            onChangeText={setCompanyAgency}
                            style={inputStyle}
                        />
                    </View>

                    <View style={{ marginBottom: 16 }}>
                        <Text style={[label, { marginBottom: 8 }]}>담당자</Text>
                        <TextInput
                            placeholder="예) 김대원 이사"
                            placeholderTextColor={colors.subText}
                            value={agent}
                            onChangeText={setAgent}
                            style={inputStyle}
                        />
                    </View>

                    <View style={{ marginBottom: 16 }}>
                        <Text style={[label, { marginBottom: 8 }]}>연락처</Text>
                        <TextInput
                            placeholder="예) 010-1234-5678"
                            placeholderTextColor={colors.subText}
                            value={agencyCall}
                            onChangeText={v => setAgencyCall(mobile(v))}
                            keyboardType="phone-pad"
                            style={inputStyle}
                        />
                    </View>



                    {/* 업무 분류 */}
                    <View style={{ marginBottom: 16 }}>
                        <Text style={[label, { marginBottom: 8 }]}>업무 분류</Text>
                        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                            {JOB_INDUSTRIES.map(job => {
                                const active = jobIndustry === job;
                                return (
                                    <TouchableOpacity
                                        key={job}
                                        onPress={() => setJobIndustry(job)}
                                        style={{
                                            paddingVertical: 8,
                                            paddingHorizontal: 14,
                                            borderRadius: 999,
                                            borderWidth: 1,
                                            borderColor: active ? colors.primary : colors.border,
                                            backgroundColor: active ? colors.primary : colors.card,
                                        }}
                                    >
                                        <Text
                                            style={{
                                                color: active ? "#fff" : colors.text,
                                                fontWeight: "600",
                                            }}
                                        >
                                            {job}
                                        </Text>
                                    </TouchableOpacity>
                                );
                            })}
                        </View>
                    </View>

                    {/* 업무 1~4 동적폼 */}
                    <View style={{ marginBottom: 0 }}>
                        <Text style={[label, { marginBottom: 8 }]}>업무 상세 (최대 4개)</Text>

                        {/* 버튼 배열 – 근무후생 칩 느낌 */}
                        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
                            {WORK_ROLES.map((role, idx) => {
                                const active = selectedWorks.has(role);
                                return (
                                    <TouchableOpacity
                                        key={role}
                                        onPress={() => toggleWork(role)}
                                        style={{
                                            paddingVertical: 10,
                                            paddingHorizontal: 16,
                                            borderRadius: 12,
                                            borderWidth: 1,
                                            borderColor: active ? colors.primary : colors.border,
                                            backgroundColor: active ? colors.primary : colors.card,
                                        }}
                                    >
                                        <Text
                                            style={{
                                                color: active ? "#fff" : colors.text,
                                                fontWeight: "600",
                                            }}
                                        >
                                            {active ? "✓ " : ""}
                                            {role}
                                        </Text>
                                    </TouchableOpacity>
                                );
                            })}
                        </View>

                        {/* 선택된 업무들에 대한 인풋들 – write.tsx 동적폼 스타일 */}
                        <View>
                            {WORK_ROLES.map((role, index) =>
                                selectedWorks.has(role) ? (
                                    <View key={role} style={{ marginBottom: 12 }}>
                                        <Text style={[label, { marginBottom: 6 }]}>{role}</Text>
                                        <TextInput
                                            placeholder="업무 내용을 입력하세요 (예: 온라인 광고 집행, DM 발송 등)"
                                            placeholderTextColor={colors.subText}
                                            value={workText[role]}
                                            onChangeText={text =>
                                                setWorkText(prev => ({
                                                    ...prev,
                                                    [role]: text,
                                                }))
                                            }
                                            style={inputStyle}
                                        />
                                    </View>
                                ) : null
                            )}
                        </View>
                    </View>

                    {/* 상세 내용 */}
                    <View style={{ marginBottom: 16 }}>
                        <Text style={[label, { marginBottom: 8 }]}>상세 내용</Text>
                        <TextInput
                            placeholder="상세 내용을 입력하세요"
                            placeholderTextColor={colors.subText}
                            value={content}
                            onChangeText={setContent}
                            multiline
                            style={[
                                inputStyle,
                                { minHeight: 200, textAlignVertical: "top" },
                            ]}
                        />
                    </View>


                    {/* 사업지 주소 + 지도 모달 */}
                    <View style={{ marginBottom: 16 }}>
                        <NaverMap
                            title="사업지 주소"
                            placeholder="도로명 주소를 선택하세요"
                            address={businessAddress}
                            lat={businessLat}
                            lng={businessLng}
                            under={10}
                            onOpenModal={() => {
                                setShowBizModal(true);
                            }}
                        />
                    </View>

                    {/* 등록 버튼 */}
                    <TouchableOpacity
                        onPress={submit}
                        style={{
                            backgroundColor: colors.primary,
                            borderRadius: 16,
                            paddingVertical: 14,
                            alignItems: "center",
                            marginBottom: 40,
                        }}
                    >
                        <Text style={{ color: "#fff", fontWeight: "bold", fontSize: 16 }}>
                            광고글 등록하기
                        </Text>
                    </TouchableOpacity>
                </ScrollView>

                {/* 사업지 지도 모달 */}
                <BusinessPicker
                    visible={showBizModal}
                    onClose={() => setShowBizModal(false)}
                    onPick={(loc: LocationSel) => {
                        onPickBiz(loc);
                        setShowBizModal(false);
                    }}
                    clientId={KAKAO_MAP_JS_KEY}
                    initial={{ address: businessAddress || "" }}
                />
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}
