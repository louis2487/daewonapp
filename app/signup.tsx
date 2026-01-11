import { router, useLocalSearchParams } from "expo-router";
import * as SecureStore from "expo-secure-store";
import { useEffect, useState } from "react";
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, TouchableOpacity, View, useColorScheme } from "react-native";
import RegionSelectModal from "../components/RegionSelectModal";
import { Auth } from "../lib/api";
// 전화번호 포맷
const mobile = (value: string) => {
  const digits = value.replace(/[^0-9]/g, "");
  if (digits.length < 4) return digits;
  if (digits.length < 8) return `${digits.slice(0, 3)}-${digits.slice(3)}`;
  return `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7, 11)}`;
};

export default function SignupScreen() {
  const [password, setPassword] = useState("");
  const [password_confirm, setPassword_confirm] = useState("");
  const [username, setUserName] = useState("");
  const [name, setName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [region, setRegion] = useState("");
  const [referralCode, setReferralCode] = useState("");
  const [regionModalOpen, setRegionModalOpen] = useState(false);
  const params = useLocalSearchParams<{ mode?: string; username?: string; marketing_consent?: string }>();
  const isEditMode = params.mode === "edit";
  const originalUsername = params.username as string | undefined;
  const marketingConsent = params.marketing_consent === "1";
  const [loading, setLoading] = useState(false);
  const today = new Date();
  const signup_date = today.toISOString().slice(0, 10);

  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";

  useEffect(() => {
    if (!isEditMode || !originalUsername) return;

    (async () => {
      try {
        setLoading(true);
        const res = await Auth.getUser(originalUsername);
        if (res.status === 0 && res.user) {
          setUserName(res.user.username);
          setName(res.user.name || "");
          setPhoneNumber(res.user.phone_number || "");
          setRegion(res.user.region || "");
        } else {
          Alert.alert("오류", "회원 정보를 불러올 수 없습니다.");
        }
      } catch (e) {
        Alert.alert("오류", "회원 정보를 불러오는데 실패했습니다.");
      } finally {
        setLoading(false);
      }
    })();
  }, [isEditMode, originalUsername]);

  const submit = async () => {
    // 입력 검증
    if (!isEditMode) {
      if (!username.trim()) {
        Alert.alert("알림", "닉네임을 입력해주세요.");
        return;
      }
      if (username.trim().length < 2) {
        Alert.alert("알림", "닉네임은 최소 2글자 이상이어야 합니다.");
        return;
      }
      if (!password || password.length < 2) {
        Alert.alert("알림", "비밀번호는 최소 2글자 이상이어야 합니다.");
        return;
      }
      if (password !== password_confirm) {
        Alert.alert("알림", "비밀번호가 일치하지 않습니다.");
        return;
      }
    }

    if (isEditMode) {
      try {
        const payload: {
          username?: string;
          password?: string;
          password_confirm?: string;
          name?: string;
          phone_number?: string;
          region?: string;
        } = {
          username: username.trim() || undefined,
          name: name.trim() || undefined,
          phone_number: phoneNumber.trim() || undefined,
          region: region.trim() || undefined,
        };

        if (password || password_confirm) {
          if (!password || !password_confirm) {
            Alert.alert("알림", "비밀번호 변경 시 비밀번호와 확인을 모두 입력해주세요.");
            return;
          }
          if (password.length < 2) {
            Alert.alert("알림", "비밀번호는 최소 2글자 이상이어야 합니다.");
            return;
          }
          if (password !== password_confirm) {
            Alert.alert("알림", "비밀번호가 일치하지 않습니다.");
            return;
          }
          payload.password = password;
          payload.password_confirm = password_confirm;
        }

        const res = await Auth.updateUser(originalUsername ?? username, payload);

        if (res.status === 0) {
          await SecureStore.setItemAsync("username", res.username);
          Alert.alert("알림", "내 정보가 수정되었습니다.", [
            { text: "확인", onPress: () => router.back() },
          ]);
          return;
        }
        if (res.status === 3) {
          Alert.alert("알림", "비밀번호 확인이 필요합니다.");
          return;
        }
        if (res.status === 4) {
          Alert.alert("알림", "비밀번호와 비밀번호 확인이 일치하지 않습니다.");
          return;
        }

        Alert.alert("오류", "알 수 없는 오류가 발생했습니다. 다시 시도해주세요.");
      } catch (e: any) {
        const errorMessage = e?.response?.data?.detail || e?.message || "잠시 후 다시 시도해주세요.";
        Alert.alert("수정 실패", errorMessage);
      }

    } else {
      try {
        const res = await Auth.signUp(
          username.trim(),
          password,
          password_confirm,
          name.trim() || undefined,
          phoneNumber.trim() || undefined,
          region.trim() || undefined,
          referralCode.trim() || undefined,
          marketingConsent,
        );
        if (res.status === 0) {
          Alert.alert("알림", "회원가입 성공!");
          router.replace("/login");
          return;
        }

        if (res.status === 1) {
          Alert.alert("알림", "이미 등록된 닉네임[ID]이 있습니다!");
          return;
        }

        if (res.status === 2) {
          Alert.alert("알림", "비밀번호가 일치하지 않습니다!");
          return;
        }

        if (res.status === 3) {
          Alert.alert("알림", "성함을 입력해주세요!");
          return;
        }

        if (res.status === 4) {
          Alert.alert("알림", "전화번호를 입력해주세요!");
          return;
        }

        if (res.status === 5) {
          Alert.alert("알림", "거주지역을 입력해주세요!");
          return;
        }

        if (res.status === 6) {
          Alert.alert("알림", res.detail || "추천인코드가 올바르지 않습니다!");
          return;
        }

        if (res.status === 7) {
          Alert.alert("알림", res.detail || "추천인코드는 1회만 적용할 수 있습니다.");
          return;
        }

        if (res.status === 8) {
          Alert.alert("알림", res.detail || "추천인 처리 중 DB 오류가 발생했습니다.");
          return;
        }
        Alert.alert("오류", "알 수 없는 오류가 발생했습니다. 다시 시도해주세요.");
      } catch (e: any) {
        const status = e?.response?.status;
        const detail = e?.response?.data?.detail || e?.message || "";
        
        // referral_code 생성 실패 (HTTP 409)
        if (status === 409) {
          if (detail.includes("referral_code")) {
            Alert.alert(
              "회원가입 실패",
              "추천인 코드 생성에 실패했습니다. 관리자에게 문의해주세요."
            );
          } else {
            Alert.alert("회원가입 실패", detail || "코드 생성 중 오류가 발생했습니다.");
          }
          return;
        }
        
        // 네트워크 에러나 기타 에러
        if (status === 400) {
          Alert.alert("입력 오류", detail || "입력 정보를 확인해주세요.");
        } else if (status === 500) {
          Alert.alert("서버 오류", "서버에 문제가 발생했습니다. 잠시 후 다시 시도해주세요.");
        } else {
          Alert.alert("회원가입 실패", detail || "알 수 없는 오류가 발생했습니다. 다시 시도해주세요.");
        }
      }
    }
  };

  const colors = {
    background: isDark ? "#000" : "#fff",
    card: isDark ? "#1c1c1e" : "#f9f9f9",
    text: isDark ? "#fff" : "#000",
    border: isDark ? "#333" : "#ddd",
    primary: "#4A6CF7",
    link: isDark ? "#90caf9" : "blue",
  };

  const inputStyle = {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 12,
    backgroundColor: colors.card,
    color: colors.text,
  } as const;

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.select({ ios: "padding", android: "height" }) as any}
      keyboardVerticalOffset={100}
    >
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12, backgroundColor: colors.background }}>

        <View>
          <Text style={{ color: colors.text, fontSize: 15, marginBottom: 6 }}>닉네임 (한글가능)</Text>
          <TextInput
            placeholder="username"
            placeholderTextColor={isDark ? "#888" : "#666"}
            value={username}
            onChangeText={setUserName}
            style={inputStyle}
          />
        </View>

        <View>
          <Text style={{ color: colors.text, fontSize: 15, marginBottom: 6 }}>비밀번호</Text>
          <TextInput
            placeholder="password"
            placeholderTextColor={isDark ? "#888" : "#666"}
            value={password}
            onChangeText={setPassword}
            style={inputStyle}
          />
        </View>

        <View>
          <Text style={{ color: colors.text, fontSize: 15, marginBottom: 6 }}>비밀번호 확인</Text>
          <TextInput
            placeholder="password confirm"
            placeholderTextColor={isDark ? "#888" : "#666"}
            value={password_confirm}
            onChangeText={setPassword_confirm}
            style={inputStyle}
          />
        </View>

        <View>
          <Text style={{ color: colors.text, fontSize: 15, marginBottom: 6 }}>성함</Text>
          <TextInput
            placeholder="김대원"
            placeholderTextColor={isDark ? "#888" : "#666"}
            value={name}
            onChangeText={setName}
            style={inputStyle}
          />
        </View>

        <View>
          <Text style={{ color: colors.text, fontSize: 15, marginBottom: 6 }}>핸드폰</Text>
          <TextInput
            placeholder="010-1234-5678"
            placeholderTextColor={isDark ? "#888" : "#666"}
            value={phoneNumber}
            onChangeText={v => setPhoneNumber(mobile(v))}
            style={inputStyle}
            keyboardType="phone-pad"
          />
        </View>

        <View>
          <Text style={{ color: colors.text, fontSize: 15, marginBottom: 6 }}>지역</Text>
          <Pressable onPress={() => setRegionModalOpen(true)}>
            <TextInput
              value={region}
              placeholder="지역 선택"
              editable={false}
              style={inputStyle}
              pointerEvents="none"
            />
          </Pressable>
        </View>

        {!isEditMode && (
          <View>
            <Text style={{ color: colors.text, fontSize: 15, marginBottom: 6 }}>추천인코드 (선택)</Text>
            <TextInput
              placeholder="예) 12340"
              placeholderTextColor={isDark ? "#888" : "#666"}
              value={referralCode}
              onChangeText={setReferralCode}
              style={inputStyle}
              autoCapitalize="none"
            />
          </View>
        )}

        <RegionSelectModal
          visible={regionModalOpen}
          onClose={() => setRegionModalOpen(false)}
          onSelect={(province, city) => {
            setRegion(city === "전체" ? province : `${province} ${city}`);
          }}
        />

        <TouchableOpacity
          onPress={submit}
          disabled={loading}
          style={{
            backgroundColor: colors.primary,
            borderRadius: 16,
            paddingVertical: 12,
            alignItems: "center",
            marginTop: 16,
            opacity: loading ? 0.6 : 1,
          }}
        >
          <Text style={{ color: "#fff", fontWeight: "bold", fontSize: 16 }}>
            {isEditMode ? "수정하기" : "등록"}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}