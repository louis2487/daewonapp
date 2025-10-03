import type { RootState } from "@/store";
import { router } from "expo-router";
import React from "react";
import { Pressable, Text } from "react-native";
import { Appbar } from "react-native-paper";
import { useSelector } from "react-redux";
import Bell from "./bell";
import Session from "./session";

export default function TopBar() {
  const username = useSelector((s: RootState) => s.auth.username);
  return (
    <Appbar.Header mode="center-aligned" style={{
      height: 35,
      backgroundColor: "#D2B48C",

    }}>
      <Pressable
        onPress={() => { router.replace("/list"); }}
        style={{
          padding: 10,
          paddingHorizontal: 13,
          borderWidth: 1,
          borderRadius: 6,
          borderColor: "gray",
          backgroundColor: "white",
          marginTop: -20,
        }}
      >
        <Text style={{ fontSize: 14, fontWeight: "bold", color: "black" }}>첫화면</Text>
      </Pressable>

      <Session />
      <Pressable
        onPress={() => { router.replace("/write"); }}
        style={{
          padding: 10,
          borderWidth: 1,
          borderRadius: 6,
          marginLeft: 14,
          borderColor: "gray",
          marginTop: -20,
          backgroundColor: "white",
        }}
      ><Text style={{ fontSize: 14, fontWeight: "bold", color: "black" }}>구인등록</Text></Pressable>


      <Bell />


      <Pressable
        onPress={() => {
          if (username)
            router.replace("/mypage");
          else
            router.replace("/signup");
        }}
        style={{
          padding: 10,
          borderWidth: 1,
          borderRadius: 6,
          borderColor: "gray",
          marginLeft: 14,
          backgroundColor: "white",
          marginTop: -20,
        }}
      ><Text style={{ fontSize: 14, fontWeight: "bold", color: "black" }}>
          {username ? "내 페이지" : "회원가입"}</Text></Pressable>
    </Appbar.Header>
  );
}
