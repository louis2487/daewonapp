import RegionSelectModal from "@/components/RegionSelectModal";
import * as FileSystem from "expo-file-system";
import * as ImagePicker from "expo-image-picker";
import { router, useLocalSearchParams } from "expo-router";
import * as SecureStore from "expo-secure-store";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Animated, ActivityIndicator, Alert, Image, KeyboardAvoidingView, Modal, Platform, Pressable, SafeAreaView, ScrollView, Text, TextInput, TouchableOpacity, View, useColorScheme } from "react-native";
import { useDispatch, useSelector } from "react-redux";
import BusinessPicker from "../components/BusinessMapPicker";
import ScrollNavigator from "../components/ScrollNavigator";
import NaverMap from "../components/ui/navermap";
import WorkPicker from "../components/WorkMapPicker";
import { Auth, Posts } from "../lib/api";
import { RootState } from "../store";
import { setBusinessLocation, setWorkLocation } from "../store/LocationSlice";
import { KAKAO_MAP_JS_KEY } from "@/constants/keys";
import { buildKakaoMapUrl } from "../utils/map";
import { useSafeAreaInsets } from "react-native-safe-area-context";
type LocationSel = {
  lat: number;
  lng: number;
  address?: string;
};
const mobile = (value: string) => {
  const digits = value.replace(/[^0-9]/g, "");
  if (digits.length < 4) return digits;
  if (digits.length < 8)
    return `${digits.slice(0, 3)}-${digits.slice(3)}`;
  return `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7, 11)}`;
};
const comma = (value: string) => {
  const digits = value.replace(/[^0-9]/g, "");
  if (!digits) return "";
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
};
export default function PostWrite() {
  const dispatch = useDispatch();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { work_lat, work_lng, work_address, business_address, business_lat, business_lng } = useSelector((state: RootState) => state.location);
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<any>(null);
  const scrollY = useRef(new Animated.Value(0)).current;
  const [contentHeight, setContentHeight] = useState(1);
  const [layoutHeight, setLayoutHeight] = useState(1);
  const getMetrics = useCallback(
    () => ({ contentHeight, layoutHeight }),
    [contentHeight, layoutHeight]
  );

  const [content, setContent] = useState("");
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [cardTypeSheetVisible, setCardTypeSheetVisible] = useState(false);
  const [selectedCardType, setSelectedCardType] = useState<1 | 2 | 3>(3);
  const [cashBalance, setCashBalance] = useState<number | null>(null);
  const [cashLoading, setCashLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [contractFee, setContractFee] = useState<string | undefined>(undefined);
  const [onetoking, setOneToking] = useState<string | undefined>(undefined);
  const [textColor, setTextColor] = useState("#111111");

  const [showWorkModal, setShowWorkModal] = useState(false);
  const [showBizModal, setShowBizModal] = useState(false);

  const [workplaceAddress, setWorkplaceAddress] = useState<string | undefined>(undefined);
  const [workplaceMapUrl, setWorkplaceMapUrl] = useState<string | undefined>(undefined);
  const [businessAddress, setBusinessAddress] = useState<string | undefined>(undefined);
  const [businessMapUrl, setBusinessMapUrl] = useState<string | undefined>(undefined);

  const [jobIndustry, setJobIndustry] = useState<string | undefined>(undefined);
  const [selectedIndustries, setSelectedIndustries] = useState<Set<string>>(new Set());
  const [jobCategory, setJobCategory] = useState<string | undefined>(undefined);

  const [companyDeveloper, setCompanyDeveloper] = useState<string | undefined>(undefined);
  const [companyConstructor, setCompanyConstructor] = useState<string | undefined>(undefined);
  const [companyTrustee, setCompanyTrustee] = useState<string | undefined>(undefined);
  const [companyAgency, setCompanyAgency] = useState<string | undefined>(undefined);

  const [agencyMan, setAgencyMan] = useState<string | undefined>(undefined);
  const [agencyCall, setAgencyCall] = useState<string | undefined>(undefined);

  const [paySupport, setPaySupport] = useState(false);
  const [mealSupport, setMealSupport] = useState(false);
  const [houseSupport, setHouseSupport] = useState(false);

  const INDUSTRIES = [
    "아파트/상가/오피스",
    "오피스텔/도시형생활주택/레지던스",
    "호텔/리조트/지식산업센터",
    "타운하우스/토지/기타",
  ] as const;

  const INDUSTRY_ITEMS = [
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

  // 업종 모달 사용 위한 상태
  const [industryModalVisible, setIndustryModalVisible] = useState(false);
  const [industryTempSelected, setIndustryTempSelected] = useState<Set<string>>(new Set()); // 임시 선택 저장

  // 모집에서 본부장은 '본부'로 축약
  const ROLES = [
    "총괄",
    "본부",    // 축약 표기
    "팀장",
    "팀원",
    "기타"
  ] as const;
  type Role = typeof ROLES[number];

  // 실제 내부 값은 기존과 동일하게 매핑
  const roleValue: Record<Role, string> = {
    총괄: "총괄",
    본부: "본부장",
    팀장: "팀장",
    팀원: "팀원",
    기타: "기타"
  };

  const ROLES2 = ["일비", "케터링", "숙소", "지원1", "지원2", "지원3", "지원4"] as const;
  type Role2 = typeof ROLES2[number];

  const EXTRA_ROLES = ["지원1", "지원2", "지원3", "지원4"] as const;
  type ExtraRole = typeof EXTRA_ROLES[number];

  const [otherRoleName, setOtherRoleName] = useState("");

  const [fees2, setFees2] = useState<Record<"일비", string>>({ 일비: "" });
  const [House, setHouse] = useState<Record<"숙소", string>>({ 숙소: "" });
  const [cateringYes, setCateringYes] = useState<"예" | "아니오" | null>(null);

  const [extraSupport, setExtraSupport] = useState<
    Record<ExtraRole, { item: string; amount: string }>
  >({
    지원1: { item: "", amount: "" },
    지원2: { item: "", amount: "" },
    지원3: { item: "", amount: "" },
    지원4: { item: "", amount: "" },
  });

  const [regionModalVisible, setRegionModalVisible] = useState(false);
  const [selectedRegion, setSelectedRegion] = useState<{
    province: string;
    city: string;
  } | null>(null);

  const scheme = useColorScheme();
  const isDark = scheme === "dark";

  const colors = {
    background: "#E5C196",
    card: isDark ? "#1c1c1e" : "#fff",
    text: isDark ? "#fff" : "#000",
    subText: isDark ? "#aaa" : "#666",
    border: isDark ? "#333" : "#ddd",
    primary: "#4A6CF7",
    link: isDark ? "#90caf9" : "blue",
  };
  const inputStyle = {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 12,
    backgroundColor: colors.card,
    color: colors.text,
  } as const;

  const baseColors = [
    "black", "#E11D48", "#2563EB", "#14B8A6",
    "#F97316", "#A855F7", "#71717A", "white",

  ];
  const tokingcolors = baseColors.map((c) => {
    if (c === "black") return scheme === "dark" ? "white" : "black";
    if (c === "white") return scheme === "dark" ? "black" : "white";
    return c;
  });

  const label = { fontSize: 16, fontWeight: "bold", color: colors.text } as const;

  const placeholder = isDark ? "#8e8e93" : "#666";

  useEffect(() => {
    if (id) {
      (async () => {
        try {
          const data = await Posts.get(Number(id));
          setTitle(data.title);
          setContent(data.content);
          setSelectedCardType((Number(data.card_type) === 1 || Number(data.card_type) === 2 || Number(data.card_type) === 3) ? (Number(data.card_type) as 1 | 2 | 3) : 3);
          setContractFee(data.contract_fee ?? undefined);
          setWorkplaceAddress(data.workplace_address ?? undefined);
          setWorkplaceMapUrl(data.workplace_map_url ?? undefined);
          setBusinessAddress(data.business_address ?? undefined);
          setBusinessMapUrl(data.business_map_url ?? undefined);
          setJobIndustry(data.job_industry ?? undefined);
          // 업종이 쉼표로 구분된 문자열인 경우 배열로 변환
          if (data.job_industry) {
            const industries = data.job_industry.split(",").map(s => s.trim()).filter(Boolean);
            setSelectedIndustries(new Set(industries));
            setIndustryTempSelected(new Set(industries));
          } else {
            setSelectedIndustries(new Set());
            setIndustryTempSelected(new Set());
          }
          setJobCategory(data.job_category ?? undefined);
          setCompanyDeveloper(data.company_developer ?? undefined);
          setCompanyConstructor(data.company_constructor ?? undefined);
          setCompanyTrustee(data.company_trustee ?? undefined);
          setCompanyAgency(data.company_agency ?? undefined);
          setAgencyCall(data.agency_call ?? undefined);
          setPaySupport(!!data.pay_support);
          setMealSupport(!!data.meal_support);
          setHouseSupport(!!data.house_support);
          setOneToking(data.highlight_content ?? undefined);
          setTextColor(data.highlight_color ?? "#111111");
          setAgencyMan(data.agent ?? undefined);
          setSelectedRegion({
            province: data.province,
            city: data.city,
          });
          // mapping for internal role keys
          const nextSelected = new Set<Role>();
          const nextFees: Record<Role, string> = {
            총괄: "",
            본부: "",
            팀장: "",
            팀원: "",
            기타: "",
          };

          if (data.total_use) {
            nextSelected.add("총괄");
            nextFees["총괄"] = data.total_fee ?? "";
          }
          if (data.branch_use) {
            nextSelected.add("본부");
            nextFees["본부"] = data.branch_fee ?? "";
          }
          if (data.leader_use) {
            nextSelected.add("팀장");
            nextFees["팀장"] = data.leader_fee ?? "";
          }
          if (data.member_use) {
            nextSelected.add("팀원");
            nextFees["팀원"] = data.member_fee ?? "";
          }

          setSelected(nextSelected);
          setFees(nextFees);

          const nextSelected2 = new Set<Role2>();
          const nextFees2: Record<"일비", string> = { 일비: "" };
          let nextHouse: Record<"숙소", string> = { 숙소: "" };
          let nextCatering: "예" | "아니오" | null = null;
          const nextExtra: Record<ExtraRole, { item: string; amount: string }> = {
            지원1: { item: "", amount: "" },
            지원2: { item: "", amount: "" },
            지원3: { item: "", amount: "" },
            지원4: { item: "", amount: "" },
          };

          if (data.pay_use) {
            nextSelected2.add("일비");
            nextFees2.일비 = data.pay_sup ?? "";
          }

          if (data.meal_use) {
            nextSelected2.add("케터링");
            if (typeof data.meal_sup === "boolean") {
              nextCatering = data.meal_sup ? "예" : "아니오";
            }
          }

          if (data.house_use) {
            nextSelected2.add("숙소");
            nextHouse.숙소 = data.house_sup ?? "";
          }

          if (data.item1_use) {
            nextSelected2.add("지원1");
            nextExtra["지원1"] = {
              item: data.item1_type ?? "",
              amount: data.item1_sup ?? "",
            };
          }
          if (data.item2_use) {
            nextSelected2.add("지원2");
            nextExtra["지원2"] = {
              item: data.item2_type ?? "",
              amount: data.item2_sup ?? "",
            };
          }
          if (data.item3_use) {
            nextSelected2.add("지원3");
            nextExtra["지원3"] = {
              item: data.item3_type ?? "",
              amount: data.item3_sup ?? "",
            };
          }
          if (data.item4_use) {
            nextSelected2.add("지원4");
            nextExtra["지원4"] = {
              item: data.item4_type ?? "",
              amount: data.item4_sup ?? "",
            };
          }

          setSelected2(nextSelected2);
          setFees2(nextFees2);
          setHouse(nextHouse);
          setCateringYes(nextCatering);
          setExtraSupport(nextExtra);

          dispatch(setWorkLocation({
            work_lat: data.workplace_lat ?? undefined,
            work_lng: data.workplace_lng ?? undefined,
            work_address: data.workplace_address ?? undefined,
            work_zoom: 15,
          }));

          dispatch(setBusinessLocation({
            business_lat: data.business_lat ?? undefined,
            business_lng: data.business_lng ?? undefined,
            business_address: data.business_address ?? undefined,
            business_zoom: 15,
          }));
          if (data.image_url) setImageUri(data.image_url);
        } catch (e) {
          Alert.alert("불러오기 실패", "게시글 데이터를 가져올 수 없습니다.");
        }
      })();
    }
  }, [id]);

  useEffect(() => {
    if (!cardTypeSheetVisible) return;
    (async () => {
      try {
        setCashLoading(true);
        const username = await SecureStore.getItemAsync("username");
        if (!username) {
          setCashBalance(null);
          return;
        }
        const summary = await Auth.getMyPageSummary(String(username));
        if (summary?.status === 0) {
          setCashBalance(summary.cash_balance ?? 0);
        } else {
          setCashBalance(null);
        }
      } catch {
        setCashBalance(null);
      } finally {
        setCashLoading(false);
      }
    })();
  }, [cardTypeSheetVisible]);

  const pickImage = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.8,
    });
    if (!res.canceled) setImageUri(res.assets[0].uri);
  };

  const submit = async (cardType: 1 | 2 | 3) => {
    if (submitting) return;
    setSubmitting(true);
    const [isLogin, username] = await Promise.all([
      SecureStore.getItemAsync("isLogin"),
      SecureStore.getItemAsync("username"),
    ]);

    try {
      if (!isLogin) {
        Alert.alert("로그인이 필요합니다");
        return;
      }

      let imageUrl: string | undefined;

      if (imageUri && !imageUri.startsWith("http")) {
        const b64 = await FileSystem.readAsStringAsync(imageUri, { encoding: "base64" });
        const upload = await fetch("https://api.smartgauge.co.kr/upload/base64", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ filename: `img_${Date.now()}.jpg`, base64: b64 }),
        });
        const data = await upload.json();
        imageUrl = data.url;
      } else if (imageUri) {
        imageUrl = imageUri;
      }
      const payload = {
        title, content,
        image_url: imageUrl,
        contract_fee: contractFee,
        workplace_address: workplaceAddress || undefined,
        workplace_map_url: workplaceMapUrl || undefined,

        workplace_lat: work_lat || undefined,
        workplace_lng: work_lng || undefined,
        business_lat: business_lat || undefined,
        business_lng: business_lng || undefined,

        business_address: businessAddress || undefined,
        business_map_url: businessMapUrl || undefined,

        job_industry: selectedIndustries.size > 0 ? Array.from(selectedIndustries).join(",") : undefined,
        job_category: jobCategory || undefined,

        pay_support: !!paySupport,
        meal_support: !!mealSupport,
        house_support: !!houseSupport,

        company_developer: companyDeveloper || undefined,
        company_constructor: companyConstructor || undefined,
        company_trustee: companyTrustee || undefined,
        company_agency: companyAgency || undefined,

        agency_call: agencyCall || undefined,
        status: "published",

        highlight_color: textColor || undefined,
        highlight_content: onetoking || undefined,

        total_use: selected.has("총괄"),
        total_fee: fees["총괄"] || undefined,

        branch_use: selected.has("본부"),
        branch_fee: fees["본부"] || undefined,

        leader_use: selected.has("팀장"),
        leader_fee: fees["팀장"] || undefined,

        member_use: selected.has("팀원"),
        member_fee: fees["팀원"] || undefined,

        pay_use: selected2.has("일비"),
        pay_sup: fees2.일비 || undefined,

        meal_use: selected2.has("케터링"),
        meal_sup:
          selected2.has("케터링") && cateringYes !== null
            ? cateringYes === "예"
            : undefined,

        house_use: selected2.has("숙소"),
        house_sup: House.숙소 || undefined,

        item1_use: selected2.has("지원1"),
        item1_type: extraSupport["지원1"].item || undefined,
        item1_sup: extraSupport["지원1"].amount || undefined,

        item2_use: selected2.has("지원2"),
        item2_type: extraSupport["지원2"].item || undefined,
        item2_sup: extraSupport["지원2"].amount || undefined,

        item3_use: selected2.has("지원3"),
        item3_type: extraSupport["지원3"].item || undefined,
        item3_sup: extraSupport["지원3"].amount || undefined,

        item4_use: selected2.has("지원4"),
        item4_type: extraSupport["지원4"].item || undefined,
        item4_sup: extraSupport["지원4"].amount || undefined,

        province: selectedRegion?.province || undefined,
        city: selectedRegion?.city || undefined,

        agent: agencyMan || undefined,
        card_type: cardType,

      };

      if (id) {
        await Posts.update(Number(id), payload);
      } else {
        await Posts.create(payload, username ?? "");
      }

      router.back();
    } catch (e: any) {
      const msg =
        e?.response?.data?.detail ??
        e?.response?.data?.message ??
        e?.message ??
        "잠시 후 다시 시도해주세요";
      Alert.alert("업로드 실패", msg);
    } finally {
      setSubmitting(false);
    }
  };

  const openCardTypeSheet = async () => {
    if (!title.trim()) {
      Alert.alert("확인", "제목을 입력해주세요.");
      return;
    }
    if (!content.trim()) {
      Alert.alert("확인", "상세 내용을 입력해주세요.");
      return;
    }
    const isLogin = await SecureStore.getItemAsync("isLogin");
    if (!isLogin) {
      Alert.alert("로그인이 필요합니다");
      return;
    }
    // 수정 모드에서는 결제 선택 없이 기존 card_type으로 업데이트만 수행
    if (id) {
      void submit(selectedCardType);
      return;
    }
    setCardTypeSheetVisible(true);
  };

  const confirmAndSubmit = (cardType: 1 | 2 | 3) => {
    const cost = cardType === 1 ? 80000 : cardType === 2 ? 30000 : 0;
    if (cost > 0 && cashBalance !== null && cashBalance < cost) {
      Alert.alert("캐시 부족", `현재 캐시(${cashBalance.toLocaleString()}원)가 부족합니다.`);
      return;
    }

    const typeLabel = cardType === 1 ? "유료 1유형" : cardType === 2 ? "유료 2유형" : "무료 3유형";
    const body =
      cost > 0
        ? `${typeLabel}으로 등록합니다.\n등록 시 ${cost.toLocaleString()}원 캐시가 차감됩니다.`
        : `${typeLabel}으로 등록합니다.\n무료 등록입니다.`;

    Alert.alert("등록 확인", body, [
      { text: "취소", style: "cancel" },
      {
        text: "등록",
        onPress: () => {
          setSelectedCardType(cardType);
          setCardTypeSheetVisible(false);
          void submit(cardType);
        },
      },
    ]);
  };

  const onPickWork = ({ address, lat, lng }: LocationSel) => {
    setWorkplaceAddress(address);
    setWorkplaceMapUrl(buildKakaoMapUrl(lat, lng));
    setShowWorkModal(false);
  };

  const onPickBiz = ({ address, lat, lng }: LocationSel) => {
    setBusinessAddress(address);
    setBusinessMapUrl(buildKakaoMapUrl(lat, lng));
    setShowBizModal(false);
  };

  const [selected, setSelected] = useState<Set<Role>>(new Set());
  const [fees, setFees] = useState<Record<Role, string>>({
    총괄: "",
    본부: "",
    팀장: "",
    팀원: "",
    기타: "",
  });

  const [selected2, setSelected2] = useState<Set<Role2>>(new Set());
  const toggleRole = (role: Role) => {
    setSelected(prev => {
      const next = new Set(prev);
      next.has(role) ? next.delete(role) : next.add(role);
      return next;
    });
  };

  const onChangeDailyFee = (v: string) =>
    setFees2(prev => ({ ...prev, 일비: comma(v) }));

  const onChangeHouse = (v: string) =>
    setFees2(prev => ({ ...prev, 숙소: v }));

  const onChangeExtraItem = (role: ExtraRole, v: string) =>
    setExtraSupport(prev => ({ ...prev, [role]: { ...prev[role], item: v } }));

  const onChangeExtraAmount = (role: ExtraRole, v: string) =>
    setExtraSupport(prev => ({ ...prev, [role]: { ...prev[role], amount: comma(v) } }));

  const toggleRole2 = (role: Role2) => {
    setSelected2(prev2 => {
      const next = new Set(prev2);
      next.has(role) ? next.delete(role) : next.add(role);
      return next;
    });
  };

  const onChangeFee = (role: Role, v: string) =>
    setFees(prev => ({ ...prev, [role]: comma(v) }));

  // --- Start of RELEVANT UI Rewrite ---
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.select({ ios: "padding", android: "height" }) as any}
        keyboardVerticalOffset={100}
      >
        <Animated.ScrollView 
          ref={scrollRef}
          contentContainerStyle={{ 
            padding: 16, 
            paddingBottom: 100,
            gap: 0, 
            backgroundColor: colors.background 
          }}
          onContentSizeChange={(_, h) => setContentHeight(h)}
          onLayout={(e) => setLayoutHeight(e.nativeEvent.layout.height)}
          onScroll={Animated.event(
            [{ nativeEvent: { contentOffset: { y: scrollY } } }],
            { useNativeDriver: false }
          )}
          scrollEventThrottle={16}
        >

          <Text style={{ fontSize: 18, fontWeight: "bold", marginBottom: 10, color: colors.text }}>
            구인등록을 위해 입력해주세요
          </Text>

          {/* 소개 이미지 */}
          <View>
            <Text style={[label, { marginBottom: 12, marginTop: 10 }]}>소개 이미지</Text>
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
                borderRadius: 16,
                paddingVertical: 12,
                paddingHorizontal: 16,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Text style={{ color: "#fff", fontWeight: "bold" }}>이미지 선택</Text>
            </TouchableOpacity>
          </View>

          {/* 제목 */}
          <View>
            <Text style={[label, { marginTop: 10, marginBottom: 10 }]}>제목</Text>
            <TextInput
              placeholderTextColor={placeholder}
              value={title}
              onChangeText={setTitle}
              style={inputStyle}
            />
          </View>

          {/* 현장 한마디 */}
          <View style={{ marginTop: 20 }}>
            <Text style={[label, { fontWeight: "700", fontSize: 16, marginBottom: 8 }]}>
              현장 한마디
            </Text>

            {/* 색상 팔레트 */}
            <View
              style={{
                flexDirection: "row",
                flexWrap: "wrap",
                gap: 10,
                marginBottom: 10,
              }}
            >
              {tokingcolors.map((c) => (
                <TouchableOpacity
                  key={c}
                  onPress={() => setTextColor(c)}
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 14,
                    backgroundColor: c,
                    borderWidth: textColor === c ? 2 : 0,
                    borderColor: scheme === "dark" ? "#fff" : "#000",
                  }}
                />
              ))}
            </View>

            {/* 입력창 */}
            <TextInput
              placeholderTextColor={placeholder}
              value={onetoking}
              maxLength={31}
              onChangeText={setOneToking}
              style={[inputStyle, { color: textColor }]}
            />
          </View>

          {/* 업종 */}
          <View style={{ marginTop: 10 }}>
            <Text style={label}>업종</Text>
            <TouchableOpacity
              onPress={() => {
                setIndustryTempSelected(new Set(selectedIndustries)); // 현재 선택 복사
                setIndustryModalVisible(true);
              }}
              style={{
                borderWidth: 1,
                borderColor: colors.border,
                borderRadius: 12,
                padding: 12,
                backgroundColor: colors.card,
                marginTop: 10,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                minHeight: 45
              }}
              activeOpacity={0.8}
            >
              <Text style={{ color: selectedIndustries.size > 0 ? colors.text : placeholder }}>
                {selectedIndustries.size > 0
                  ? Array.from(selectedIndustries).join(", ")
                  : "업종을 선택하세요"}
              </Text>
            </TouchableOpacity>
          </View>

          {/* 업종 모달 */}
          <Modal
            transparent={true}
            visible={industryModalVisible}
            animationType="fade"
            onRequestClose={() => setIndustryModalVisible(false)}
          >
            <Pressable
              style={{
                flex: 1,
                backgroundColor: "rgba(0,0,0,0.4)",
                justifyContent: "center",
                alignItems: "center",
              }}
              onPress={() => setIndustryModalVisible(false)}
            >
              <Pressable
                style={{
                  width: "85%",
                  backgroundColor: colors.card,
                  borderRadius: 14,
                  padding: 16,
                }}
                onPress={(e) => e.stopPropagation()}
              >
                {/* 헤더 */}
                <View style={{ marginBottom: 6 }}>
                  <Text style={{ fontSize: 16, fontWeight: "700", color: colors.text }}>
                    업종 선택
                  </Text>
                  <Text style={{ fontSize: 12, color: colors.subText, marginTop: 4, marginBottom: 12 }}>
                    여러 개를 선택할 수 있습니다
                  </Text>
                </View>

                {/* 버튼 그리드 - 3x4 */}
                <View
                  style={{
                    flexDirection: "row",
                    flexWrap: "wrap",
                    justifyContent: "space-between",
                  }}
                >
                  {INDUSTRY_ITEMS.map((industry) => {
                    const active = industryTempSelected.has(industry);
                    return (
                      <Pressable
                        key={industry}
                        onPress={() => {
                          setIndustryTempSelected(prev => {
                            const next = new Set(prev);
                            if (next.has(industry)) {
                              next.delete(industry);
                            } else {
                              next.add(industry);
                            }
                            return next;
                          });
                        }}
                        style={{
                          width: "30%",
                          paddingVertical: 12,
                          marginBottom: 8,
                          borderRadius: 8,
                          borderWidth: 1,
                          borderColor: active ? colors.primary : colors.border,
                          backgroundColor: active ? colors.primary : "transparent",
                          alignItems: "center",
                          justifyContent: "center",
                          minHeight: 48,
                        }}
                      >
                        <Text
                          numberOfLines={1}
                          adjustsFontSizeToFit
                          minimumFontScale={0.7}
                          style={{
                            fontSize: 13,
                            color: active ? "#fff" : colors.text,
                            fontWeight: active ? "700" : "400",
                            textAlign: "center",
                          }}
                        >
                          {industry}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                {/* 버튼 */}
                <View style={{ flexDirection: "row", justifyContent: "flex-end", marginTop: 12, gap: 8 }}>
                  <Pressable
                    onPress={() => setIndustryModalVisible(false)}
                    style={{
                      paddingVertical: 10,
                      paddingHorizontal: 20,
                      borderRadius: 8,
                      borderWidth: 1,
                      borderColor: colors.border,
                    }}
                  >
                    <Text style={{ color: colors.text, fontWeight: "700" }}>취소</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      setSelectedIndustries(new Set(industryTempSelected));
                      setIndustryModalVisible(false);
                    }}
                    style={{
                      paddingVertical: 10,
                      paddingHorizontal: 20,
                      borderRadius: 8,
                      backgroundColor: colors.primary,
                    }}
                  >
                    <Text style={{ color: "#fff", fontWeight: "700" }}>확인</Text>
                  </Pressable>
                </View>
              </Pressable>
            </Pressable>
          </Modal>

          {/* 지역 선택 */}
          <View style={{ marginTop: 10 }}>
            <Text style={label}>지역</Text>

            <Pressable
              style={{
                borderWidth: 1,
                borderColor: colors.border,
                borderRadius: 12,
                padding: 12,
                backgroundColor: colors.card,
                marginTop: 10,
              }}
              onPress={() => setRegionModalVisible(true)}
            >
              <Text style={{ fontSize: 14, color: colors.text }}>
                {selectedRegion
                  ? `${selectedRegion.province} ${selectedRegion.city}`
                  : "지역을 선택하세요"}
              </Text>
            </Pressable>
          </View>

          <RegionSelectModal
            visible={regionModalVisible}
            onClose={() => setRegionModalVisible(false)}
            onSelect={(province, city) => {
              setSelectedRegion({
                province,
                city,
              });
            }}
          />

          {/* 모집 섹션: 한 줄로 버튼 나열 */}
          <View style={{ flex: 1 }}>
            <Text style={[label, { marginBottom: 8, marginTop: 10 }]}>모집</Text>
            <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 12 }}>
              {ROLES.map((role, idx) => {
                const active = selected.has(role);
                return (
                  <TouchableOpacity
                    key={role}
                    onPress={() => toggleRole(role)}
                    style={{
                      flex: 1,
                      alignItems: "center",
                      justifyContent: "center",
                      marginHorizontal: idx !== 0 && idx !== ROLES.length - 1 ? 3 : 0,
                      marginRight: idx === ROLES.length - 1 ? 0 : 3,
                      marginLeft: idx === 0 ? 0 : 3,
                      backgroundColor: active ? colors.primary : colors.card,
                      borderWidth: 1,
                      borderColor: active ? colors.primary : colors.border,
                      borderRadius: 12,
                      paddingVertical: 10,
                    }}
                  >
                    <Text style={{ color: active ? "#fff" : colors.text, fontWeight: "600" }}>
                      {active ? "✓ " : ""}
                      {role}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* 2) 선택된 항목만 입력창, 본부장일 경우 "본부장 수수료"로 라벨 */}
            {ROLES.map((role) =>
              selected.has(role) ? (
                role === "기타" ? (
                  <View key={role} style={{ marginBottom: 12 }}>
                    <Text style={[label, { marginBottom: 6 }]}>기타 (직접입력)</Text>
                    <TextInput
                      placeholder="예) 알바, 용역"
                      placeholderTextColor={placeholder}
                      value={otherRoleName}
                      onChangeText={setOtherRoleName}
                      style={inputStyle}
                    />

                    <Text style={[label, { marginBottom: 6, marginTop: 10 }]}>
                      {otherRoleName ? `${otherRoleName} 수수료` : "수수료"}
                    </Text>
                    <TextInput
                      placeholder="예) 5,000,000"
                      placeholderTextColor={placeholder}
                      value={fees["기타"]}
                      onChangeText={(v) => onChangeFee("기타", v)}
                      style={inputStyle}
                      keyboardType="number-pad"
                      editable={otherRoleName.trim().length > 0}
                    />
                  </View>
                ) : (
                  <View key={role} style={{ marginBottom: 12 }}>
                    <Text style={[label, { marginBottom: 6 }]}>
                      {role === "본부" ? "본부장 수수료" : `${role} 수수료`}
                    </Text>
                    <TextInput
                      placeholder="예) 5,000,000"
                      placeholderTextColor={placeholder}
                      value={fees[role]}
                      onChangeText={(v) => onChangeFee(role, v)}
                      style={inputStyle}
                      keyboardType="number-pad"
                    />
                  </View>
                )
              ) : null
            )}
          </View>

          <View>
            <Text style={[label, { marginBottom: 12 }]}>시행사</Text>
            <TextInput
              placeholder="예) ○ ○ 시 행"
              placeholderTextColor={placeholder}
              value={companyDeveloper}
              onChangeText={setCompanyDeveloper}
              style={[inputStyle]}
            />
          </View>

          <View>
            <Text style={[label, { marginBottom: 12, marginTop: 10 }]}>시공사</Text>
            <TextInput
              placeholder="예) ○ ○ 건 설"
              placeholderTextColor={placeholder}
              value={companyConstructor}
              onChangeText={setCompanyConstructor}
              style={inputStyle}
            />
          </View>

          <View>
            <Text style={[label, { marginBottom: 12, marginTop: 10 }]}>신탁사</Text>
            <TextInput
              placeholder="예) ○ ○ 신 탁"
              placeholderTextColor={placeholder}
              value={companyTrustee}
              onChangeText={setCompanyTrustee}
              style={inputStyle}
            />
          </View>

          <View>
            <Text style={[label, { marginBottom: 12, marginTop: 10 }]}>대행사</Text>
            <TextInput
              placeholder="예) 대원파트너스"
              placeholderTextColor={placeholder}
              value={companyAgency}
              onChangeText={setCompanyAgency}
              style={inputStyle}
            />
          </View>

          <View>
            <Text style={[label, { marginBottom: 8, marginTop: 10 }]}>근무후생</Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
              {(["일비", "케터링", "숙소"] as const).map((role) => {
                const active = selected2.has(role);
                return (
                  <TouchableOpacity
                    key={role}
                    onPress={() => toggleRole2(role)}
                    style={{
                      paddingVertical: 10,
                      paddingHorizontal: 16,
                      borderRadius: 12,
                      borderWidth: 1,
                      borderColor: active ? colors.primary : colors.border,
                      backgroundColor: active ? colors.primary : colors.card,
                    }}
                  >
                    <Text style={{ color: active ? "#fff" : colors.text, fontWeight: "600" }}>
                      {active ? "✓ " : ""}
                      {role}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
              {(["지원1", "지원2", "지원3", "지원4"] as const).map((role) => {
                const active = selected2.has(role);
                return (
                  <TouchableOpacity
                    key={role}
                    onPress={() => toggleRole2(role)}
                    style={{
                      paddingVertical: 10,
                      paddingHorizontal: 16,
                      borderRadius: 12,
                      borderWidth: 1,
                      borderColor: active ? colors.primary : colors.border,
                      backgroundColor: active ? colors.primary : colors.card,
                    }}
                  >
                    <Text style={{ color: active ? "#fff" : colors.text, fontWeight: "600" }}>
                      {active ? "✓ " : ""}
                      {role}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <View>
              {selected2.has("일비") && (
                <View style={{ marginBottom: 12 }}>
                  <Text style={[label, { marginBottom: 6 }]}>일비 지원</Text>
                  <TextInput
                    placeholder="예) 10,000"
                    placeholderTextColor={placeholder}
                    value={fees2.일비}
                    onChangeText={onChangeDailyFee}
                    style={inputStyle}
                    keyboardType="number-pad"
                  />
                </View>
              )}
              {selected2.has("케터링") && (
                <View style={{ marginBottom: 12 }}>
                  <Text style={[label, { marginBottom: 6 }]}>케터링 지원</Text>
                  <View style={{ flexDirection: "row", gap: 8 }}>
                    {(["예", "아니오"] as const).map(opt => {
                      const active = cateringYes === opt;
                      return (
                        <TouchableOpacity
                          key={opt}
                          onPress={() => setCateringYes(opt)}
                          style={{
                            paddingVertical: 10,
                            paddingHorizontal: 16,
                            borderRadius: 12,
                            borderWidth: 1,
                            borderColor: active ? colors.primary : colors.border,
                            backgroundColor: active ? colors.primary : colors.card,
                          }}
                        >
                          <Text style={{ color: active ? "#fff" : colors.text, fontWeight: "600" }}>
                            {opt}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              )}</View>

            {selected2.has("숙소") && (
              <View style={{ marginBottom: 12 }}>
                <Text style={[label, { marginBottom: 6 }]}>숙소 지원</Text>

                <TextInput
                  placeholder="예) 지원비 2만"
                  placeholderTextColor="#888"
                  value={House.숙소}
                  onChangeText={(text) => setHouse({ 숙소: text })} // ✅ 상태 업데이트
                  style={inputStyle}
                  keyboardType="default"
                />
              </View>
            )}
            <View>
              {/* 지원1~3: 항목 + 금액 */}
              {EXTRA_ROLES.map((role) =>
                selected2.has(role) ? (
                  <View key={role} style={{ marginBottom: 12 }}>
                    <Text style={[label, { marginBottom: 6 }]}>{role}</Text>
                    <View style={{ gap: 8 }}>
                      <TextInput
                        placeholder="항목 [예) 교통비]"
                        placeholderTextColor={placeholder}
                        value={extraSupport[role].item}
                        onChangeText={v => onChangeExtraItem(role, v)}
                        style={inputStyle}
                        keyboardType="default"
                      />
                      <TextInput
                        placeholder="금액 [예) 20,000]"
                        placeholderTextColor={placeholder}
                        value={extraSupport[role].amount}
                        onChangeText={v => onChangeExtraAmount(role, v)}
                        style={inputStyle}
                        keyboardType="number-pad"
                      />
                    </View>
                  </View>
                ) : null
              )}
            </View></View>

          {/* 상세 내용 */}
          <View>
            <Text style={[label, { marginBottom: 12 }]}>상세 내용</Text>
            <TextInput
              placeholder="내용을 입력하세요"
              placeholderTextColor={placeholder}
              value={content}
              onChangeText={setContent}
              multiline
              style={[
                inputStyle,
                { minHeight: 200, textAlignVertical: "top" },
              ]}
            />
          </View>

          {/* 담당자/연락처 */}
          <View>
            <Text style={[label, { marginBottom: 12, marginTop: 10 }]}>담당자</Text>
            <TextInput
              placeholder="예) 김대원 이사"
              placeholderTextColor={placeholder}
              value={agencyMan}
              onChangeText={setAgencyMan}
              style={inputStyle}
            />
          </View>

          <View>
            <Text style={[label, { marginBottom: 12, marginTop: 10 }]}>연락처</Text>
            <TextInput
              placeholder="예) 010-1234-5678"
              placeholderTextColor={placeholder}
              value={agencyCall}
              onChangeText={(v) => setAgencyCall(mobile(v))}
              keyboardType="phone-pad"
              style={[inputStyle, { marginBottom: 12 }]}
            />
          </View>

          <View>
            <NaverMap
              title="사업지 주소"
              placeholder="도로명 주소"
              address={business_address}
              lat={business_lat}
              lng={business_lng}
              under={10}
              onOpenModal={() => setShowBizModal(true)}
            />
          </View>

          <View style={{ marginTop: 15, marginBottom: 6 }}>
            <NaverMap
              title="근무지 주소"
              placeholder="도로명 주소"
              address={work_address}
              lat={work_lat}
              lng={work_lng}
              under={10}
              onOpenModal={() => setShowWorkModal(true)}
            />
          </View>

          <TouchableOpacity
            onPress={openCardTypeSheet}
            disabled={submitting}
            style={{
              backgroundColor: colors.primary,
              borderRadius: 16,
              paddingVertical: 12,
              paddingHorizontal: 16,
              alignItems: "center",
              justifyContent: "center",
              marginTop: 20,
              marginBottom: 50,
              opacity: submitting ? 0.6 : 1,
            }}
          >
            <Text style={{ color: "#fff", fontWeight: "bold" }}>
              {submitting ? (id ? "수정 중..." : "등록 중...") : (id ? "수정" : "게시")}
            </Text>
          </TouchableOpacity>
        </Animated.ScrollView>

        <ScrollNavigator
          scrollY={scrollY}
          getMetrics={getMetrics}
          rightOffset={0}
          onTop={() => scrollRef.current?.scrollTo({ y: 0, animated: true })}
          onBottom={() =>
            scrollRef.current?.scrollTo({
              y: Math.max(contentHeight - layoutHeight, 0),
              animated: true,
            })
          }
          bottomOffset={insets.bottom + 8}
          topOffset={0}
          trackOpacity={0.6}
          thumbOpacity={1.0}
          barWidth={4}
        />

        <Modal
          transparent
          visible={cardTypeSheetVisible}
          animationType="fade"
          onRequestClose={() => {
            if (!submitting) setCardTypeSheetVisible(false);
          }}
        >
          <Pressable
            style={{
              flex: 1,
              backgroundColor: "rgba(0,0,0,0.4)",
              justifyContent: "center",
              alignItems: "flex-end",
            }}
            onPress={() => {
              if (!submitting) setCardTypeSheetVisible(false);
            }}
          >
            <Pressable
              style={{
                width: "82%",
                height: "100%",
                backgroundColor: colors.card,
                padding: 16,
                borderTopLeftRadius: 18,
                borderBottomLeftRadius: 18,
                borderLeftWidth: 1,
                borderLeftColor: colors.border,
              }}
              onPress={(e) => e.stopPropagation()}
            >
              <View style={{ marginTop: 40 }}>
                <Text style={{ fontSize: 18, fontWeight: "800", color: colors.text }}>
                  등록 유형 선택
                </Text>
                <View style={{ marginTop: 8 }}>
                  {cashLoading ? (
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                      <ActivityIndicator />
                      <Text style={{ color: colors.subText }}>캐시 확인 중...</Text>
                    </View>
                  ) : (
                    <Text style={{ color: colors.subText }}>
                      현재 캐시: {cashBalance === null ? "-" : `${cashBalance.toLocaleString()}원`}
                    </Text>
                  )}
                </View>

                <View style={{ marginTop: 16, gap: 10 }}>
                  {(
                    [
                      { ct: 1 as const, title: "유료 1유형", desc: "상단 노출/강조", price: 80000 },
                      { ct: 2 as const, title: "유료 2유형", desc: "중간 노출/강조", price: 30000 },
                      { ct: 3 as const, title: "무료 3유형", desc: "일반 등록", price: 0 },
                    ] as const
                  ).map((it) => {
                    const active = selectedCardType === it.ct;
                    return (
                      <TouchableOpacity
                        key={String(it.ct)}
                        onPress={() => confirmAndSubmit(it.ct)}
                        disabled={submitting}
                        style={{
                          borderWidth: 1,
                          borderColor: active ? colors.primary : colors.border,
                          backgroundColor: active ? (isDark ? "#24366e" : "#EEF4FF") : colors.card,
                          borderRadius: 14,
                          padding: 14,
                          opacity: submitting ? 0.6 : 1,
                        }}
                      >
                        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                          <Text style={{ color: colors.text, fontSize: 16, fontWeight: "800" }}>
                            {it.title}
                          </Text>
                          <Text style={{ color: colors.primary, fontWeight: "900" }}>
                            {it.price === 0 ? "무료" : `${it.price.toLocaleString()}원`}
                          </Text>
                        </View>
                        <Text style={{ marginTop: 6, color: colors.subText, fontSize: 13 }}>
                          {it.desc}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <TouchableOpacity
                  onPress={() => {
                    if (!submitting) setCardTypeSheetVisible(false);
                  }}
                  style={{
                    marginTop: 14,
                    borderRadius: 14,
                    paddingVertical: 12,
                    alignItems: "center",
                    borderWidth: 1,
                    borderColor: colors.border,
                  }}
                  disabled={submitting}
                >
                  <Text style={{ color: colors.text, fontWeight: "800" }}>닫기</Text>
                </TouchableOpacity>
              </View>
            </Pressable>
          </Pressable>
        </Modal>

        <WorkPicker
          visible={showWorkModal}
          onClose={() => setShowWorkModal(false)}
          onPick={onPickWork}
          clientId={KAKAO_MAP_JS_KEY}
          initial={{
            address: workplaceAddress || "",
            lat: work_lat,
            lng: work_lng,
          }}
          business={{ address: business_address, lat: business_lat, lng: business_lng }}
        />

        <BusinessPicker
          visible={showBizModal}
          onClose={() => setShowBizModal(false)}
          onPick={onPickBiz}
          clientId={KAKAO_MAP_JS_KEY}
          initial={{ address: businessAddress || "" }}
        />
      </KeyboardAvoidingView>
    </SafeAreaView >
  );
}
