import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import * as Notifications from "expo-notifications";
import { router } from "expo-router";
import React, { useCallback, useMemo, useState } from "react";
import { ActivityIndicator, Alert, FlatList, Pressable, Text, View } from "react-native";
import { Notify } from "../lib/api";
import { getSession } from "../utils/session";

type NotificationItem = {
  id: number;
  title: string;
  body: string;
  type?: string;
  data?: {
    post_id?: number;
    post_type?: number;
    [key: string]: any;
  };
  is_read?: boolean;
};

export default function NotiPage() {
  const colors = useMemo(
    () => ({
      background: "#E5C196",
      card: "#fff",
      text: "#111",
      subText: "#666",
      border: "#ddd",
      primary: "#2F6BFF",
    }),
    [],
  );

  const [isLogin, setIsLogin] = useState(false);
  const [username, setUsername] = useState<string | null>(null);
  const [list, setList] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);

  const syncBadgeAndCount = useCallback(async (u: string) => {
    try {
      const count = await Notify.getUnreadCount(u);
      await Notifications.setBadgeCountAsync(count);
      return count;
    } catch {
      return null;
    }
  }, []);

  const load = useCallback(async () => {
    const s = await getSession();
    setIsLogin(s.isLogin);
    setUsername(s.isLogin ? s.username : null);
    if (!s.isLogin || !s.username) {
      Alert.alert("알림", "로그인이 필요합니다.");
      router.replace("/login");
      return;
    }

    setLoading(true);
    try {
      const rows = await Notify.getUnreadNotifications(s.username);
      setList(Array.isArray(rows) ? rows : []);
      await syncBadgeAndCount(s.username);
    } catch (e) {
      console.warn("알림 내역 불러오기 실패:", e);
      setList([]);
    } finally {
      setLoading(false);
    }
  }, [syncBadgeAndCount]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const onPressItem = useCallback(
    async (item: NotificationItem) => {
      if (!isLogin || !username) {
        Alert.alert("알림", "로그인이 필요합니다.");
        router.replace("/login");
        return;
      }
      try {
        await Notify.markNotificationRead(item.id);
        setList((prev) => prev.filter((v) => v.id !== item.id));
        await syncBadgeAndCount(username);
      } catch (e) {
        console.warn("알림 읽음 처리 실패:", e);
      }

      if (item.data?.post_id) {
        router.push({
          pathname: "/[id]",
          params: { id: String(item.data.post_id) },
        });
      }
    },
    [isLogin, username, syncBadgeAndCount],
  );

  const onPressMarkAllRead = useCallback(async () => {
    if (!isLogin || !username) {
      Alert.alert("알림", "로그인이 필요합니다.");
      router.replace("/login");
      return;
    }
    if (markingAll) return;
    if (list.length === 0) return;

    setMarkingAll(true);
    try {
      await Notify.markAllNotificationsRead(list.map((v) => v.id));
      setList([]);
      await Notifications.setBadgeCountAsync(0);
    } catch (e) {
      console.warn("모두 확인 처리 실패:", e);
    } finally {
      setMarkingAll(false);
      await syncBadgeAndCount(username);
    }
  }, [isLogin, username, list, markingAll, syncBadgeAndCount]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.background, padding: 16 }}>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
        <Text style={{ fontSize: 18, fontWeight: "900", color: colors.text, marginLeft: 6 }}>알림 내역</Text>
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <Pressable
            onPress={onPressMarkAllRead}
            disabled={markingAll || list.length === 0}
            style={({ pressed }) => ({
              paddingHorizontal: 10,
              paddingVertical: 7,
              borderRadius: 8,
              backgroundColor: (markingAll || list.length === 0)
                ? "#E5E5E5"
                : (pressed ? "#1E5BFF" : colors.primary),
            })}
          >
            <Text
              style={{
                fontSize: 12,
                fontWeight: "900",
                color: (markingAll || list.length === 0) ? "#9A9A9A" : "#FFFFFF",
              }}
            >
              모두 확인
            </Text>
          </Pressable>
        </View>
      </View>

      <View
        style={{
          backgroundColor: colors.card,
          borderWidth: 1,
          borderColor: "#000",
          borderRadius: 12,
          overflow: "hidden",
          flex: 1,
        }}
      >
        {loading ? (
          <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
            <ActivityIndicator />
            <Text style={{ marginTop: 10, color: colors.subText }}>불러오는 중...</Text>
          </View>
        ) : list.length === 0 ? (
          <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
            <Ionicons name="notifications-off-outline" size={28} color={colors.subText} />
            <Text style={{ marginTop: 10, color: colors.subText }}>알림이 없습니다</Text>
          </View>
        ) : (
          <FlatList
            data={list}
            keyExtractor={(item) => String(item.id)}
            contentContainerStyle={{ paddingBottom: 12 }}
            renderItem={({ item, index }) => (
              <Pressable
                onPress={() => onPressItem(item)}
                style={({ pressed }) => ({
                  paddingHorizontal: 14,
                  paddingVertical: 12,
                  borderTopWidth: index === 0 ? 0 : 1,
                  borderTopColor: "rgba(0,0,0,0.10)",
                  backgroundColor: pressed ? "rgba(47,107,255,0.08)" : "#FFFFFF",
                })}
              >
                <Text style={{ fontSize: 14, fontWeight: "900", color: colors.text }}>
                  {String(item.title ?? "")}
                </Text>
                <Text style={{ marginTop: 4, fontSize: 13, color: "#555" }}>
                  {String(item.body ?? "")}
                </Text>
              </Pressable>
            )}
          />
        )}
      </View>
    </View>
  );
}

