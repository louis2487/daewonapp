import { useColorScheme } from '@/hooks/useColorScheme';
import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { useFonts } from 'expo-font';
import * as Notifications from 'expo-notifications';
import { router, Stack } from 'expo-router';
import * as SecureStore from "expo-secure-store";
import { StatusBar } from 'expo-status-bar';
import { useEffect } from "react";
import { Platform } from "react-native";
import { MD3DarkTheme, MD3LightTheme, PaperProvider } from "react-native-paper";
import 'react-native-reanimated';
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaView } from 'react-native-safe-area-context';
import { Provider } from 'react-redux';
import TopBar from "../components/ui/Topbar";
import { Notify } from "../lib/api";
import { store } from "../store";
import { clearToken, setToken } from "../store/authSlice";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export default function RootLayout() {
  useEffect(() => {
    // 자동로그인(세션 복원): SecureStore -> redux(auth)
    (async () => {
      const [isLoginStr, username, token] = await Promise.all([
        SecureStore.getItemAsync("isLogin"),
        SecureStore.getItemAsync("username"),
        SecureStore.getItemAsync("token"),
      ]);

      const isLogin = isLoginStr === "true";
      if (isLogin && username && token) {
        store.dispatch(setToken({ token, username }));
      } else {
        store.dispatch(clearToken());
        // 저장값이 꼬였으면 자동로그인 상태도 정리
        if (isLogin) {
          await Promise.all([
            SecureStore.deleteItemAsync("isLogin"),
            SecureStore.deleteItemAsync("username"),
            SecureStore.deleteItemAsync("token"),
          ]);
        }
      }
    })();

    (async () => {
      const lastResponse =
        await Notifications.getLastNotificationResponseAsync();

      const data =
        lastResponse?.notification?.request?.content?.data;

      if (data?.post_id) {
        router.push({
          pathname: "/[id]",
          params: {
            id: String(data.post_id),
            fromPush: "1",
          },
        });
      }
    })();

    if (Platform.OS === "android") {
      Notifications.setNotificationChannelAsync("default", {
        name: "default",
        importance: Notifications.AndroidImportance.MAX,
        showBadge: true,
        sound: "default",
      });
    }

    const subscription = Notifications.addNotificationReceivedListener(async () => {
      const username = await SecureStore.getItemAsync("username");
      if (username) {
        const count = await Notify.getUnreadCount(username);
        await Notifications.setBadgeCountAsync(count);
      }
    });

    const responseSubscription = Notifications.addNotificationResponseReceivedListener(
      (response) => {
        const data = response.notification.request.content.data;

        if (data?.post_id) {
          router.push({
            pathname: "/[id]",
            params: {
              id: String(data.post_id),
              fromPush: "1",
            },
          });
        }
      }
    );

    return () => {
      subscription.remove();
      responseSubscription.remove();
    };
  }, []);

  const colorScheme = useColorScheme();
  const paperTheme = colorScheme === "dark" ? MD3DarkTheme : MD3LightTheme;
  const [loaded] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
    PlusFont1: require("../assets/fonts/BMHANNAPro.ttf"),
  });
  if (!loaded) {
    return null;
  }

  return (
    <Provider store={store}>
      <PaperProvider theme={paperTheme}>
        <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
          <GestureHandlerRootView style={{ flex: 1 }}>
            <SafeAreaView style={{ flex: 1, backgroundColor: colorScheme === "dark" ? "#000" : "#fff", paddingTop: 0 }} edges={['top']}>
              <TopBar />
              <Stack screenOptions={{ headerShown: false }}>
                <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
                <Stack.Screen name="+not-found" />
                <Stack.Screen name="login" options={{ headerRight: () => null, title: "로그인" }} />
                <Stack.Screen name="signup" options={{ headerRight: () => null, title: "회원가입" }} />
                <Stack.Screen name="list" />
                <Stack.Screen name="[id]" options={{ title: "상세", headerBackButtonDisplayMode: "minimal" }} />
                <Stack.Screen name="write" options={{ title: "작성", headerBackButtonDisplayMode: "minimal" }} />
                <Stack.Screen name="mypage" options={{ title: "마이페이지", headerBackButtonDisplayMode: "minimal" }} />


              </Stack>

              <StatusBar style="auto" />
            </SafeAreaView>
          </GestureHandlerRootView>
        </ThemeProvider></PaperProvider></Provider>
  );
}
