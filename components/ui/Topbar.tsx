import type { RootState } from "@/store";
import { Ionicons } from '@expo/vector-icons';
import { router } from "expo-router";
import React from "react";
import { Pressable, Text } from "react-native";
import { Appbar } from "react-native-paper";
import { useSelector } from "react-redux";
import Session from "./session";
export default function TopBar() {
  const username = useSelector((s: RootState) => (s as RootState).auth.username)
  return (
    <Appbar.Header mode="center-aligned" style={{
      height: 35,
      backgroundColor: "#8C5A3C",
      justifyContent: "space-around",
    }}>
      <Pressable
        onPress={() => router.replace("/list")}
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          paddingVertical: 10,
          marginTop: -16,
        }}
      >
        <Ionicons name="home" size={24} color="white" />
        <Text style={{ fontSize: 13, fontWeight: "bold", color: "white" }}>
          첫화면
        </Text>
      </Pressable>

      <Session />

      <Pressable
        onPress={() => router.replace("/write")}
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          marginTop: -16,
        }}
      >
        <Ionicons name="create" size={26} color="white" />
        <Text style={{ fontSize: 13, fontWeight: "bold", color: "white" }}>
          구인등록
        </Text>
      </Pressable>


      <Pressable
        onPress={() => { }}
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          marginTop: -16,
        }}
      >
        <Ionicons name="notifications" size={26} color="white" />
        <Text style={{ fontSize: 13, fontWeight: "bold", color: "white" }}>
          알림
        </Text>
      </Pressable>


      <Pressable
        onPress={() => {
          if (username)
            router.replace("/mypage");
          else
            router.replace("/signup");
        }}
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          marginTop: -16,
        }}
      >
        <Ionicons name="person" size={24} color="white" />
        <Text style={{ fontSize: 13, fontWeight: "bold", color: "white" }}>
          {username ? "내 페이지" : "회원가입"}</Text></Pressable>

    </Appbar.Header>
  );
}
