// list.tsx
import { Picker } from '@react-native-picker/picker';
import { useFocusEffect } from "@react-navigation/native";
import { Link } from "expo-router";
import React, { useCallback, useRef, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, RefreshControl, Text, View } from "react-native";
import PostCard from "../components/ui/postcard";
import { Posts, type Post } from "../lib/api";

export default function Postlist() {
  const [items, setItems] = useState<Post[]>([]);
  const [cursor, setCursor] = useState<string | undefined>();
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const loadingRef = useRef(false);
  const [selectedProvince, setSelectedProvince] = useState("전체");

  const load = useCallback(
    async (reset = false) => {
      if (loadingRef.current) return;
      loadingRef.current = true;

      const { items: fetchedItems = [], next_cursor } = await Posts.list(
        reset ? { status: "published" } : { cursor, status: "published" }
      );

      const filteredItems =
        selectedProvince === "전체"
          ? fetchedItems
          : fetchedItems.filter((p) => p.province === selectedProvince);

      setItems(prev =>
        reset ? filteredItems : [...prev, ...filteredItems]
      );
      setCursor(next_cursor);
      loadingRef.current = false;
    },
    [cursor, selectedProvince]
  );

  useFocusEffect(
    useCallback(() => {
      (async () => {
        setRefreshing(true);
        await load(true);
        setRefreshing(false);
      })();
    }, [load])
  );

  return (
    <View style={{ flex: 1, backgroundColor: "#D8BFD8" }}>

      <View
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: 60,
          backgroundColor: "#4B0082", 
          borderWidth: 1,          
          borderColor: "black",
          zIndex: 20,
          justifyContent: "center",
          elevation: 4, 
          shadowColor: "#000",
      
          shadowOpacity: 0.2,
          shadowRadius: 4,
        }}
      >
        <Text style={{ color: "white", fontSize: 18, fontWeight: "bold", textAlign: "left" }}>
           (주)대원파트너스 분양대행 접수 1577-1857
        </Text>
      </View>

      <View>
        <Picker
          selectedValue={selectedProvince}
          onValueChange={(value) => setSelectedProvince(value)}
          style={{
            marginTop:60,
            height: 50,
            width: "100%",
            backgroundColor: "#f0f0f0",
            borderRadius: 12,
            borderWidth: 1,
            borderColor: "#ccc",
            color: "#333",
            fontSize: 17, fontFamily: 'Roboto-Bold'
          }}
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
      </View >


      <FlatList
        style={{ flex: 1, backgroundColor: "#003366", paddingStart: 4, paddingEnd:2,paddingTop: 3 }}
        data={items ?? []}
        keyExtractor={(p) => String(p.id)}
        renderItem={({ item }) =>
          <View style={{
            backgroundColor: "#fff",
            borderRadius: 3,
            marginBottom: 4,
            padding: 1,
          }}>
            <PostCard post={item} />
          </View>
        }
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={async () => {
              setCursor(undefined);
              setRefreshing(true);
              await load(true);
              setRefreshing(false);
            }}
          />
        }
        onEndReachedThreshold={0.3}
        onEndReached={async () => {
          if (!cursor || loadingMore) return;
          setLoadingMore(true);
          await load(false);
          setLoadingMore(false);
        }}
        ListFooterComponent={
          loadingMore ? (
            <View style={{ padding: 16 }}>
              <ActivityIndicator />
            </View>
          ) : null
        }
      />

      <View style={{ padding: 12, backgroundColor: "#fff", borderTopWidth: 1, paddingBottom: 55 }}>
        <Link href="/write" asChild>
          <Pressable style={{ backgroundColor: "#f2f2f2", padding: 12, borderRadius: 12 }}>
            <Text>분양 공고를 등록해보세요!</Text>
          </Pressable>
        </Link>
      </View>
    </View >
  );
}
