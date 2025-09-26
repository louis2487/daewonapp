import { useColorScheme } from '@/hooks/useColorScheme';
import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { MD3DarkTheme, MD3LightTheme, PaperProvider } from "react-native-paper";
import 'react-native-reanimated';
import { Provider } from 'react-redux';
import Session from "../components/ui/session";
import { store } from "../store";
export default function RootLayout() {
  const colorScheme = useColorScheme();
  const paperTheme = colorScheme === "dark" ? MD3DarkTheme : MD3LightTheme;
  const [loaded] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
  });

  if (!loaded) {
    return null;
  }

  return (
    <Provider store={store}>
      <PaperProvider theme={paperTheme}>
        <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
          <Stack screenOptions={{ headerRight: () => <Session /> }}>
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="+not-found" />
            <Stack.Screen name="login" options={{ headerRight: () => null, title: "로그인" }} />
            <Stack.Screen name="signup" options={{ headerRight: () => null, title: "회원가입" }} />
            <Stack.Screen name="list" options={{ title: "목록", headerBackButtonDisplayMode: "minimal" }} />
            <Stack.Screen name="[id]" options={{ title: "상세", headerBackButtonDisplayMode: "minimal" }} />
            <Stack.Screen name="write" options={{ title: "작성", headerBackButtonDisplayMode: "minimal" }} />
            <Stack.Screen name="mypage" options={{ title: "마이페이지", headerBackButtonDisplayMode: "minimal" }} />
          </Stack>
          <StatusBar style="auto" />
        </ThemeProvider></PaperProvider></Provider>
  );
}
