import type { RootState } from "@/store";
import { Province, setProvince } from "@/store/regionSlice";
import { Ionicons } from '@expo/vector-icons';
import { Picker } from "@react-native-picker/picker";
import { router } from "expo-router";

import React, { useEffect, useMemo, useState } from "react";
import { Alert, Modal, Pressable, Text, useColorScheme } from "react-native";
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
            지역검색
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
          transparent animationType="slide"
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

              <Picker
                selectedValue={selectedFromRedux}
                onValueChange={(v) => handleSelect(v)}
                dropdownIconColor={colors.text}
                style={{ color: colors.text, backgroundColor: colors.card }}
              >
                <Picker.Item label="전체" value="전체" />
                <Picker.Item label="서울" value="서울특별시" />
                <Picker.Item label="경기" value="경기도" />
                <Picker.Item label="인천" value="인천광역시" />
                <Picker.Item label="강원" value="강원특별자치도" />
                <Picker.Item label="충북" value="충청북도" />
                <Picker.Item label="충남" value="충청남도" />
                <Picker.Item label="대전" value="대전광역시" />
                <Picker.Item label="세종" value="세종특별자치시" />
                <Picker.Item label="경북" value="경상북도" />
                <Picker.Item label="경남" value="경상남도" />
                <Picker.Item label="부산" value="부산광역시" />
                <Picker.Item label="대구" value="대구광역시" />
                <Picker.Item label="전북" value="전북특별자치도" />
                <Picker.Item label="전남" value="전라남도" />
                <Picker.Item label="광주" value="광주광역시" />
                <Picker.Item label="울산" value="울산광역시" />
                <Picker.Item label="제주" value="제주특별자치도" />
              </Picker>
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