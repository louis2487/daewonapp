import RegionPickerModal from "@/components/ui/regionPicker";
import * as FileSystem from "expo-file-system";
import * as ImagePicker from "expo-image-picker";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useState } from "react";
import { Alert, Image, KeyboardAvoidingView, Platform, Pressable, SafeAreaView, ScrollView, StyleProp, Text, TextInput, TextStyle, TouchableOpacity, View, ViewStyle, useColorScheme } from "react-native";
import { useDispatch, useSelector } from "react-redux";
import BusinessPicker from "../components/BusinessMapPicker";
import NaverMap from "../components/ui/navermap";
import WorkPicker from "../components/WorkMapPicker";
import { Posts } from "../lib/api";
import { RootState } from "../store";
import { setBusinessLocation, setWorkLocation } from "../store/LocationSlice";
import { buildNaverMapUrl } from "../utils/map";
type LocationSel = {
  lat: number;
  lng: number;
  address?: string;
};

export default function PostWrite() {
  const dispatch = useDispatch();
  const token = useSelector((state: RootState) => state.auth.token);
  const { id } = useLocalSearchParams<{ id?: string }>();

  const { work_lat, work_lng, work_address, business_address, business_lat, business_lng } = useSelector((state: RootState) => state.location);

  const [content, setContent] = useState("");
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [title, setTitle] = useState("");

  const [contractFee, setContractFee] = useState<string | undefined>(undefined);
  const [onetoking, setOneToking] = useState<string | undefined>(undefined);
  const [showWorkModal, setShowWorkModal] = useState(false);
  const [showBizModal, setShowBizModal] = useState(false);


  const [workplaceAddress, setWorkplaceAddress] = useState<string | undefined>(undefined);
  const [workplaceMapUrl, setWorkplaceMapUrl] = useState<string | undefined>(undefined);
  const [businessAddress, setBusinessAddress] = useState<string | undefined>(undefined);
  const [businessMapUrl, setBusinessMapUrl] = useState<string | undefined>(undefined);

  const [jobIndustry, setJobIndustry] = useState<string | undefined>(undefined);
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
  const ROLES = ["본부장", "팀장", "팀원"] as const;
  type Role = typeof ROLES[number];

  const [regionModalVisible, setRegionModalVisible] = useState(false);
  const [selectedRegion, setSelectedRegion] = useState<{
    province: string;
    city: string;
  } | null>(null);

 const scheme = useColorScheme();
  const isDark = scheme === "dark";

const colors = {
    background: isDark ? "#000" : "#fff",
    card: isDark ? "#1c1c1e" : "#f9f9f9",
    text: isDark ? "#fff" : "#000",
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

  const label = { fontSize: 16, fontWeight: "bold", color: colors.text } as const;

  const placeholder = isDark ? "#8e8e93" : "#666";

  useEffect(() => {
    if (id) {
      (async () => {
        try {
          const data = await Posts.get(Number(id));
          setTitle(data.title);
          setContent(data.content);
          setContractFee(data.contract_fee ?? undefined);
          setWorkplaceAddress(data.workplace_address ?? undefined);
          setWorkplaceMapUrl(data.workplace_map_url ?? undefined);
          setBusinessAddress(data.business_address ?? undefined);
          setBusinessMapUrl(data.business_map_url ?? undefined);
          setJobIndustry(data.job_industry ?? undefined);
          setJobCategory(data.job_category ?? undefined);
          setCompanyDeveloper(data.company_developer ?? undefined);
          setCompanyConstructor(data.company_constructor ?? undefined);
          setCompanyTrustee(data.company_trustee ?? undefined);
          setCompanyAgency(data.company_agency ?? undefined);
          setAgencyCall(data.agency_call ?? undefined);
          setPaySupport(!!data.pay_support);
          setMealSupport(!!data.meal_support);
          setHouseSupport(!!data.house_support);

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


  const pickImage = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.8,
    });
    if (!res.canceled) setImageUri(res.assets[0].uri);
  };

  const submit = async () => {
    try {
      if (!token) {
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
            "Authorization": `Bearer ${token}`
          },
          body: JSON.stringify({ filename: `img_${Date.now()}.jpg`, base64: b64 }),
        });
        const data = await upload.json();
        imageUrl = data.url;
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

        job_industry: jobIndustry || undefined,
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
      };

      if (id) {
        await Posts.update(Number(id), payload, token);
      } else {
        await Posts.create(payload, token);
      }

      router.back();
    } catch (e: any) {
      Alert.alert("업로드 실패", e?.message ?? "잠시 후 다시 시도해주세요");
    }
  };

  const onPickWork = ({ address, lat, lng }: LocationSel) => {
    setWorkplaceAddress(address);
    setWorkplaceMapUrl(buildNaverMapUrl(lat, lng));
    setShowWorkModal(false);
  };

  const onPickBiz = ({ address, lat, lng }: LocationSel) => {
    setBusinessAddress(address);
    setBusinessMapUrl(buildNaverMapUrl(lat, lng));
    setShowBizModal(false);
  };

  const [selected, setSelected] = useState<Set<Role>>(new Set());
  const [fees, setFees] = useState<Record<Role, string>>({
    본부장: "",
    팀장: "",
    팀원: "",
  });

  const toggleRole = (role: Role) => {
    setSelected(prev => {
      const next = new Set(prev);
      next.has(role) ? next.delete(role) : next.add(role);
      return next;
    });
  };

  const onChangeFee = (role: Role, v: string) =>
    setFees(prev => ({ ...prev, [role]: v }));

  
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.select({ ios: "padding", android: "height" }) as any}
        keyboardVerticalOffset={100}
      >
        <ScrollView contentContainerStyle={{ padding: 16, gap: 0, backgroundColor: colors.background }}>

          <Text style={{ fontSize: 18, fontWeight: "bold", marginBottom: 10, color: colors.text }}>
            구인공고를 위해 입력해주세요
          </Text>

          {/* 제목 */}
          <View>
            <Text style={[label, { marginBottom: 10 }]}>제목</Text>
            <TextInput
              placeholder="예시)평택신영지웰분양"
              placeholderTextColor={placeholder}
              value={title}
              onChangeText={setTitle}
              style={inputStyle}
            />
          </View>

          {/* 소개 이미지 */}
          <View>
            <Text style={[label, { marginBottom: 12, marginTop: 15 }]}>소개 이미지</Text>
            {imageUri && (
              <Image
                source={{ uri: imageUri }}
                style={{ width: 100, height: 100, borderRadius: 10, marginBottom: 12 }}
              />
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

          {/* 현장 한마디 */}
          <View>
            <Text style={[label, { marginTop: 10 }]}>현장 한마디</Text>
            <TextInput
              placeholder="예시)현장 한마디"
              placeholderTextColor={placeholder}
              value={onetoking}
              onChangeText={setOneToking}
              style={[inputStyle, { marginTop: 10 }]}
            />
          </View>

          {/* 업종 */}
          <View>
            <Text style={[label, { marginTop: 10 }]}>업종</Text>
            <TextInput
              placeholder="예시)아파트"
              placeholderTextColor={placeholder}
              value={jobIndustry}
              onChangeText={setJobIndustry}
              style={[inputStyle, { marginTop: 10 }]}
            />
          </View>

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

          <RegionPickerModal
            visible={regionModalVisible}
            onClose={() => setRegionModalVisible(false)}
            onSelect={(province, city) => setSelectedRegion({ province, city })}
          />

          {/* 모집 역할 토글 */}
          <View style={{ flex: 1 }}>
            <Text style={[label, { marginBottom: 8, marginTop: 10 }]}>모집</Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
              {ROLES.map((role) => {
                const active = selected.has(role);
                return (
                  <TouchableOpacity
                    key={role}
                    onPress={() => toggleRole(role)}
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

            {/* 역할별 수수료 */}
            {ROLES.map((role) =>
              selected.has(role) ? (
                <View key={role} style={{ marginBottom: 12 }}>
                  <Text style={[label, { marginBottom: 6 }]}>{role} 수수료</Text>
                  <TextInput
                    placeholder="예: 5,000,000"
                    placeholderTextColor={placeholder}
                    value={fees[role]}
                    onChangeText={(v) => onChangeFee(role, v)}
                    style={inputStyle}
                    keyboardType="default"
                  />
                </View>
              ) : null
            )}
          </View>

          {/* 회사 관련 입력들 */}
          <View>
            <Text style={[label, { marginBottom: 12 }]}>시행사</Text>
            <TextInput
              placeholder="예시)해조건설"
              placeholderTextColor={placeholder}
              value={companyDeveloper}
              onChangeText={setCompanyDeveloper}
              style={[inputStyle]}
            />
          </View>

          <View>
            <Text style={[label, { marginBottom: 12, marginTop: 10 }]}>시공사</Text>
            <TextInput
              placeholder="예시)롯데건설"
              placeholderTextColor={placeholder}
              value={companyConstructor}
              onChangeText={setCompanyConstructor}
              style={inputStyle}
            />
          </View>

          <View>
            <Text style={[label, { marginBottom: 12, marginTop: 10 }]}>신탁사</Text>
            <TextInput
              placeholder="예시)한국토지신탁"
              placeholderTextColor={placeholder}
              value={companyTrustee}
              onChangeText={setCompanyTrustee}
              style={inputStyle}
            />
          </View>

          <View>
            <Text style={[label, { marginBottom: 12, marginTop: 10 }]}>대행사</Text>
            <TextInput
              placeholder="예시)대원파트너스"
              placeholderTextColor={placeholder}
              value={companyAgency}
              onChangeText={setCompanyAgency}
              style={inputStyle}
            />
          </View>

          {/* 후생 */}
          <View>
            <Text style={[label, { marginTop: 15 }]}>근무 후생</Text>
            <View style={{ padding: 8 }}>
              <View style={{ flexDirection: "row", marginBottom: 12, marginTop: 6, alignItems: "center" }}>
                <Text style={{ marginRight: 50, fontSize: 15, color: colors.text }}>일비 지원</Text>
                <RadioButton
                  label="아니오"
                  selected={paySupport === false}
                  onPress={() => setPaySupport(false)}
                  activeColor="#27AE60"
                  inactiveColor="#BDC3C7"
                  // labelColor={colors.text} // <- RadioButton 컴포넌트가 지원한다면 추가
                />
                <RadioButton
                  label="예"
                  selected={paySupport === true}
                  onPress={() => setPaySupport(true)}
                  activeColor="#27AE60"
                  inactiveColor="#BDC3C7"
                  // labelColor={colors.text}
                />
              </View>

              <View style={{ flexDirection: "row", marginBottom: 12, alignItems: "center" }}>
                <Text style={{ marginRight: 50, fontSize: 15, color: colors.text }}>점심 지원</Text>
                <RadioButton label="아니오" selected={mealSupport === false} onPress={() => setMealSupport(false)} activeColor="#27AE60" inactiveColor="#BDC3C7" /* labelColor={colors.text} */ />
                <RadioButton label="예" selected={mealSupport === true} onPress={() => setMealSupport(true)} activeColor="#27AE60" inactiveColor="#BDC3C7" /* labelColor={colors.text} */ />
              </View>

              <View style={{ flexDirection: "row", marginBottom: 12, alignItems: "center" }}>
                <Text style={{ marginRight: 50, fontSize: 15, color: colors.text }}>숙소 지원</Text>
                <RadioButton label="아니오" selected={houseSupport === false} onPress={() => setHouseSupport(false)} activeColor="#27AE60" inactiveColor="#BDC3C7" /* labelColor={colors.text} */ />
                <RadioButton label="예" selected={houseSupport === true} onPress={() => setHouseSupport(true)} activeColor="#27AE60" inactiveColor="#BDC3C7" /* labelColor={colors.text} */ />
              </View>
            </View>
          </View>

          {/* 상세 내용 */}
          <View>
            <Text style={[label, { marginBottom: 12 }]}>상세 내용</Text>
            <TextInput
              placeholder="컨텍스트를 입력하세요"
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
              placeholder="예시)이건호 본부장"
              placeholderTextColor={placeholder}
              value={agencyMan}
              onChangeText={setAgencyMan}
              style={inputStyle}
            />
          </View>

          <View>
            <Text style={[label, { marginBottom: 12, marginTop: 10 }]}>연락처</Text>
            <TextInput
              placeholder="예시)01012345678"
              placeholderTextColor={placeholder}
              value={agencyCall}
              onChangeText={setAgencyCall}
              keyboardType="phone-pad"
              style={[inputStyle, { marginBottom: 12 }]}
            />
          </View>

          {/* 지도 파트 (컴포넌트 내부 스타일은 그대로) */}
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

          {/* 제출 버튼 */}
          <TouchableOpacity
            onPress={submit}
            style={{
              backgroundColor: colors.primary,
              borderRadius: 16,
              paddingVertical: 12,
              paddingHorizontal: 16,
              alignItems: "center",
              justifyContent: "center",
              marginTop: 20,
              marginBottom: 50,
            }}
          >
            <Text style={{ color: "#fff", fontWeight: "bold" }}>게시</Text>
          </TouchableOpacity>
        </ScrollView>

        {/* 장소 선택 모달들 */}
        <WorkPicker
          visible={showWorkModal}
          onClose={() => setShowWorkModal(false)}
          onPick={onPickWork}
          clientId="eifczgze0p"
          initial={{
            address: workplaceAddress || "",
            lat: work_lat,
            lng: work_lng,
          }}
        />

        <BusinessPicker
          visible={showBizModal}
          onClose={() => setShowBizModal(false)}
          onPick={onPickBiz}
          clientId="eifczgze0p"
          initial={{ address: businessAddress || "" }}
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
export type RadioButtonProps = {
  label: string;
  selected: boolean;
  onPress: () => void;
  activeColor?: string;
  inactiveColor?: string;
  style?: StyleProp<ViewStyle>;
  labelStyle?: StyleProp<TextStyle>;
};
function RadioButton({ label, selected, onPress, activeColor, inactiveColor }: RadioButtonProps) {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={{ flexDirection: "row", alignItems: "center", marginRight: 16 }}
    >
      <View
        style={{
          width: 20,
          height: 20,
          borderRadius: 10,
          borderWidth: 2,
          borderColor: selected ? activeColor : inactiveColor,
          alignItems: "center",
          justifyContent: "center",
          marginRight: 6,
        }}
      >
        {selected && (
          <View
            style={{
              width: 10,
              height: 10,
              borderRadius: 5,
              backgroundColor: activeColor,
            }}
          />
        )}
      </View>
      <Text style={{ color: selected ? activeColor : "#333" }}>{label}</Text>
    </TouchableOpacity>
  );
}
