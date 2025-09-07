import * as FileSystem from "expo-file-system";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import React, { useState } from "react";
import { Alert, Image, KeyboardAvoidingView, Platform, Pressable, SafeAreaView, ScrollView, StyleProp, Text, TextInput, TextStyle, TouchableOpacity, View, ViewStyle } from "react-native";
import { WebView } from "react-native-webview";
import { useSelector } from "react-redux";
import BusinessPicker from "../components/BusinessMapPicker";
import WorkPicker from "../components/WorkMapPicker";
import { Posts } from "../lib/api";
import { RootState } from "../store";
import { buildNaverMapUrl } from "../utils/map";
const NAVER_CLIENT_ID = "eifczgze0p"

type LocationSel = {
  lat: number;
  lng: number;
  address?: string;
};

export default function PostWrite() {
  const token = useSelector((state: RootState) => state.auth.token);
  const { work_lat, work_lng, work_address, work_zoom, business_address, business_lat, business_lng, business_zoom } = useSelector((state: RootState) => state.location);

  const [content, setContent] = useState("");
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [title, setTitle] = useState("");

  const [contractFee, setContractFee] = useState<string | undefined>(undefined);

  const [showWorkModal, setShowWorkModal] = useState(false);
  const [showBizModal, setShowBizModal] = useState(false);
  const [workLatLng, setWorkLatLng] = useState<{ lat: number; lng: number }>();
  const [bizLatLng, setBizLatLng] = useState<{ lat: number; lng: number }>();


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

  const [agencyCall, setAgencyCall] = useState<string | undefined>(undefined);

  const [paySupport, setPaySupport] = useState(false);
  const [mealSupport, setMealSupport] = useState(false);
  const [houseSupport, setHouseSupport] = useState(false);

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

      if (imageUri) {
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
      await Posts.create({
        title, content,
        image_url: imageUrl,
        contract_fee: contractFee,
        workplace_address: workplaceAddress || undefined,
        workplace_map_url: workplaceMapUrl || undefined,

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

      }, token);
      router.back();
    } catch (e: any) {
      Alert.alert("업로드 실패", e?.message ?? "잠시 후 다시 시도해주세요");
    }
  };

  const onPickWork = ({ address, lat, lng }: LocationSel) => {
    setWorkplaceAddress(address);
    setWorkplaceMapUrl(buildNaverMapUrl(lat, lng));
    setWorkLatLng({ lat, lng });
    setShowWorkModal(false);
  };

  const onPickBiz = ({ address, lat, lng }: LocationSel) => {
    setBusinessAddress(address);
    setBusinessMapUrl(buildNaverMapUrl(lat, lng));
    setBizLatLng({ lat, lng });
    setShowBizModal(false);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#fff" }}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.select({ ios: "padding", android: "height" }) as any}
        keyboardVerticalOffset={100}
      >
        <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>

          <View><Text style={{ fontSize: 14, fontWeight: "bold", marginBottom: 15 }}>제목을 입력해주세요</Text>
            <TextInput
              placeholder="예시)평택신영지웰분양"
              value={title}
              onChangeText={setTitle}
              style={{ borderWidth: 1, borderColor: "#ddd", borderRadius: 12, padding: 12, backgroundColor: "#fff" }}
            /></View>

          <View><Text style={{ fontSize: 14, fontWeight: "bold", marginBottom: 12, marginTop: 15 }}>소개 이미지를 선택해주세요</Text>
            {imageUri && <Image source={{ uri: imageUri }} style={{ width: 100, height: 100, borderRadius: 10, marginBottom: 12 }} />}
            <TouchableOpacity
              onPress={pickImage}
              style={{
                backgroundColor: "#4A6CF7",
                borderRadius: 16,
                paddingVertical: 12,
                paddingHorizontal: 16,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Text style={{ color: "#fff", fontWeight: "bold" }}>이미지 선택</Text>
            </TouchableOpacity></View>


          <View>
            <Text style={{ fontSize: 14, fontWeight: "bold", marginBottom: 8, marginTop: 20 }}>계약 수수료를 입력해주세요</Text>
            <TextInput
              placeholder="5,000,000/1건"
              value={contractFee}
              onChangeText={setContractFee}
              keyboardType="default"
              style={{ borderWidth: 1, borderColor: "#ddd", borderRadius: 12, padding: 12, backgroundColor: "#fff" }}
            /></View>

          <View>
            <View style={{ gap: 8, marginTop: 20, marginBottom: 12 }}>
              <Text style={{ fontSize: 14, fontWeight: "bold", marginBottom: 2 }}>근무지 주소를 선택하세요</Text>
              <TouchableOpacity onPress={() => setShowWorkModal(true)}>
                <TextInput
                  placeholder="근무지 주소"
                  value={work_address ?? ""}
                  editable={false}
                  pointerEvents="none"
                  style={{
                    borderWidth: 1,
                    borderColor: "#ddd",
                    borderRadius: 12,
                    padding: 12,
                    backgroundColor: "#fff",
                  }}
                />
              </TouchableOpacity>
              {work_lat && work_lng && (
                <Pressable onPress={() => setShowWorkModal(true)} style={{ borderRadius: 12, overflow: "hidden" }}>
                  <View style={{ height: 200, borderRadius: 12, overflow: "hidden" }}>
                    <WebView
                      originWhitelist={["*"]}
                      source={{
                        html: `
          <!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"/>
          <style>html,body,#map{margin:0;height:100%}</style>
          <script src="https://oapi.map.naver.com/openapi/v3/maps.js?ncpKeyId=eifczgze0p&submodules=geocoder"></script>
          </head><body><div id="map"></div>
          <script>
            (function(){
              var center = new naver.maps.LatLng(${work_lat}, ${work_lng});
              var map = new naver.maps.Map('map', { 
              center:center, 
              zoom:16,
              draggable: false,        
              pinchZoom: false,         
              scrollWheel: false,       
              keyboardShortcuts: false,  
              disableKineticPan: true,   
               });
              new naver.maps.Marker({ position:center, map:map, clickable: false  });
            })();
          </script></body></html>
          `,
                        baseUrl: "http://localhost:8081",
                      }}
                    />
                  </View>
                </Pressable>)}
            </View>
          </View>


          <View>
            <View style={{ gap: 8, marginTop: 12, marginBottom: 12 }}>
              <Text style={{ fontSize: 14, fontWeight: "bold", marginBottom: 2 }}>사업지 주소를 선택하세요</Text>
              <TouchableOpacity onPress={() => setShowBizModal(true)}>
                <TextInput
                  placeholder="사업지 주소"
                  value={business_address ?? ""}
                  editable={false}
                  pointerEvents="none"
                  style={{
                    borderWidth: 1,
                    borderColor: "#ddd",
                    borderRadius: 12,
                    padding: 12,
                    backgroundColor: "#fff",
                  }}
                />
              </TouchableOpacity>
              {business_lat && business_lng && (
                <Pressable onPress={() => setShowBizModal(true)} style={{ borderRadius: 12, overflow: "hidden" }}>
                  <View style={{ height: 200, borderRadius: 12, overflow: "hidden" }}>
                    <WebView
                      originWhitelist={["*"]}
                      source={{
                        html: `
          <!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"/>
          <style>html,body,#map{margin:0;height:100%}</style>
          <script src="https://oapi.map.naver.com/openapi/v3/maps.js?ncpKeyId=eifczgze0p&submodules=geocoder"></script>
          </head><body><div id="map"></div>
          <script>
            (function(){
              var center = new naver.maps.LatLng(${business_lat}, ${business_lng});
              var map = new naver.maps.Map('map', { 
              center:center, 
              zoom:16,
              draggable: false,        
              pinchZoom: false,         
              scrollWheel: false,       
              keyboardShortcuts: false,  
              disableKineticPan: true,   
               });
              new naver.maps.Marker({ position:center, map:map, clickable: false  });
            })();
          </script></body></html>
          `,
                        baseUrl: "http://localhost:8081",
                      }}
                    />
                  </View>
                </Pressable>)}
            </View>
          </View>

          <View><Text style={{ fontSize: 14, fontWeight: "bold", marginBottom: 4, marginTop: 10 }}>업종을 입력하세요</Text>
            <TextInput
              placeholder="예시)아파트"
              value={jobIndustry}
              onChangeText={setJobIndustry}
              style={{ borderWidth: 1, borderColor: "#ddd", borderRadius: 12, padding: 12, backgroundColor: "#fff", marginTop: 10, marginBottom: 10 }}
            /></View>

          <View><Text style={{ fontSize: 14, fontWeight: "bold", marginBottom: 2 }}>직종을 입력하세요</Text>
            <TextInput
              placeholder="예시)팀장/팀원"
              value={jobCategory}
              onChangeText={setJobCategory}
              style={{ borderWidth: 1, borderColor: "#ddd", borderRadius: 12, padding: 12, backgroundColor: "#fff", marginTop: 8 }}
            /></View>

          <View>
            <Text style={{ fontSize: 14, fontWeight: "bold", marginTop: 15 }}>
              근무후생(일비/식비/숙소)을 선택하세요
            </Text>

            <View style={{ padding: 8 }}>

              <View style={{ flexDirection: "row", marginBottom: 12, marginTop: 6 }}>
                <Text style={{ marginRight: 50 }}>일비 지원</Text>
                <RadioButton
                  label="아니오"
                  selected={paySupport === false}
                  onPress={() => setPaySupport(false)}
                  activeColor="#27AE60"
                  inactiveColor="#BDC3C7"
                />
                <RadioButton
                  label="예"
                  selected={paySupport === true}
                  onPress={() => setPaySupport(true)}
                  activeColor="#27AE60"
                  inactiveColor="#BDC3C7"
                />
              </View>

              <View style={{ flexDirection: "row", marginBottom: 12 }}>
                <Text style={{ marginRight: 50 }}>식비 지원</Text>
                <RadioButton
                  label="아니오"
                  selected={mealSupport === false}
                  onPress={() => setMealSupport(false)}
                  activeColor="#27AE60"
                  inactiveColor="#BDC3C7"
                />
                <RadioButton
                  label="예"
                  selected={mealSupport === true}
                  onPress={() => setMealSupport(true)}
                  activeColor="#27AE60"
                  inactiveColor="#BDC3C7"
                />
              </View>

              <View style={{ flexDirection: "row", marginBottom: 12 }}>
                <Text style={{ marginRight: 50 }}>숙소 지원</Text>
                <RadioButton
                  label="아니오"
                  selected={houseSupport === false}
                  onPress={() => setHouseSupport(false)}
                  activeColor="#27AE60"
                  inactiveColor="#BDC3C7"
                />
                <RadioButton
                  label="예"
                  selected={houseSupport === true}
                  onPress={() => setHouseSupport(true)}
                  activeColor="#27AE60"
                  inactiveColor="#BDC3C7"
                />
              </View>

            </View>
          </View>



          <View>
            <Text style={{ fontSize: 14, fontWeight: "bold", marginTop: 15, marginBottom: 12 }}>
              시행사를 입력해주세요
            </Text>
            <TextInput
              placeholder="예시)해조건설"
              value={companyDeveloper}
              onChangeText={setCompanyDeveloper}
              style={{ borderWidth: 1, borderColor: "#ddd", borderRadius: 12, backgroundColor: "#fff", padding: 12 }}
            /></View>


          <View>
            <Text style={{ fontSize: 14, fontWeight: "bold", marginBottom: 12, marginTop: 10 }}>
              시공사를 입력해주세요
            </Text>
            <TextInput
              placeholder="예시)롯데건설"
              value={companyConstructor}
              onChangeText={setCompanyConstructor}
              style={{ borderWidth: 1, borderColor: "#ddd", borderRadius: 12, padding: 12, backgroundColor: "#fff" }}
            /></View>


          <View>
            <Text style={{ fontSize: 14, fontWeight: "bold", marginBottom: 12, marginTop: 10 }}>
              신탁사를 입력해주세요
            </Text>
            <TextInput
              placeholder="예시)한국토지신탁"
              value={companyTrustee}
              onChangeText={setCompanyTrustee}
              style={{ borderWidth: 1, borderColor: "#ddd", borderRadius: 12, padding: 12, backgroundColor: "#fff" }}
            /></View>

          <View>
            <Text style={{ fontSize: 14, fontWeight: "bold", marginBottom: 12, marginTop: 10 }}>
              대행사를 입력해주세요
            </Text>
            <TextInput
              placeholder="예시)대원파트너스"
              value={companyAgency}
              onChangeText={setCompanyAgency}
              style={{ borderWidth: 1, borderColor: "#ddd", borderRadius: 12, padding: 12, backgroundColor: "#fff" }}
            /></View>

          <View>
            <Text style={{ fontSize: 14, fontWeight: "bold", marginBottom: 12, marginTop: 10 }}>
              연락처를 입력해주세요
            </Text>
            <TextInput
              placeholder="연락처 (예: 010-1234-5678)"
              value={agencyCall}
              onChangeText={setAgencyCall}
              keyboardType="phone-pad"
              style={{ borderWidth: 1, borderColor: "#ddd", borderRadius: 12, padding: 12, backgroundColor: "#fff", marginBottom: 12 }}
            /></View>

          <View>
            <Text style={{ fontSize: 14, fontWeight: "bold", marginBottom: 12}}>
              상세내용을 입력해주세요</Text>
            <TextInput
              placeholder="컨텍스트를 입력하세요"
              value={content}
              onChangeText={setContent}
              multiline
              style={{ minHeight: 200, borderWidth: 1, borderColor: "#ddd", borderRadius: 12, padding: 12, backgroundColor: "#fff", textAlignVertical: "top" }
              }
            /></View>

          <TouchableOpacity
            onPress={submit}
            style={{
              backgroundColor: "#4A6CF7",
              borderRadius: 16,
              paddingVertical: 12,
              paddingHorizontal: 16,
              alignItems: "center",
              justifyContent: "center",
              marginTop:20,
              marginBottom: 50
            }}
          >
            <Text style={{ color: "#fff", fontWeight: "bold" }}>게시</Text>
          </TouchableOpacity>

        </ScrollView>


        <WorkPicker
          visible={showWorkModal}
          onClose={() => setShowWorkModal(false)}
          onPick={onPickWork}
          clientId="eifczgze0p"
          initial={{ address: workplaceAddress || "" }}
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
