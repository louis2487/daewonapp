import * as Notifications from 'expo-notifications';
import { Slot } from "expo-router";
import * as SecureStore from "expo-secure-store";
import { useEffect } from "react";
import { Platform } from "react-native";
import { Notify } from "./lib/api";


Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export default function App() {

  useEffect(() => {
    (async () => {
      const { status } = await Notifications.requestPermissionsAsync();
      if (status !== "granted") return;

      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('default', {
          name: 'default',
          importance: Notifications.AndroidImportance.MAX,
          showBadge: true,
          sound: "default",
        });
      }

      const username = await SecureStore.getItemAsync("username");
      if (username) {
        const count = await Notify.getUnreadCount(username);
        await Notifications.setBadgeCountAsync(count);
      }
    })();
  }, []);

  return <Slot />;
}