import Constants from "expo-constants";
import * as Notifications from "expo-notifications";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  where,
} from "firebase/firestore";
import { Platform } from "react-native";
import { db } from "../firebaseConfig";
export const sendPersonalNotification = async (
  targetUid: string,
  title: string,
  body: string,
) => {
  try {
    const userSnap = await getDoc(doc(db, "users", targetUid));
    const token = userSnap.data()?.pushToken;

    if (token) {
      const response = await fetch("https://exp.host/--/api/v2/push/send", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          to: token,
          title,
          body,
          sound: "default",
        }),
      });

      const result = await response.json();
      console.log("🔥 PUSH RESPONSE:", result);
    }
  } catch (error) {
    console.error("Error sending personal notification:", error);
  }
};

export const notifyUsers = async (
  visibleTo: "male" | "female" | "everyone" | "verified",
  hostUid: string,
  title: string,
  body: string,
) => {
  try {
    let querySnapshot;

    if (visibleTo === "male") {
      querySnapshot = await getDocs(
        query(collection(db, "users"), where("gender", "==", "male"))
      );
    } else if (visibleTo === "female") {
      querySnapshot = await getDocs(
        query(collection(db, "users"), where("gender", "==", "female"))
      );
    } else {
      querySnapshot = await getDocs(collection(db, "users"));
    }

    const messages: {
      to: string;
      title: string;
      body: string;
      sound: "default";
    }[] = [];

    querySnapshot.forEach((item) => {
      const data = item.data();

      // Plan creator ko notification mat bhejo
      if (item.id === hostUid) return;

      // Verified only
      if (
        visibleTo === "verified" &&
        data.verification?.status !== "verified"
      ) {
        return;
      }

      if (!data.pushToken) return;

      messages.push({
        to: data.pushToken,
        title,
        body,
        sound: "default",
      });
    });

    if (messages.length === 0) return;

    const response = await fetch(
      "https://exp.host/--/api/v2/push/send",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(messages),
      }
    );

    const result = await response.json();
    console.log("🔥 TODO PUSH:", result);
  } catch (error) {
    console.error("Todo notification error:", error);
  }
};

export const registerForPushNotifications = async (userId: string) => {
  try {
    // Web doesn't support Expo push notifications natively
    if (Platform.OS === "web") {
      console.log("Push notifications not available on web");
      // You can implement browser notifications here if needed
      return;
    }

    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync("default", {
        name: "default",
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: "#FF231F7C",
      });
    }

    const { status: existingStatus } =
      await Notifications.getPermissionsAsync();

    let finalStatus = existingStatus;

    if (existingStatus !== "granted") {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== "granted") return;

    let token = "";

    try {
      const tokenData = await Notifications.getExpoPushTokenAsync({
        projectId: Constants.expoConfig?.extra?.eas?.projectId,
      });

      token = tokenData.data;

      console.log("Γ£à EXPO TOKEN:", token);
    } catch (e) {
      console.log("Γ¥î Expo token fetch failed");
      return;
    }

    if (token && userId) {
      await setDoc(
        doc(db, "users", userId),
        {
          pushToken: token,
        },
        { merge: true },
      );

      console.log("Γ£à Push token saved successfully!");
    }
  } catch (error) {
    console.error("Γ¥î Token registration error:", error);
  }
};
