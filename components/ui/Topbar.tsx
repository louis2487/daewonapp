import type { RootState } from "@/store";
import { Ionicons } from '@expo/vector-icons';
import { router } from "expo-router";
import React, { useState } from "react";
import { Alert, Pressable, Text, View } from "react-native";
import { Appbar, Portal } from "react-native-paper";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useSelector } from "react-redux";
import { useModalBackHandler } from "../../hooks/useModalBackHandler";
import Session from "./session";
export default function TopBar() {
  const username = useSelector((s: RootState) => (s as RootState).auth.username)
  const [open, setOpen] = useState(false);
  const insets = useSafeAreaInsets();
  useModalBackHandler(open, () => setOpen(false));
  return (
    <View style={{ position: "relative" }}>
      <Appbar.Header mode="center-aligned" style={{
        height: 35,
        backgroundColor: "#4B5A2A",
        justifyContent: "space-around",
        borderBottomWidth: 1,
        borderColor: "black",
        overflow: "visible"
      }}>

        <Pressable
          onPress={() => {
            if (!username) {
              Alert.alert("알림", "로그인이 필요합니다.");
              return;
            }
            router.push("/write");
          }}
          style={{
            flex: 1,
            alignItems: "center",
            justifyContent: "center",
            paddingVertical: 10,
            marginTop: -16,
          }}
        >
          <Ionicons name="create" size={26} color="white" />
          <Text style={{ fontSize: 13, fontWeight: "bold", color: "white" }}>
            구인등록
          </Text>
        </Pressable>



        <Pressable
          onPress={() => {
            if (!username) {
              Alert.alert("알림", "로그인이 필요합니다.");
              return;
            }
            setOpen((v) => !v)
          }}
          style={{
            flex: 1,
            alignItems: "center",
            justifyContent: "center",
            paddingVertical: 10,
            marginTop: -16,
          }}
        >
          <Ionicons name="notifications" size={26} color="white" />
          <Text style={{ fontSize: 13, fontWeight: "bold", color: "white" }}>
            알림
          </Text>
        </Pressable>

        <Pressable
          onPress={() => router.push("/list")}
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
          onPress={() => {
            if (username)
              router.push("/myboard");
            else
              router.push("/check2");
          }}
          style={{
            flex: 1,
            alignItems: "center",
            justifyContent: "center",
            marginTop: -16,
            paddingVertical: 10,
          }}
        >
          <Ionicons name="person" size={24} color="white" />
          <Text style={{ fontSize: 13, fontWeight: "bold", color: "white" }}>
            {username ? "내 페이지" : "회원가입"}</Text></Pressable>

      </Appbar.Header>

      <Portal>
        {open && (
          <Pressable
            onPress={() => setOpen(false)}
            style={{
              position: "absolute",
              top: 0, left: 0, right: 0, bottom: 0,
            }}
          >
            <Pressable
              onPress={(e) => e.stopPropagation()}
              style={{
                position: "absolute",
                height: 260,
                top: (insets?.top ?? 0) + 35 + 6,
                right: 8,
                width: 260,
                backgroundColor: "#fff",
                borderRadius: 12,
                paddingVertical: 16,
                paddingHorizontal: 12,
                shadowColor: "#000",
                shadowOpacity: 0.15,
                shadowRadius: 10,
                shadowOffset: { width: 0, height: 4 },
                elevation: 12,
              }}
            >
              <Text style={{ fontSize: 15, fontWeight: "600", marginBottom: 8 }}>
                알림
              </Text>
              <View
                style={{
                  borderTopWidth: 1,
                  borderTopColor: "#E0E0E0",
                  paddingTop: 14,
                  alignItems: "center",
                }}
              >
                <Text style={{ color: "#777", fontSize: 14 }}>알림이 없습니다</Text>
              </View>
            </Pressable>
          </Pressable>
        )}
      </Portal>
    </View>

  );
}

function GuardedTouch({
  enabled,
  children,
  onRequireLogin,
}: {
  enabled: boolean;
  children: React.ReactNode;
  onRequireLogin?: () => void;
}) {
  return (
    <View style={{ flex: 1, position: "relative" }}>
      <View pointerEvents={enabled ? "none" : "auto"}>
        {children}
      </View>

      {enabled ? (
        <Pressable
          onPress={onRequireLogin}
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 1,
          }}
        />
      ) : null}
    </View>
  );
}