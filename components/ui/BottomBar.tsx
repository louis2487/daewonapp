import type { RootState } from "@/store";
import { Province, setProvince } from "@/store/regionSlice";
import { Picker } from "@react-native-picker/picker";
import React, { useState } from "react";
import { Modal, Pressable, Text, View } from "react-native";
import { Appbar } from "react-native-paper";
import { useDispatch, useSelector } from "react-redux";
export default function BottomBar() {
  const dispatch = useDispatch();
  const [visible, setVisible] = useState(false);

  const handleSelect = (value: Province) => {
    dispatch(setProvince(value));
    setVisible(false);
  };
  const selectedFromRedux = useSelector(
    (s: RootState) => s.region.selectedProvince
  );

  return (
    <Appbar.Header mode="center-aligned" style={{ height: 56 }}>
      <View style={{ marginRight: 4 }}>

        <Pressable
          onPress={() => { }}
          style={{
            padding: 10,
            borderWidth: 1,
            borderRadius: 6,
            borderColor: "gray",
            backgroundColor: "white",
          }}
        >
          <Text style={{ fontSize: 14, fontWeight: "bold", color: "black" }}>제목검색</Text>
        </Pressable>
      </View>
      <Pressable
        onPress={() => { setVisible(true) }}
        style={{
          padding: 10,
          borderWidth: 1,
          borderRadius: 6,
          marginLeft: 5,
          borderColor: "gray",
          backgroundColor: "white",
        }}
      > <Text style={{ fontSize: 14, fontWeight: "bold", color: "black" }}>지역검색</Text></Pressable>

      <Pressable
        onPress={() => { setVisible(true) }}
        style={{
          padding: 10,
          borderWidth: 1,
          borderRadius: 6,
          marginLeft: 10,
          borderColor: "gray",
          backgroundColor: "white",
        }}
      > <Text style={{ fontSize: 14, fontWeight: "bold", color: "black" }}>지도검색</Text></Pressable>

      <Pressable
        onPress={() => { }}
        style={{
          padding: 10,
          borderWidth: 1,
          borderRadius: 6,
          borderColor: "gray",
          marginLeft: 8,
          backgroundColor: "white",
        }}
      > <Text style={{ fontSize: 14, fontWeight: "bold", color: "black" }}>관심현장</Text></Pressable>

      <Modal visible={visible} transparent animationType="slide">
        <View
          style={{
            flex: 1,
            justifyContent: "center",
            backgroundColor: "rgba(0,0,0,0.4)",
          }}
        >
          <View
            style={{
              margin: 20,
              backgroundColor: "white",
              borderRadius: 12,
              padding: 16,
            }}
          >
            <Text style={{ fontSize: 16, fontWeight: "600", marginBottom: 8 }}>
              지역 선택
            </Text>

            <Picker
              selectedValue={selectedFromRedux}
              onValueChange={(v) => handleSelect(v as Province)}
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
          </View>
        </View>
      </Modal>

      <Pressable
        onPress={() => { }}
        style={{
          padding: 10,
          borderWidth: 1,
          borderRadius: 6,
          borderColor: "gray",
          marginLeft: 8,
          backgroundColor: "white",
        }}
      > <Text style={{ fontSize: 14, fontWeight: "bold", color: "black" }}>광고업체</Text></Pressable>
    </Appbar.Header>



  );
}