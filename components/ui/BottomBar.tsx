import { Auth } from "@/lib/api";
import type { RootState } from "@/store";
import { Province, setRegions } from "@/store/regionSlice";
import { getSession } from "@/utils/session";
import { Ionicons } from '@expo/vector-icons';
import { router } from "expo-router";
import * as SecureStore from "expo-secure-store";

import React, { useMemo, useState } from "react";
import { Alert, Pressable, Text, View } from "react-native";
import { Appbar } from "react-native-paper";
import { SafeAreaView } from 'react-native-safe-area-context';
import { useDispatch, useSelector } from "react-redux";
import CustomRegionMultiSelectModal, { type RegionObj } from "../CustomRegionMultiSelectModal";

type Props = {
  onToggleMapSearch: () => void;
  mapSearchOpen?: boolean;
  onPressRegionSearch?: () => void;
  openRegionOnMount?: boolean;
};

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


export default function BottomBar({ onToggleMapSearch, onPressRegionSearch, openRegionOnMount }: Props) {
  const dispatch = useDispatch();
  const [visible, setVisible] = useState(false);
  const didAutoOpenRegionRef = React.useRef(false);
  const [isLogin, setIsLogin] = useState(false);
  const [storedUsername, setStoredUsername] = useState<string | null>(null);
  // 하단바 탭(아이콘/라벨) 크기 통일: 기존(24/13)에서 -1
  const TAB_ICON_SIZE = 23;
  const TAB_ICON_BOX_HEIGHT = 26;
  const TAB_LABEL_FONT_SIZE = 12;

  // 로그인 판정은 SecureStore의 isLogin("true")만 사용 (토큰/Redux 기반 판정 X)
  React.useEffect(() => {
    (async () => {
      try {
        const [isLoginStr, u] = await Promise.all([
          SecureStore.getItemAsync("isLogin"),
          SecureStore.getItemAsync("username"),
        ]);
        setIsLogin(isLoginStr === "true");
        setStoredUsername(u ?? null);
      } catch {
        setIsLogin(false);
        setStoredUsername(null);
      }
    })();
  }, []);

  const ensureLoginOrRedirect = React.useCallback(async (): Promise<boolean> => {
    try {
      const isLoginStr = await SecureStore.getItemAsync("isLogin");
      const ok = isLoginStr === "true";
      if (!ok) {
        Alert.alert("알림", "로그인이 필요합니다.");
        router.push("/login");
      }
      return ok;
    } catch {
      Alert.alert("알림", "로그인이 필요합니다.");
      router.push("/login");
      return false;
    }
  }, []);

  const hasCustomSiteConfig = React.useCallback(async (username: string): Promise<boolean> => {
    try {
      const res = await Auth.getUser(username);
      const inds = (res as any)?.user?.custom_industry_codes ?? [];
      const regs = (res as any)?.user?.custom_region_codes ?? [];
      const hasIndustry = Array.isArray(inds) && inds.map((s: any) => String(s ?? "").trim()).filter(Boolean).length > 0;
      const hasRegion = Array.isArray(regs) && regs.map((s: any) => String(s ?? "").trim()).filter(Boolean).length > 0;
      return hasIndustry || hasRegion;
    } catch {
      // 네트워크 등으로 확인 불가하면 "설정 화면"으로 보내 안전하게 처리
      return false;
    }
  }, []);

  const onClose = () => {
    setVisible(false);
  };

  const handleApplyRegions = (regions: RegionObj[]) => {
    const picked = (regions || []).filter(Boolean);
    // 빈 선택/전체 선택은 전국(전체)로 normalize
    if (picked.length === 0) {
      dispatch(setRegions([{ province: "전체", city: "전체" }]));
      return;
    }
    const mapped = picked.map((r) => ({
      province: convertShortToFullProvince(r.province),
      city: (r.city || "전체").trim() || "전체",
    }));
    dispatch(setRegions(mapped));
  };

  const { selectedProvince, selectedCity, selectedRegions } = useSelector(
    (s: RootState) => s.region
  );

  const selectedRegionsForModal = useMemo<RegionObj[]>(() => {
    // store는 정식명(서울특별시 등) → 모달은 축약형(서울 등)
    const list = (selectedRegions && selectedRegions.length > 0)
      ? selectedRegions
      : [{ province: selectedProvince, city: selectedCity }];

    if (list.some((r) => r.province === "전체")) return [{ province: "전체", city: "전체" }];
    return list.map((r) => ({
      province: convertRegionName(r.province),
      city: r.city || "전체",
    }));
  }, [selectedProvince, selectedCity, selectedRegions]);

  const regionButtonLabel = useMemo(() => {
    const list = (selectedRegions && selectedRegions.length > 0)
      ? selectedRegions
      : [{ province: selectedProvince, city: selectedCity }];

    if (list.some((r) => r.province === "전체")) return "지역검색";
    if (list.length > 1) return `지역 ${list.length}개`;

    // 1개 선택일 때만 기존 표기 유지
    if (selectedProvince === "전체") return "지역검색";
    if (selectedCity === "전체") return convertRegionName(selectedProvince);
    return `${convertRegionName(selectedProvince)} ${selectedCity}`;
  }, [selectedProvince, selectedCity, selectedRegions]);

  // 외부 화면에서 /list?openRegion=1 로 들어온 경우 등,
  // "지역검색" 모달을 한 번만 자동으로 띄우기 위한 옵션
  React.useEffect(() => {
    if (!openRegionOnMount) return;
    if (didAutoOpenRegionRef.current) return;
    if (!isLogin) return;
    didAutoOpenRegionRef.current = true;
    setVisible(true);
  }, [openRegionOnMount, isLogin]);

  return (
    <SafeAreaView style={{ paddingBottom: 0 }} edges={['bottom']}>
      <Appbar.Header mode="center-aligned" style={{
        height: 35,
        backgroundColor: "#4B5A2A",
        justifyContent: "space-around",
      }}>
        <Pressable
          onPress={() => {
            if (!isLogin) {
              Alert.alert("알림", "로그인이 필요합니다.");
              return;
            }
            if (onPressRegionSearch) {
              onPressRegionSearch();
              return;
            }
            setVisible(true);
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
            fontSize: TAB_LABEL_FONT_SIZE, 
            fontWeight: "bold", 
            color: "white",
            marginTop: selectedProvince === "전체" ? 0 : -8,
          }}>
            {regionButtonLabel}
          </Text>
        </Pressable>


        <Pressable
          onPress={() => {
            if (!isLogin) {
              Alert.alert("알림", "로그인이 필요합니다.");
              return;
            }
            onToggleMapSearch();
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
          <Text style={{ fontSize: TAB_LABEL_FONT_SIZE, fontWeight: "bold", color: "white" }}>
            지도검색
          </Text>
        </Pressable>

        <Pressable
          onPress={() => {
            if (!isLogin) {
              Alert.alert("알림", "로그인이 필요합니다.");
              return;
            }
            router.push("/textsearch");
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
          <Text style={{ fontSize: TAB_LABEL_FONT_SIZE, fontWeight: "bold", color: "white" }}>
            제목검색
          </Text>
        </Pressable>

        <Pressable
          onPress={() => {
            (async () => {
              const ok = await ensureLoginOrRedirect();
              if (!ok) return;
              const s = await getSession();
              const u = s.username;
              if (!s.isLogin || !u) {
                Alert.alert("알림", "로그인이 필요합니다.");
                router.push("/login");
                return;
              }
              const hasConfig = await hasCustomSiteConfig(u);
              router.push(hasConfig ? "/customlike" : "/customsite");
            })();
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
              name="options-outline"
              size={TAB_ICON_SIZE}
              color="white"
              style={{ height: TAB_ICON_SIZE, lineHeight: TAB_ICON_SIZE, marginTop: 0 }}
            />
          </View>
          <Text style={{ fontSize: TAB_LABEL_FONT_SIZE, fontWeight: "bold", color: "white" }}>
            맞춤현장
          </Text>
        </Pressable>

        <Pressable
          onPress={() => {
            (async () => {
              const ok = await ensureLoginOrRedirect();
              if (!ok) return;
              router.push("/like");
            })();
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
              name="heart"
              size={TAB_ICON_SIZE}
              color="white"
              style={{ height: TAB_ICON_SIZE, lineHeight: TAB_ICON_SIZE }}
            />
          </View>
          <Text style={{ fontSize: TAB_LABEL_FONT_SIZE, fontWeight: "bold", color: "white" }}>
            관심현장
          </Text>
        </Pressable>
      </Appbar.Header>

      {/* 모달류는 Header children에서 분리해서 수평 간격(space-around) 계산을 방해하지 않게 처리 */}
      <CustomRegionMultiSelectModal
        visible={visible}
        onClose={onClose}
        selectedRegions={selectedRegionsForModal}
        onApply={handleApplyRegions}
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

