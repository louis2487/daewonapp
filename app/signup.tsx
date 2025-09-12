import { router } from "expo-router";
import { useState } from "react";
import { Alert, Button, KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View } from "react-native";
import { Auth } from "../lib/api";

export default function SignupScreen() {
  const [password, setPassword] = useState("");
  const [username, setUserName] = useState("");
  const [name, setName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [position, setPosition] = useState("");
  const [region, setRegion] = useState("");

  const today = new Date();
  const signup_date = today.toISOString().slice(0, 10); 

  const submit = async () => {
    try {
      await Auth.signUp(username, password, name, phoneNumber, position, region, signup_date);
      Alert.alert("알림", "회원가입 성공!");
      router.replace("/login");
    } catch (e: any) {
      Alert.alert("가입 실패", e?.response?.data?.detail ?? "잠시 후 다시 시도");
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.select({ ios: "padding", android: "height" }) as any}
      keyboardVerticalOffset={100}
    >
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>

        <View>
          <Text style={{ paddingStart: 6, paddingBottom: 4, fontSize: 15 }}>닉네임을 입력해주세요</Text>
          <TextInput
            placeholder="username"
            value={username}
            onChangeText={setUserName}
            style={{ borderWidth: 1, borderColor: "#ddd", borderRadius: 12, padding: 12, backgroundColor: "#fff" }}
          />
        </View>

        <View>
          <Text style={{ paddingStart: 6, paddingBottom: 4, fontSize: 15 }}>비밀번호를 입력해주세요</Text>
          <TextInput
            placeholder="password"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
            style={{ borderWidth: 1, borderColor: "#ddd", borderRadius: 12, padding: 12, backgroundColor: "#fff" }}
          />
        </View>

        <View>
          <Text style={{ paddingStart: 6, paddingBottom: 4, fontSize: 15 }}>성함을 입력해주세요</Text>
          <TextInput
            placeholder="김철수"
            value={name}
            onChangeText={setName}
            style={{ borderWidth: 1, borderColor: "#ddd", borderRadius: 12, padding: 12, backgroundColor: "#fff" }}
          />
        </View>

        <View>
          <Text style={{ paddingStart: 6, paddingBottom: 4, fontSize: 15 }}>직책[본부장/팀장/팀원]을 입력해주세요</Text>
          <TextInput
            placeholder="팀장"
            value={position}
            onChangeText={setPosition}
            style={{ borderWidth: 1, borderColor: "#ddd", borderRadius: 12, padding: 12, backgroundColor: "#fff" }}
          />
        </View>


        <View>
          <Text style={{ paddingStart: 6, paddingBottom: 4, fontSize: 15 }}>전화번호를 입력해주세요</Text>
          <TextInput
            placeholder="01012345678"
            keyboardType="phone-pad"
            value={phoneNumber}
            onChangeText={setPhoneNumber}
            style={{ borderWidth: 1, borderColor: "#ddd", borderRadius: 12, padding: 12, backgroundColor: "#fff" }}
          />
        </View>

        <View>
          <Text style={{ paddingStart: 6, paddingBottom: 4, fontSize: 15 }}>거주지역을 입력해주세요</Text>
          <TextInput
            placeholder="평택"
            value={region}
            onChangeText={setRegion}
            style={{ borderWidth: 1, borderColor: "#ddd", borderRadius: 12, padding: 12, backgroundColor: "#fff", marginBottom: 20 }}
          />
        </View>
        <Button title="회원가입" onPress={submit} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}