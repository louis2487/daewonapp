// app/index.tsx
import { Redirect } from "expo-router";
import * as SecureStore from "expo-secure-store";

export default async function Index() {
  const isLogin = await SecureStore.getItemAsync('isLogin');
  return <Redirect href={isLogin ? "/(tabs)" : "/login"} />;
}

