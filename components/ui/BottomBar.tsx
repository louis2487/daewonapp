import type { RootState } from "@/store";
import { Province, setCity, setProvince } from "@/store/regionSlice";
import { Ionicons } from '@expo/vector-icons';
import { router } from "expo-router";

import React, { useEffect, useMemo, useState } from "react";
import { Alert, BackHandler, Modal, Pressable, Text, useColorScheme, View } from "react-native";
import { Appbar } from "react-native-paper";
import { SafeAreaView } from 'react-native-safe-area-context';
import { useDispatch, useSelector } from "react-redux";
import { Posts, type Post } from "../../lib/api";
import MapMaker from "../MapMaker";
type Step = "province" | "city";

const PROVINCES: Province[] = [
  "전체",
  "서울특별시",
  "경기도",
  "인천광역시",
  "강원특별자치도",
  "충청북도",
  "충청남도",
  "대전광역시",
  "세종특별자치시",
  "경상북도",
  "경상남도",
  "부산광역시",
  "대구광역시",
  "전북특별자치도",
  "전라남도",
  "광주광역시",
  "울산광역시",
  "제주특별자치도",
];

const REGION_MAP: Record<string, string[]> = {
  전체: ["전체"],

  /* ===================== 서울 ===================== */
  서울특별시: [
    "전체",
    "강남구",
    "강동구",
    "강북구",
    "강서구",
    "관악구",
    "광진구",
    "구로구",
    "금천구",
    "노원구",
    "도봉구",
    "동대문구",
    "동작구",
    "마포구",
    "서대문구",
    "서초구",
    "성동구",
    "성북구",
    "송파구",
    "양천구",
    "영등포구",
    "용산구",
    "은평구",
    "종로구",
    "중구",
    "중랑구",
  ],

  /* ===================== 경기 ===================== */
  경기도: [
    "전체",
    "가평군",
    "고양시",
    "과천시",
    "광명시",
    "구리시",
    "군포시",
    "김포시",
    "남양주시",
    "동두천시",
    "부천시",
    "성남시",
    "수원시",
    "시흥시",
    "안산시",
    "안성시",
    "안양시",
    "양주시",
    "양평군",
    "여주시",
    "연천군",
    "오산시",
    "용인시",
    "의왕시",
    "의정부시",
    "이천시",
    "파주시",
    "평택시",
    "포천시",
    "하남시",
    "화성시",
  ],

  /* ===================== 인천 ===================== */
  인천광역시: [
    "전체",
    "강화군",
    "계양구",
    "남동구",
    "동구",
    "미추홀구",
    "부평구",
    "서구",
    "연수구",
    "중구",
    "옹진군",
  ],

  /* ===================== 부산 ===================== */
  부산광역시: [
    "전체",
    "강서구",
    "금정구",
    "기장군",
    "남구",
    "동구",
    "동래구",
    "부산진구",
    "북구",
    "사상구",
    "사하구",
    "서구",
    "수영구",
    "연제구",
    "영도구",
    "중구",
    "해운대구",
  ],

  /* ===================== 대구 ===================== */
  대구광역시: [
    "전체",
    "남구",
    "달서구",
    "달성군",
    "동구",
    "북구",
    "서구",
    "수성구",
    "중구",
  ],

  /* ===================== 광주 ===================== */
  광주광역시: [
    "전체",
    "광산구",
    "남구",
    "동구",
    "북구",
    "서구",
  ],

  /* ===================== 대전 ===================== */
  대전광역시: [
    "전체",
    "대덕구",
    "동구",
    "서구",
    "유성구",
    "중구",
  ],

  /* ===================== 울산 ===================== */
  울산광역시: [
    "전체",
    "남구",
    "동구",
    "북구",
    "울주군",
    "중구",
  ],

  /* ===================== 세종 ===================== */
  세종특별자치시: [
    "전체",
  ],

  /* ===================== 강원 ===================== */
  강원특별자치도: [
    "전체",
    "강릉시",
    "고성군",
    "동해시",
    "삼척시",
    "속초시",
    "양구군",
    "양양군",
    "영월군",
    "원주시",
    "인제군",
    "정선군",
    "철원군",
    "춘천시",
    "태백시",
    "평창군",
    "홍천군",
    "화천군",
    "횡성군",
  ],

  /* ===================== 충북 ===================== */
  충청북도: [
    "전체",
    "괴산군",
    "단양군",
    "보은군",
    "영동군",
    "옥천군",
    "음성군",
    "제천시",
    "증평군",
    "진천군",
    "청주시",
    "충주시",
  ],

  /* ===================== 충남 ===================== */
  충청남도: [
    "전체",
    "계룡시",
    "공주시",
    "금산군",
    "논산시",
    "당진시",
    "보령시",
    "부여군",
    "서산시",
    "서천군",
    "아산시",
    "예산군",
    "천안시",
    "청양군",
    "태안군",
    "홍성군",
  ],

  /* ===================== 전북 ===================== */
  전북특별자치도: [
    "전체",
    "고창군",
    "군산시",
    "김제시",
    "남원시",
    "무주군",
    "부안군",
    "순창군",
    "완주군",
    "익산시",
    "임실군",
    "장수군",
    "전주시",
    "정읍시",
    "진안군",
  ],

  /* ===================== 전남 ===================== */
  전라남도: [
    "전체",
    "강진군",
    "고흥군",
    "곡성군",
    "광양시",
    "구례군",
    "나주시",
    "담양군",
    "목포시",
    "무안군",
    "보성군",
    "순천시",
    "신안군",
    "여수시",
    "영광군",
    "영암군",
    "완도군",
    "장성군",
    "장흥군",
    "진도군",
    "함평군",
    "해남군",
    "화순군",
  ],

  /* ===================== 경북 ===================== */
  경상북도: [
    "전체",
    "경산시",
    "경주시",
    "고령군",
    "구미시",
    "군위군",
    "김천시",
    "문경시",
    "봉화군",
    "상주시",
    "성주군",
    "안동시",
    "영덕군",
    "영양군",
    "영주시",
    "영천시",
    "예천군",
    "울릉군",
    "울진군",
    "의성군",
    "청도군",
    "청송군",
    "칠곡군",
    "포항시",
  ],

  /* ===================== 경남 ===================== */
  경상남도: [
    "전체",
    "거제시",
    "거창군",
    "고성군",
    "김해시",
    "남해군",
    "밀양시",
    "사천시",
    "산청군",
    "양산시",
    "의령군",
    "진주시",
    "창녕군",
    "창원시",
    "통영시",
    "하동군",
    "함안군",
    "함양군",
    "합천군",
  ],

  /* ===================== 제주 ===================== */
  제주특별자치도: [
    "전체",
    "서귀포시",
    "제주시",
  ],
};



export default function BottomBar() {
  const username = useSelector((s: RootState) => (s as RootState).auth.username)
  const dispatch = useDispatch();
  const [posts, setPosts] = useState<Post[]>([]);
  const [visible, setVisible] = useState(false);
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<"province" | "city">("province");
  const scheme = useColorScheme();
  const isDark = scheme === "dark";

  useEffect(() => {
    const load = async () => {
      const { items } = await Posts.listByType(1, {
        status: "published",
        limit: 100,
      });
      setPosts(items);
    };
    load();
  }, []);


  const markers = useMemo(() => {
    return posts
      .filter(p => p.business_lat && p.business_lng)
      .map(p => ({
        id: p.id.toString(),
        lat: p.business_lat!,
        lng: p.business_lng!,
        title: p.title,
        desc: p.business_address ?? "",
      }));
  }, [posts]);


  const colors = {
    background: isDark ? "#000" : "#fff",
    card: isDark ? "#1c1c1e" : "#f9f9f9",
    text: isDark ? "#fff" : "#000",
    border: isDark ? "#333" : "#ddd",
    primary: "#4A6CF7",
    link: isDark ? "#90caf9" : "blue",
  };
  useEffect(() => {
    if (!visible) return;

    const onBackPress = () => {
      // 🔥 시 단계면 → 도 단계로
      if (step === "city") {
        setStep("province");
        return true; // 이벤트 소비 (모달 안 닫힘)
      }

      // 🔥 도 단계면 → 모달 닫기
      if (step === "province") {
        onClose(); // setVisible(false) + step 초기화
        return true;
      }

      return false;
    };

    const sub = BackHandler.addEventListener(
      "hardwareBackPress",
      onBackPress
    );

    return () => sub.remove();
  }, [visible, step]);
  const onClose = () => {
    setVisible(false);
    setStep("province");
  };

  const handleSelectProvince = (value: Province | "전체") => {
    dispatch(setProvince(value as Province));

    if (value !== selectedProvince) {
      dispatch(setCity("전체"));
    }

    if (value === "전체") {
      setVisible(false);
      setStep("province");
      return;
    }

    if (REGION_MAP[value]?.length > 1) {
      setStep("city");
    } else {
      setVisible(false);
      setStep("province");
    }
  };
  const handleSelectCity = (city: string) => {
    dispatch(setCity(city));
    setVisible(false);
    setStep("province");
  };

  useEffect(() => {
    if (visible && selectedCity !== "전체") {
      setStep("city");
    }
  }, [visible]);

  const { selectedProvince, selectedCity } = useSelector(
    (s: RootState) => s.region
  );

  return (
    <SafeAreaView style={{ paddingBottom: 0 }} edges={['bottom']}>
      <Appbar.Header mode="center-aligned" style={{
        height: 35,
        backgroundColor: "#4B5A2A",
        justifyContent: "space-around",
      }}>
        <Pressable
          onPress={() => {
            if (!username) {
              Alert.alert("알림", "로그인이 필요합니다.");
              return;
            }
            router.push("/textsearch")
          }}
          style={{
            flex: 1,
            alignItems: "center",
            justifyContent: "center",
            paddingVertical: 10,
            marginTop: -16,
          }}
        >
          <Ionicons name="search" size={24} color="white" />
          <Text style={{ fontSize: 13, fontWeight: "bold", color: "white" }}>
            제목검색
          </Text>
        </Pressable>

        <Pressable
          onPress={() => {
            if (!username) {
              Alert.alert("알림", "로그인이 필요합니다.");
              return;
            }
            setVisible(true)
          }}

          style={{
            flex: 1,
            alignItems: "center",
            justifyContent: "center",
            paddingVertical: 10,
            marginTop: -16,
          }}
        >
          <Ionicons name="location" size={24} color="white" />
          <Text style={{ fontSize: 13, fontWeight: "bold", color: "white" }}>
            {selectedProvince === "전체"
              ? "지역검색"
              : selectedCity === "전체"
                ? convertRegionName(selectedProvince)
                : `${convertRegionName(selectedProvince)} ${selectedCity}`}
          </Text>
        </Pressable>


        <Pressable
          onPress={() => {
            if (!username) {
              Alert.alert("알림", "로그인이 필요합니다.");
              return;
            }
            setOpen(true);
          }}
          style={{
            flex: 1,
            alignItems: "center",
            justifyContent: "center",
            paddingVertical: 10,
            marginTop: -16,
          }}
        >
          <Ionicons name="map" size={24} color="white" />
          <Text style={{ fontSize: 13, fontWeight: "bold", color: "white" }}>
            지도검색
          </Text>
        </Pressable>

        <Pressable
          onPress={() => { router.push("/like") }}
          style={{
            flex: 1,
            alignItems: "center",
            justifyContent: "center",
            paddingVertical: 10,
            marginTop: -16,
          }}
        >
          <Ionicons name="heart" size={24} color="white" />
          <Text style={{ fontSize: 13, fontWeight: "bold", color: "white" }}>
            관심현장
          </Text>
        </Pressable>

        <Modal
          visible={visible}
          transparent
          animationType="slide"
          onRequestClose={onClose}
        >
          {/* 배경 */}
          <Pressable
            style={{
              flex: 1,
              justifyContent: "center",
              backgroundColor: "rgba(0,0,0,0.4)",
            }}
            onPress={onClose}
          >
            {/* 카드 */}
            <Pressable
              onPress={(e) => e.stopPropagation()}
              style={{
                margin: 20,
                backgroundColor: colors.card,
                borderRadius: 12,
                padding: 16,
                width: "80%",
                alignSelf: "center",
              }}
            >
              {/* 헤더 */}
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  marginBottom: 8,
                }}
              >
                {step === "city" && (
                  <Pressable
                    onPress={() => setStep("province")}
                    style={{ marginRight: 8 }}
                  >
                    <Text style={{ fontSize: 18, color: colors.text }}>←</Text>
                  </Pressable>
                )}

                <Text
                  style={{
                    fontSize: 16,
                    fontWeight: "600",
                    color: colors.text,
                  }}
                >
                  {step === "province" ? "지역 선택" : "시·군·구 선택"}
                </Text>
              </View>

              {/* 1️⃣ 도 / 광역시 */}
              {step === "province" && (
                <>
                  <Text
                    style={{
                      fontSize: 12,
                      color: colors.text,
                      marginBottom: 10,
                    }}
                  >
                    전체 선택 시 전국 검색이 적용됩니다.
                  </Text>

                  <View
                    style={{
                      flexDirection: "row",
                      flexWrap: "wrap",
                      justifyContent: "space-between",
                    }}
                  >
                    {PROVINCES.map((item) => (
                      <Pressable
                        key={item}
                        onPress={() => handleSelectProvince(item as any)}
                        style={{
                          width: "30%",
                          paddingVertical: 10,
                          marginBottom: 8,
                          borderRadius: 8,
                          borderWidth: 1,
                          borderColor: "#ccc",
                          alignItems: "center",
                          backgroundColor:
                            selectedProvince === item ? "#4B5A2A" : colors.card,
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 13,
                            color:
                              selectedProvince === item ? "white" : colors.text,
                          }}
                        >
                          {item === "전체" ? "전체" : convertRegionName(item)}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </>
              )}

              {/* 2️⃣ 시 · 구 */}
              {step === "city" && (
                <View
                  style={{
                    flexDirection: "row",
                    flexWrap: "wrap",
                    justifyContent: "space-between",
                  }}
                >
                  {REGION_MAP[selectedProvince].map((city) => (
                    <Pressable
                      key={city}
                      onPress={() => handleSelectCity(city)}
                      style={{
                        width: "30%",
                        paddingVertical: 10,
                        marginBottom: 8,
                        borderRadius: 8,
                        borderWidth: 1,
                        borderColor: "#ccc",
                        alignItems: "center",
                        backgroundColor:
                          selectedCity === city ? "#4B5A2A" : colors.card,
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 13,
                          color:
                            selectedCity === city ? "white" : colors.text,
                        }}
                      >
                        {city}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              )}
            </Pressable>
          </Pressable>
        </Modal>

        <MapMaker
          visible={open}
          onClose={() => setOpen(false)}
          clientId={"eifczgze0p"}
          markers={markers}
          onSelectMarker={(id) => {
            posts.find((p) => p.id.toString() === id);
            router.push({
              pathname: "/[id]",
              params: { id: id },
            });
            setOpen(false);
          }}
        />

        <Pressable
          onPress={() => { router.push("/list4") }}
          style={{
            flex: 1,
            alignItems: "center",
            justifyContent: "center",
            paddingVertical: 10,
            marginTop: -16,
          }}
        >
          <Ionicons name="megaphone" size={24} color="white" />
          <Text style={{ fontSize: 13, fontWeight: "bold", color: "white" }}>
            광고업체
          </Text>
        </Pressable>
      </Appbar.Header>
    </SafeAreaView>


  );
}

const convertRegionName = (name: string) => {
  let short = name.replace(/특별시|광역시|특별자치시|특별자치도|도/g, "");
  short = short
    .replace(/^충청/, "충")
    .replace(/^경상/, "경")
    .replace(/^전라/, "전");

  return short;
};

