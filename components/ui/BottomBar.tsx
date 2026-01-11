import type { RootState } from "@/store";
import { Province, setCity, setProvince } from "@/store/regionSlice";
import { Ionicons } from '@expo/vector-icons';
import { router } from "expo-router";

import React, { useEffect, useMemo, useState } from "react";
import { Alert, Pressable, Text, View, useColorScheme } from "react-native";
import { Appbar } from "react-native-paper";
import { SafeAreaView } from 'react-native-safe-area-context';
import { useDispatch, useSelector } from "react-redux";
import { Posts, type Post } from "../../lib/api";
import MapMaker from "../MapMaker";
import RegionSelectModal from "../RegionSelectModal";
import { KAKAO_MAP_JS_KEY } from "@/constants/keys";

// RegionSelectModal의 축약형을 Redux의 전체명으로 변환
const convertShortToFullProvince = (short: string): Province => {
  const map: Record<string, Province> = {
    "전체": "전체",
    "서울": "서울특별시",
    "경기": "경기도",
    "인천": "인천광역시",
    "강원": "강원특별자치도",
    "충북": "충청북도",
    "충남": "충청남도",
    "대전": "대전광역시",
    "세종": "세종특별자치시",
    "경북": "경상북도",
    "경남": "경상남도",
    "부산": "부산광역시",
    "대구": "대구광역시",
    "전북": "전북특별자치도",
    "전남": "전라남도",
    "광주": "광주광역시",
    "울산": "울산광역시",
    "제주": "제주특별자치도",
  };
  return map[short] || "전체";
};


export default function BottomBar() {
  const username = useSelector((s: RootState) => (s as RootState).auth.username)
  const dispatch = useDispatch();
  const [posts, setPosts] = useState<Post[]>([]);
  const [visible, setVisible] = useState(false);
  const [open, setOpen] = useState(false);
  const scheme = useColorScheme();
  const isDark = scheme === "dark";
  const TAB_ICON_SIZE = 24;
  const TAB_ICON_BOX_HEIGHT = 26;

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
  const onClose = () => {
    setVisible(false);
  };

  const handleRegionSelect = (province: string, city: string) => {
    const fullProvince = convertShortToFullProvince(province);
    dispatch(setProvince(fullProvince));
    if (city) {
      dispatch(setCity(city));
    } else {
      dispatch(setCity("전체"));
    }
  };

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
          <View style={{ height: TAB_ICON_BOX_HEIGHT, justifyContent: "center" }}>
            <Ionicons
              name="search"
              size={TAB_ICON_SIZE}
              color="white"
              style={{ height: TAB_ICON_SIZE, lineHeight: TAB_ICON_SIZE }}
            />
          </View>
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
            marginTop: selectedProvince === "전체" ? -16 : -20,
          }}
        >
          {selectedProvince === "전체" && (
            <View style={{ height: TAB_ICON_BOX_HEIGHT, justifyContent: "center" }}>
              <Ionicons
                name="location"
                size={TAB_ICON_SIZE}
                color="white"
                style={{ height: TAB_ICON_SIZE, lineHeight: TAB_ICON_SIZE }}
              />
            </View>
          )}
          <Text style={{ 
            fontSize: 13, 
            fontWeight: "bold", 
            color: "white",
            marginTop: selectedProvince === "전체" ? 0 : -8,
          }}>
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
          <View style={{ height: TAB_ICON_BOX_HEIGHT, justifyContent: "center" }}>
            <Ionicons
              name="map"
              size={TAB_ICON_SIZE}
              color="white"
              style={{ height: TAB_ICON_SIZE, lineHeight: TAB_ICON_SIZE }}
            />
          </View>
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
          <View style={{ height: TAB_ICON_BOX_HEIGHT, justifyContent: "center" }}>
            <Ionicons
              name="heart"
              size={TAB_ICON_SIZE}
              color="white"
              style={{ height: TAB_ICON_SIZE, lineHeight: TAB_ICON_SIZE }}
            />
          </View>
          <Text style={{ fontSize: 13, fontWeight: "bold", color: "white" }}>
            관심현장
          </Text>
        </Pressable>

        <Pressable
          onPress={() => {
            if (!username) {
              Alert.alert("알림", "로그인이 필요합니다.");
              return;
            }
            router.push("/customlike");
          }}
          style={{
            flex: 1,
            alignItems: "center",
            justifyContent: "center",
            paddingVertical: 10,
            marginTop: -16,
          }}
        >
          <View
            style={{
              height: TAB_ICON_BOX_HEIGHT,
              justifyContent: "center",
            }}
          >
            <Ionicons
              name="star"
              size={TAB_ICON_SIZE}
              color="white"
              style={{ height: TAB_ICON_SIZE, lineHeight: TAB_ICON_SIZE,marginTop: 0 }}
            />
          </View>
          <Text style={{ fontSize: 13, fontWeight: "bold", color: "white" }}>
            맞춤현장
          </Text>
        </Pressable>
      </Appbar.Header>

      {/* 모달류는 Header children에서 분리해서 수평 간격(space-around) 계산을 방해하지 않게 처리 */}
      <RegionSelectModal
        visible={visible}
        onClose={onClose}
        onSelect={handleRegionSelect}
      />

      <MapMaker
        visible={open}
        onClose={() => setOpen(false)}
        clientId={KAKAO_MAP_JS_KEY}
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

