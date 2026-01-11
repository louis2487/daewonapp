import { router, useLocalSearchParams } from "expo-router";
import * as SecureStore from "expo-secure-store";
import React, { useEffect, useMemo, useState } from "react";
import { Alert, Pressable, ScrollView, Text, TouchableOpacity, View, useColorScheme } from "react-native";
import IndustrySelectModal from "../components/IndustrySelectModal";
import RegionSelectModal from "../components/RegionSelectModal";
import { Auth } from "../lib/api";

type RegionObj = { province: string; city: string };

const uniq = <T,>(arr: T[]) => Array.from(new Set(arr));

const regionObjToCode = (r: RegionObj): string => {
  const p = (r.province || "").trim();
  const c = (r.city || "").trim() || "전체";
  if (!p) return "";
  if (p === "전체") return "전체";
  if (c === "전체") return p;
  return `${p} ${c}`;
};

const regionCodeToObj = (code: string): RegionObj | null => {
  const v = (code || "").trim();
  if (!v) return null;
  if (v === "전체") return { province: "전체", city: "전체" };
  const parts = v.split(" ");
  if (parts.length === 1) return { province: parts[0], city: "전체" };
  return { province: parts[0], city: parts.slice(1).join(" ") || "전체" };
};

export default function CustomSiteSettingsScreen() {
  const scheme = useColorScheme();
  const isDark = scheme === "dark";
  const params = useLocalSearchParams<{ username?: string }>();

  const [username, setUsername] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const [industryModalOpen, setIndustryModalOpen] = useState(false);
  const [regionModalOpen, setRegionModalOpen] = useState(false);

  const [industries, setIndustries] = useState<string[]>([]);
  const [regions, setRegions] = useState<RegionObj[]>([]);

  const colors = useMemo(
    () => ({
      background: isDark ? "#000" : "#fff",
      card: isDark ? "#1c1c1e" : "#f9f9f9",
      text: isDark ? "#fff" : "#000",
      subText: isDark ? "#aaa" : "#666",
      border: isDark ? "#333" : "#ddd",
      primary: "#4A6CF7",
      chipBg: isDark ? "#2a2a2e" : "#fff",
    }),
    [isDark]
  );

  useEffect(() => {
    (async () => {
      const u = (params.username as string | undefined) || (await SecureStore.getItemAsync("username")) || null;
      setUsername(u);
      if (!u) return;

      try {
        setLoading(true);
        const res = await Auth.getUser(u);
        if (res.status !== 0 || !res.user) return;

        setIndustries(uniq((res.user.custom_industry_codes || []).map((s) => (s || "").trim()).filter(Boolean)));
        const parsed = (res.user.custom_region_codes || [])
          .map((s) => regionCodeToObj(String(s)))
          .filter(Boolean) as RegionObj[];
        // 중복 제거
        setRegions(
          Array.from(
            new Map(parsed.map((r) => [`${r.province}__${r.city}`, r] as const)).values()
          )
        );
      } catch {
        // 조용히 무시(네트워크 등)
      } finally {
        setLoading(false);
      }
    })();
  }, [params.username]);

  const regionCodes = useMemo(() => {
    return uniq(
      regions
        .map(regionObjToCode)
        .map((s) => s.trim())
        .filter(Boolean)
    );
  }, [regions]);

  const save = async () => {
    if (!username) {
      Alert.alert("알림", "로그인이 필요합니다.");
      router.push("/login");
      return;
    }
    try {
      setLoading(true);
      await Auth.updateUser(username, {
        custom_industry_codes: industries,
        custom_region_codes: regionCodes,
      });
      Alert.alert("완료", "맞춤현장 설정이 저장되었습니다.", [{ text: "확인", onPress: () => router.back() }]);
    } catch (e: any) {
      const msg = e?.response?.data?.detail || e?.message || "잠시 후 다시 시도해주세요.";
      Alert.alert("저장 실패", msg);
    } finally {
      setLoading(false);
    }
  };

  const Chip = ({ label, onRemove }: { label: string; onRemove: () => void }) => (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 10,
        paddingVertical: 8,
        borderRadius: 999,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.chipBg,
        gap: 8,
      }}
    >
      <Text style={{ color: colors.text, fontSize: 13, fontWeight: "700" }}>{label}</Text>
      <Pressable onPress={onRemove} hitSlop={8}>
        <Text style={{ color: colors.subText, fontSize: 16, fontWeight: "900" }}>×</Text>
      </Pressable>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View
        style={{
          paddingHorizontal: 16,
          paddingTop: 14,
          paddingBottom: 10,
          borderBottomWidth: 1,
          borderBottomColor: colors.border,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <Pressable onPress={() => router.back()} hitSlop={10}>
          <Text style={{ color: colors.text, fontSize: 16, fontWeight: "800" }}>←</Text>
        </Pressable>
        <Text style={{ color: colors.text, fontSize: 16, fontWeight: "900" }}>맞춤현장 설정</Text>
        <View style={{ width: 20 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }}>
        <View style={{ padding: 14, borderRadius: 14, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card }}>
          <Text style={{ color: colors.text, fontSize: 15, fontWeight: "900" }}>업종(복수 선택)</Text>
          <Text style={{ marginTop: 6, color: colors.subText, fontSize: 12 }}>
            선택한 업종은 중복 없이 저장됩니다.
          </Text>

          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 12 }}>
            {industries.length === 0 ? (
              <Text style={{ color: colors.subText, fontSize: 13 }}>선택된 업종이 없습니다.</Text>
            ) : (
              industries.map((v) => (
                <Chip key={v} label={v} onRemove={() => setIndustries((prev) => prev.filter((x) => x !== v))} />
              ))
            )}
          </View>

          <TouchableOpacity
            onPress={() => setIndustryModalOpen(true)}
            style={{
              marginTop: 12,
              backgroundColor: colors.primary,
              borderRadius: 12,
              paddingVertical: 12,
              alignItems: "center",
              opacity: loading ? 0.6 : 1,
            }}
            disabled={loading}
          >
            <Text style={{ color: "#fff", fontWeight: "900" }}>업종 선택</Text>
          </TouchableOpacity>
        </View>

        <View style={{ padding: 14, borderRadius: 14, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card }}>
          <Text style={{ color: colors.text, fontSize: 15, fontWeight: "900" }}>지역(복수 선택)</Text>
          <Text style={{ marginTop: 6, color: colors.subText, fontSize: 12 }}>
            선택한 지역은 “시/도” 또는 “시/도 시·군·구” 형태로 저장됩니다.
          </Text>

          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 12 }}>
            {regionCodes.length === 0 ? (
              <Text style={{ color: colors.subText, fontSize: 13 }}>선택된 지역이 없습니다.</Text>
            ) : (
              regionCodes.map((v) => (
                <Chip
                  key={v}
                  label={v}
                  onRemove={() =>
                    setRegions((prev) => {
                      const obj = regionCodeToObj(v);
                      if (!obj) return prev;
                      return prev.filter((r) => !(r.province === obj.province && r.city === obj.city));
                    })
                  }
                />
              ))
            )}
          </View>

          <TouchableOpacity
            onPress={() => setRegionModalOpen(true)}
            style={{
              marginTop: 12,
              backgroundColor: colors.primary,
              borderRadius: 12,
              paddingVertical: 12,
              alignItems: "center",
              opacity: loading ? 0.6 : 1,
            }}
            disabled={loading}
          >
            <Text style={{ color: "#fff", fontWeight: "900" }}>지역 선택</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          onPress={save}
          disabled={loading}
          style={{
            marginTop: 6,
            backgroundColor: "#111827",
            borderRadius: 14,
            paddingVertical: 14,
            alignItems: "center",
            opacity: loading ? 0.6 : 1,
          }}
        >
          <Text style={{ color: "#fff", fontWeight: "900", fontSize: 16 }}>
            {loading ? "저장 중..." : "저장하기"}
          </Text>
        </TouchableOpacity>
      </ScrollView>

      <IndustrySelectModal
        visible={industryModalOpen}
        onClose={() => setIndustryModalOpen(false)}
        onSelect={() => {}}
        multiple
        selectedIndustries={industries}
        onApply={(vals) => setIndustries(vals)}
      />

      <RegionSelectModal
        visible={regionModalOpen}
        onClose={() => setRegionModalOpen(false)}
        onSelect={() => {}}
        multiple
        selectedRegions={regions}
        onApply={(vals) => setRegions(vals)}
      />
    </View>
  );
}

