// app/index.tsx
import { Redirect } from "expo-router";
import * as SecureStore from "expo-secure-store";
import { useEffect, useState } from "react";

export default function Index() {
  const [loggedIn, setLoggedIn] = useState(false);

  useEffect(() => {
    SecureStore.getItemAsync("isLoggedIn").then((v) => {
      setLoggedIn(v === "true");
    });
  }, []);

  return <Redirect href={loggedIn ? "/(tabs)" : "/login"} />;
}
