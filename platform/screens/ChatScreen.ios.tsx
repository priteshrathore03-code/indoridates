import { useEffect, useState } from "react";
import {


  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { useRouter } from "expo-router";

import {
  collection,

  doc,
  getDoc,

  onSnapshot,
  query,
  where,
} from "firebase/firestore";

import { Feather, Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";

import { auth, db } from "../../firebaseConfig";

import FadeWrapper from "../../app/components/FadeWrapper";
import IndoreBackground from "../../app/components/IndoreBackground";

export default function ChatTab() {
  const router = useRouter();


  const [chats, setChats] = useState<any[]>([]);

  const [activeChatTab, setActiveChatTab] = useState<"individual" | "group">("group");

  const displayedChats = chats.filter((chat) =>
    activeChatTab === "group" ? chat.isGroup === true : chat.isGroup !== true
  );

  useEffect(() => {
    const myUid = auth.currentUser?.uid;
    if (!myUid) return;

    const qChats = query(
      collection(db, "chatRooms"),
      where("users", "array-contains", myUid),
    );

    const unsubChats = onSnapshot(qChats, async (snap) => {
      const arr: any[] = [];

      for (const d of snap.docs) {
        const data = d.data();

        // Group Event rooms do not have a single otherUser.
        if (data.type === "group") {
          const lastMsg = data.lastMessage;

          arr.push({
            id: d.id,
            name: data.groupName || "Group Event",
            photo: "",
            isGroup: true,
            membersCount: (data.users || []).length,
            message: lastMsg?.text || "Group chat created",
            time: lastMsg?.createdAt
              ? new Date(lastMsg.createdAt.toDate()).toLocaleString()
              : "",
          });

          continue;
        }

        const otherUser = data.users.find((p: string) => p !== myUid);
        if (!otherUser) continue;

        const userDoc = await getDoc(doc(db, "profiles", otherUser));

        if (userDoc.exists()) {
          const u = userDoc.data();

          const lastMsg = data.lastMessage;

          arr.push({
            id: d.id,
            name: u.name,
            photo: u.photos?.[0] || "",
            message: lastMsg?.text || "Start chatting",
            time: lastMsg?.createdAt
              ? new Date(lastMsg.createdAt.toDate()).toLocaleString()
              : "",
          });
        }
      }

      setChats(arr);
    });

    return () => {
      unsubChats();
    };
  }, []);

  return (
    <IndoreBackground>
      <FadeWrapper>
        <ScrollView
          style={styles.container}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          {/* TOP HEADER */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <View style={styles.headerIcon}>
                <Ionicons name="chatbubbles" size={25} color="#ff4f9b" />
              </View>

              <View>
                <Text style={styles.headerTitle}>Messages</Text>
                <Text style={styles.headerSub}>
                  Your conversations are here
                </Text>
              </View>
            </View>

            <View style={styles.countBadge}>
              <Text style={styles.countText}>{displayedChats.length}</Text>
            </View>
          </View>

          {/* INDIVIDUAL / GROUP CHAT TABS */}
          <View
            style={{
              flexDirection: "row",
              backgroundColor: "rgba(255,255,255,0.10)",
              borderRadius: 16,
              padding: 5,
              marginBottom: 20,
              gap: 6,
            }}
          >
            <TouchableOpacity
              onPress={() => setActiveChatTab("individual")}
              style={{
                flex: 1,
                paddingVertical: 13,
                borderRadius: 12,
                alignItems: "center",
                backgroundColor: activeChatTab === "individual" ? "#E75091" : "transparent",
              }}
            >
              <Ionicons name="person-outline" size={19} color="#FFFFFF" />
              <Text style={{ color: "#FFFFFF", fontWeight: "800", fontSize: 13, marginTop: 4 }}>
                Individual Chats
              </Text>
              <Text style={{ color: "#FFFFFF", fontSize: 10, marginTop: 2, opacity: 0.85 }}>
                {chats.filter((chat) => !chat.isGroup).length} chats
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setActiveChatTab("group")}
              style={{
                flex: 1,
                paddingVertical: 13,
                borderRadius: 12,
                alignItems: "center",
                backgroundColor: activeChatTab === "group" ? "#E87928" : "transparent",
              }}
            >
              <Ionicons name="people-outline" size={19} color="#FFFFFF" />
              <Text style={{ color: "#FFFFFF", fontWeight: "800", fontSize: 13, marginTop: 4 }}>
                Group Chats
              </Text>
              <Text style={{ color: "#FFFFFF", fontSize: 10, marginTop: 2, opacity: 0.85 }}>
                {chats.filter((chat) => chat.isGroup).length} groups
              </Text>
            </TouchableOpacity>
          </View>

          {/* CONVERSATIONS */}
          {displayedChats.length > 0 && (
            <>
              <View style={styles.sectionTitleRow}>
                <View>
                  <Text style={styles.sectionTitle}>
                    {activeChatTab === "group" ? "Your Group Events" : "Your Conversations"}
                  </Text>
                  <Text style={styles.sectionSub}>
                    {activeChatTab === "group"
                      ? "Your event group conversations"
                      : "Start a private conversation"}
                  </Text>
                </View>

                <View style={styles.sectionHeart}>
                  <Ionicons name="chatbubbles-outline" size={18} color="#b4b7dc" />
                </View>
              </View>

              <View style={styles.conversationsList}>
                {displayedChats.map((c, index) => (
                  <TouchableOpacity
                    key={c.id}
                    activeOpacity={0.88}
                    onPress={() => router.push("/chat/" + c.id)}
                  >
                    <LinearGradient
                      colors={
                        index === 0
                          ? ["#4b285e", "#282a55"]
                          : ["rgba(43,43,77,0.92)", "rgba(27,30,58,0.90)"]
                      }
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={[
                        styles.conversationCard,
                        index === 0 && styles.featuredConversation,
                      ]}
                    >

                      <View style={styles.conversationAvatarOuter}>
                        {c.isGroup ? (
                          <View
                            style={[
                              styles.conversationAvatar,
                              {
                                backgroundColor: "#E87928",
                                alignItems: "center",
                                justifyContent: "center",
                              },
                            ]}
                          >
                            <Ionicons name="people" size={27} color="#FFFFFF" />
                          </View>
                        ) : (
                          <>
                            <Image
                              source={{ uri: c.photo }}
                              style={styles.conversationAvatar}
                            />
                            <View style={styles.onlineDot} />
                          </>
                        )}
                      </View>

                      <View style={styles.conversationDetails}>
                        <Text style={styles.conversationName} numberOfLines={1}>
                          {c.name}
                        </Text>
                        {c.isGroup && (
                          <Text style={{ color: "#f5b477", fontSize: 10, marginTop: 2 }}>
                            Group Event ? {c.membersCount} members
                          </Text>
                        )}

                        <View style={styles.lastMessageRow}>
                          <Ionicons
                            name="chatbubble-outline"
                            size={15}
                            color="#b4b7dc"
                          />
                          <Text
                            style={styles.lastMessage}
                            numberOfLines={1}
                          >
                            {c.message}
                          </Text>
                        </View>

                        {c.time ? (
                          <Text style={styles.conversationTime}>{c.time}</Text>
                        ) : null}
                      </View>

                      <View style={styles.conversationAction}>
                        <View style={styles.heartCircle}>
                          <Feather
                            name="message-circle"
                            size={20}
                            color="#ff4f9b"
                          />
                        </View>

                        <Ionicons
                          name="chevron-forward"
                          size={18}
                          color="#777ba8"
                        />
                      </View>
                    </LinearGradient>
                  </TouchableOpacity>
                ))}
              </View>
            </>
          )}

          {displayedChats.length === 0 && (
            <View style={{ alignItems: "center", paddingVertical: 32 }}>
              <Ionicons
                name={activeChatTab === "group" ? "people-outline" : "chatbubbles-outline"}
                size={43}
                color="#ff78b5"
              />
              <Text style={{ color: "#FFFFFF", fontSize: 16, fontWeight: "800", marginTop: 12 }}>
                {activeChatTab === "group" ? "No Group Chats Yet" : "No Individual Chats Yet"}
              </Text>
              <Text style={{ color: "#C8C4DA", fontSize: 12, marginTop: 5, textAlign: "center" }}>
                {activeChatTab === "group"
                  ? "Accepted Group Events will appear here."
                  : "Your private conversations will appear here."}
              </Text>
            </View>
          )}

        </ScrollView>
      </FadeWrapper>
    </IndoreBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  content: {
    paddingHorizontal: 16,
    paddingTop: 54,
    paddingBottom: 35,
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 25,
  },

  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
  },

  headerIcon: {
    width: 51,
    height: 51,
    borderRadius: 26,
    backgroundColor: "rgba(255,70,155,0.14)",
    borderWidth: 1,
    borderColor: "rgba(255,95,175,0.28)",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },

  headerTitle: {
    color: "#fff",
    fontSize: 27,
    fontWeight: "900",
  },

  headerSub: {
    color: "#e4e6ff",
    fontSize: 11,
    marginTop: 3,
  },

  countBadge: {
    minWidth: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#ff3f97",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 10,
    shadowColor: "#ff3f97",
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 5,
  },

  countText: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "900",
  },

  sectionTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 11,
  },

  sectionTitle: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "800",
  },

  sectionSub: {
    color: "#f0f1ff",
    fontSize: 10,
    marginTop: 3,
  },

  sectionHeart: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255,75,155,0.12)",
    alignItems: "center",
    justifyContent: "center",
  },

  conversationsList: {
    marginBottom: 25,
  },

  conversationCard: {
    minHeight: 101,
    borderRadius: 23,
    marginBottom: 10,
    paddingHorizontal: 13,
    paddingVertical: 13,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(150,155,220,0.20)",
    overflow: "hidden",
  },

  featuredConversation: {
    borderColor: "rgba(255,75,160,0.55)",
  },

  newPill: {
    position: "absolute",
    right: 10,
    top: 8,
    backgroundColor: "#ff3f97",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
  },

  newPillText: {
    color: "#fff",
    fontSize: 7,
    fontWeight: "900",
    letterSpacing: 0.5,
  },

  conversationAvatarOuter: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 2,
    borderColor: "#ff4e9d",
    padding: 2,
    marginRight: 13,
    position: "relative",
  },

  conversationAvatar: {
    width: "100%",
    height: "100%",
    borderRadius: 32,
  },

  onlineDot: {
    position: "absolute",
    right: -1,
    bottom: 1,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: "#35df9b",
    borderWidth: 3,
    borderColor: "#29284e",
  },

  conversationDetails: {
    flex: 1,
    minWidth: 0,
  },

  conversationName: {
    color: "#fff",
    fontSize: 17,
    fontWeight: "800",
  },

  lastMessageRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 7,
  },

  lastMessage: {
    color: "#b7bad7",
    fontSize: 12,
    marginLeft: 6,
    flex: 1,
  },

  conversationTime: {
    color: "#7f83a9",
    fontSize: 8,
    marginTop: 5,
  },

  conversationAction: {
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 7,
  },

  heartCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255,55,145,0.10)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 5,
  },

  likesHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 13,
  },

  likesHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
  },

  likesIcon: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: "#ff3e96",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 11,
  },

  sparkle: {
    position: "absolute",
    right: 5,
    top: 5,
  },

  likesTitle: {
    color: "#fff",
    fontSize: 21,
    fontWeight: "900",
  },

  likesPink: {
    color: "#ff62aa",
  },

  likesSub: {
    color: "#999dc0",
    fontSize: 10,
    marginTop: 3,
  },

  seeAll: {
    color: "#ff5da7",
    fontSize: 11,
    fontWeight: "800",
  },

  likeCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(30,32,65,0.76)",
    borderWidth: 1,
    borderColor: "rgba(255,95,170,0.18)",
    borderRadius: 22,
    padding: 12,
    marginBottom: 10,
  },

  likePhotoWrap: {
    width: 78,
    height: 92,
    borderRadius: 17,
    overflow: "visible",
    position: "relative",
    marginRight: 13,
  },

  likePhoto: {
    width: "100%",
    height: "100%",
    borderRadius: 17,
    borderWidth: 2,
    borderColor: "rgba(255,90,165,0.7)",
  },

  likeBadge: {
    position: "absolute",
    right: -5,
    bottom: -5,
    width: 27,
    height: 27,
    borderRadius: 14,
    backgroundColor: "#ff3d96",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: "#202344",
  },

  likeDetails: {
    flex: 1,
  },

  likeName: {
    color: "#fff",
    fontSize: 17,
    fontWeight: "800",
  },

  likeBio: {
    color: "#aeb1d1",
    fontSize: 10.5,
    lineHeight: 15,
    marginTop: 4,
  },

  actionRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 9,
  },

  viewButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#ff3f97",
    borderRadius: 11,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },

  viewButtonText: {
    color: "#fff",
    fontSize: 9.5,
    fontWeight: "800",
    marginLeft: 5,
  },

  removeButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.07)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
    borderRadius: 11,
    paddingHorizontal: 9,
    paddingVertical: 7,
    marginLeft: 7,
  },

  removeText: {
    color: "#aaaec8",
    fontSize: 9.5,
    fontWeight: "600",
    marginLeft: 2,
  },

  emptyLikes: {
    alignItems: "center",
    paddingHorizontal: 35,
    paddingVertical: 55,
  },

  emptyHeart: {
    width: 75,
    height: 75,
    borderRadius: 38,
    backgroundColor: "rgba(255,70,155,0.12)",
    borderWidth: 1,
    borderColor: "rgba(255,80,165,0.20)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 15,
  },

  emptyTitle: {
    color: "#fff",
    fontSize: 19,
    fontWeight: "800",
  },

  emptyText: {
    color: "#9da1c4",
    fontSize: 11,
    lineHeight: 18,
    textAlign: "center",
    marginTop: 6,
  },
});

