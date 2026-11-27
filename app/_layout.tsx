import * as Notifications from "expo-notifications";
import { Stack, useRouter, useSegments } from "expo-router";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { UserProfileProvider } from "../data/userProfile";
import useAutoLocation from "../hooks/useAutoLocation";
import usePushNotifications from "../hooks/usePushNotifications";

import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { useEffect, useState } from "react";
import { ActivityIndicator, View, Platform } from "react-native";
import { auth, db } from "../firebaseConfig";
import { startPresence } from "../services/presenseService";

import { Alert, Linking } from "react-native";
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});
export default function RootLayout() {
  // TypeScript Fix: <any> lagane se undefined, null aur user object sab allow ho jayenge
  const [user, setUser] = useState<any>(undefined);
  const [updateChecked, setUpdateChecked] = useState(false);

  const CURRENT_VERSION = Platform.OS === "android" ? 6 : 5;
  const segments = useSegments();
  const router = useRouter();

  try {
    usePushNotifications();
  } catch (e) {
    console.log("Notification skipped");
  }

  try {
    useAutoLocation();
  } catch (e) {
    console.log("Location skipped");
  }

  // Auth Listener à¤œà¥‹ à¤šà¥‡à¤• à¤•à¤°à¥‡à¤—à¤¾ à¤•à¤¿ à¤ªà¥à¤°à¤¾à¤¨à¤¾ à¤¯à¥‚à¤œà¤° à¤²à¥‰à¤—à¤¿à¤¨ à¤¹à¥ˆ à¤¯à¤¾ à¤¨à¤¹à¥€à¤‚
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (authUser) => {
      setUser(authUser);
    });
    return unsubscribe;
  }, []);
  useEffect(() => {
    const checkVersion = async () => {
      try {
        const snap = await getDoc(doc(db, "appConfig", "version"));

        if (!snap.exists()) {
          setUpdateChecked(true);
          return;
        }

        const config = snap.data();

        if (config.forceUpdate && CURRENT_VERSION < config.latestVersion) {
          Alert.alert(
            "Update Required ðŸš€",
            "Please update IndoriDates to continue.",
            [
              {
                text: "Update Now",
                onPress: () => {
                  Linking.openURL(
                    "https://play.google.com/store/apps/details?id=com.indoridates.app2",
                  );
                },
              },
            ],
            {
              cancelable: false,
            },
          );

          return;
        }

        setUpdateChecked(true);
      } catch (e) {
        console.log("Version check error", e);
        setUpdateChecked(true);
      }
    };

    checkVersion();
  }, []);

  useEffect(() => {
    if (!user?.uid) return;

    startPresence(user.uid);
  }, [user?.uid]);
  // Auto-Routing Logic (Login state ke hisaab se sahi screen par bhejna)
  useEffect(() => {
    if (user === undefined || !updateChecked) return;

    const inAuthGroup =
  segments[0] === "login" || segments[0] === "welcome";

    if (!user && !inAuthGroup) {
      // à¤…à¤—à¤° à¤¯à¥‚à¤œà¤° à¤²à¥‰à¤—à¤‡à¤¨ à¤¨à¤¹à¥€à¤‚ à¤¹à¥ˆ à¤”à¤° à¤²à¥‰à¤—à¤¿à¤¨ à¤¸à¥à¤•à¥à¤°à¥€à¤¨ à¤ªà¤° à¤­à¥€ à¤¨à¤¹à¥€à¤‚ à¤¹à¥ˆ -> à¤²à¥‰à¤—à¤¿à¤¨ à¤ªà¤° à¤­à¥‡à¤œà¥‹
      router.replace("/welcome");
    } else if (user && inAuthGroup) {
      // à¤…à¤—à¤° à¤¯à¥‚à¤œà¤° à¤²à¥‰à¤—à¤‡à¤¨ à¤¹à¥ˆ à¤”à¤° à¤²à¥‰à¤—à¤¿à¤¨ à¤¸à¥à¤•à¥à¤°à¥€à¤¨ à¤ªà¤° à¤–à¥œà¤¾ à¤¹à¥ˆ -> à¤¹à¥‹à¤® (root) à¤ªà¤° à¤­à¥‡à¤œà¥‹
      router.replace("/");
    }
  }, [user, segments, updateChecked]);

  // à¤œà¤¬ à¤¤à¤• à¥žà¤¾à¤¯à¤°à¤¬à¥‡à¤¸ à¤šà¥‡à¤• à¤•à¤° à¤°à¤¹à¤¾ à¤¹à¥ˆ, à¤¤à¤¬ à¤¤à¤• à¤²à¥‹à¤¡à¤¿à¤‚à¤— à¤¸à¥à¤ªà¤¿à¤¨à¤° à¤¦à¤¿à¤–à¥‡à¤—à¤¾
  if (user === undefined || !updateChecked) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" color="#ff4d6d" />
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <UserProfileProvider>
        <Stack screenOptions={{ headerShown: false }} />
      </UserProfileProvider>
    </GestureHandlerRootView>
  );
}
