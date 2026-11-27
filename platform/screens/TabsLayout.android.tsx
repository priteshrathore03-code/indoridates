import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import {
  collection,
  onSnapshot,
  query,
  where,
} from "firebase/firestore";
import { useEffect, useState } from "react";
import { Platform, Text, View } from "react-native";
import { auth, db } from "../../firebaseConfig";

export default function TabsLayout() {
  const [plansCount, setPlansCount] = useState(0);
  const [chatCount, setChatCount] = useState(0);
  const [likesCount, setLikesCount] = useState(0);

  useEffect(() => {
    const unsub = onSnapshot(collection(db, "plans"), (snap) => {
      setPlansCount(snap.docs.length);
    });

    return () => unsub();
  }, []);

  useEffect(() => {
    const myUid = auth.currentUser?.uid;

    if (!myUid) return;

    const unsubLikes =
      Platform.OS === "ios"
        ? () => {}
        : onSnapshot(
            query(collection(db, "likes"), where("to", "==", myUid)),
            (snap) => {
              setLikesCount(snap.docs.length);
            },
          );

    const unsubChats = onSnapshot(
      query(
        collection(db, "chatRooms"),
        where("users", "array-contains", myUid),
      ),
      (snap) => {
        setChatCount(snap.docs.length);
      },
    );

    return () => {
      unsubLikes();
      unsubChats();
    };
  }, []);

  const badgeStyle = {
    position: "absolute" as const,
    top: -7,
    right: -11,
    backgroundColor: "#ff1688",
    borderRadius: 12,
    minWidth: 21,
    height: 21,
    justifyContent: "center" as const,
    alignItems: "center" as const,
    paddingHorizontal: 5,
    borderWidth: 2,
    borderColor: "#fff",
  };

  const badgeTextStyle = {
    color: "#fff",
    fontSize: 10,
    fontWeight: "900" as const,
  };

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: "#fff",
        tabBarInactiveTintColor: "#555",

        tabBarStyle: {
          position: "absolute",
          left: 12,
          right: 12,
          bottom: 12,
          height: 74,
          paddingTop: 7,
          paddingBottom: 7,
          paddingHorizontal: 7,
          borderRadius: 28,
          backgroundColor: "rgba(255,255,255,0.92)",
          borderTopWidth: 0,
          borderWidth: 1,
          borderColor: "rgba(255,255,255,0.9)",
          elevation: 14,
          shadowColor: "#000",
          shadowOffset: {
            width: 0,
            height: 6,
          },
          shadowOpacity: 0.18,
          shadowRadius: 14,
        },

        tabBarItemStyle: {
          height: 60,
          borderRadius: 26,
          marginHorizontal: 2,
        },

        tabBarActiveBackgroundColor: "#ff4f9b",

        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: "700",
          marginTop: 2,
        },
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          href: Platform.OS === "ios" ? null : undefined,
          title: "Home",
          tabBarIcon: ({ color, focused }) => (
            <View
              style={{
                width: 58,
                height: 48,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Ionicons
                name={focused ? "home" : "home-outline"}
                size={24}
                color={color}
              />
            </View>
          ),
        }}
      />

      <Tabs.Screen
        name="todo"
        options={{
          title: "Todo",
          tabBarIcon: ({ color, focused }) => (
            <View
              style={{
                width: 58,
                height: 48,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <View>
                <Ionicons
                  name={focused ? "list" : "list-outline"}
                  size={24}
                  color={color}
                />

                {plansCount > 0 && (
                  <View style={badgeStyle}>
                    <Text style={badgeTextStyle}>{plansCount}</Text>
                  </View>
                )}
              </View>
            </View>
          ),
        }}
      />

      <Tabs.Screen
        name="ideas"
        options={{
          href: Platform.OS === "ios" ? undefined : null,
          title: "Ideas",
          tabBarIcon: ({ color, focused }) => (
            <View style={{ width: 58, height: 48, alignItems: "center", justifyContent: "center" }}>
              <Ionicons name={focused ? "bulb" : "bulb-outline"} size={24} color={color} />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="likes"
        options={{
          href: Platform.OS === "ios" ? null : undefined,
          title: "Likes",
          tabBarIcon: ({ color, focused }) => (
            <View
              style={{
                width: 58,
                height: 48,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <View>
                <Ionicons
                  name={focused ? "heart" : "heart-outline"}
                  size={25}
                  color={color}
                />

                {likesCount > 0 && (
                  <View style={badgeStyle}>
                    <Text style={badgeTextStyle}>{likesCount}</Text>
                  </View>
                )}
              </View>
            </View>
          ),
        }}
      />

      <Tabs.Screen
        name="chat"
        options={{
          title: "Chat",
          tabBarIcon: ({ color, focused }) => (
            <View
              style={{
                width: 58,
                height: 48,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <View>
                <Ionicons
                  name={focused ? "chatbubble" : "chatbubble-outline"}
                  size={24}
                  color={color}
                />

                {chatCount > 0 && (
                  <View style={badgeStyle}>
                    <Text style={badgeTextStyle}>{chatCount}</Text>
                  </View>
                )}
              </View>
            </View>
          ),
        }}
      />

      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
          tabBarIcon: ({ color, focused }) => (
            <View
              style={{
                width: 58,
                height: 48,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Ionicons
                name={focused ? "person" : "person-outline"}
                size={24}
                color={color}
              />
            </View>
          ),
        }}
      />
    </Tabs>
  );
}
