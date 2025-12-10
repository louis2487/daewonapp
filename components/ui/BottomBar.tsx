import type { RootState } from "@/store";
import { Province, setProvince } from "@/store/regionSlice";
import { Ionicons } from '@expo/vector-icons';
import { router } from "expo-router";

import React, { useEffect, useMemo, useState } from "react";
import { Alert, Modal, Pressable, Text, useColorScheme, View } from "react-native";
import { Appbar } from "react-native-paper";
import { SafeAreaView } from 'react-native-safe-area-context';
import { useDispatch, useSelector } from "react-redux";
import { Posts, type Post } from "../../lib/api";

import MapMaker from "../MapMaker";
export default function BottomBar() {
  const username = useSelector((s: RootState) => (s as RootState).auth.username)
  const dispatch = useDispatch();
  const [posts, setPosts] = useState<Post[]>([]);
  const [visible, setVisible] = useState(false);
  const [open, setOpen] = useState(false);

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

  const onClose = () => {
    setVisible(false);
  };
  const handleSelect = (value: Province) => {
    dispatch(setProvince(value));
    setVisible(false);
  };
  const selectedFromRedux = useSelector(
    (s: RootState) => s.region.selectedProvince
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
            {selectedFromRedux === "전체" ? "지역검색" : "전국검색"}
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
          <Pressable
            style={{
              flex: 1,
              justifyContent: "center",
              backgroundColor: "rgba(0,0,0,0.4)",
            }}
            onPress={onClose}
          >
            <Pressable
              style={{
                margin: 20,
                backgroundColor: colors.card,
                borderRadius: 12,
                padding: 16,
                width: "80%",            // 🔥 창 크기 축소
                alignSelf: "center",
              }}
              onPress={(e) => e.stopPropagation()}
            >
              <Text
                style={{
                  fontSize: 16,
                  fontWeight: "600",
                  marginBottom: 8,
                  color: colors.text,
                }}
              >
                지역 선택
              </Text>

              {/* 🔥 안내문구 (전체 선택 시 안내) */}
              <Text style={{ fontSize: 12, color: colors.text, marginBottom: 10 }}>
                전체 선택 시 전국 검색이 적용됩니다.
              </Text>

              {/* 🔥 4 x 3 그리드 UI */}
              <View
                style={{
                  flexDirection: "row",
                  flexWrap: "wrap",
                  justifyContent: "space-between",
                }}
              >
                {[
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
                ].map((item) => (
                  <Pressable
                    key={item}
                    onPress={() => handleSelect(item as any)}
                    style={{
                      width: "30%",              // 🔥 4x3 형태
                      paddingVertical: 10,
                      marginBottom: 8,
                      backgroundColor:
                        selectedFromRedux === item ? "#4B5A2A" : colors.card,
                      borderRadius: 8,
                      borderWidth: 1,
                      borderColor: "#ccc",
                      justifyContent: "center",
                      alignItems: "center",
                    }}
                  >
                    <Text
                      style={{
                        color:
                          selectedFromRedux === item ? "white" : colors.text,
                        fontSize: 13,
                        textAlign: "center",
                      }}
                    >
                     {item === "전체" ? "전체" : convertRegionName(item)}
                    </Text>
                  </Pressable>
                ))}
              </View>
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