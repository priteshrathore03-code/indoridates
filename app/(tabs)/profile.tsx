import { Feather, Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { deleteUser } from "firebase/auth";
import { deleteDoc, doc } from "firebase/firestore";
import { useState } from "react";
import {
  Alert,
  Platform,
  Image,
  Linking,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { auth, db } from "../../firebaseConfig";

import { useUserProfile } from "../../data/userProfile";
import FadeWrapper from "../components/FadeWrapper";
import IndoreBackground from "../components/IndoreBackground";

export default function Profile() {
  const router = useRouter();
  const { user, logout } = useUserProfile();

  if (!user) return null;

  const [viewerVisible, setViewerVisible] = useState(false);
  const [viewerImage, setViewerImage] = useState("");

  const profileImage = user.photos?.[0] || "";

  const hasProfileImage =
    profileImage &&
    typeof profileImage === "string" &&
    profileImage.trim().length > 0;

  const handleLogout = async () => {
    await logout();
    router.replace("/welcome");
  };
  const handleSupport = async () => {
    try {
      await Linking.openURL(
        "mailto:support@indoridates.com?subject=IndoriDates Support",
      );
    } catch (e) {
      console.log(e);
    }
  };
  const handleDeleteProfile = async () => {
    Alert.alert(
      "Delete Profile",
      "Are you sure you want to permanently delete your account?",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              const currentUser = auth.currentUser;

              if (!currentUser) return;

              const uid = currentUser.uid;

              // Firestore profile delete
              await deleteDoc(doc(db, "users", uid));

              // Firebase auth delete
              await deleteUser(currentUser);

              // Local storage clear
              await AsyncStorage.clear();

              // Redirect
              router.replace("/welcome");
            } catch (error) {
              console.log("DELETE PROFILE ERROR:", error);
            }
          },
        },
      ],
    );
  };

  if (Platform.OS === "ios") {
    return (
      <View style={iosStyles.screen}>
        <ScrollView
          contentContainerStyle={iosStyles.container}
          showsVerticalScrollIndicator={false}
        >
          <View style={iosStyles.topBar}>
            <View>
              <Text style={iosStyles.brand}>TODO INDIA</Text>
              <Text style={iosStyles.pageTitle}>My Space</Text>
              <Text style={iosStyles.pageSubtitle}>
                Your plans, ideas & moments.
              </Text>
            </View>
            <TouchableOpacity
              style={iosStyles.headerEditButton}
              activeOpacity={0.8}
              onPress={() => router.push("/edit-profile")}
            >
              <Feather name="edit-2" size={15} color="#E94389" />
              <Text style={iosStyles.headerEditText}>Edit</Text>
            </TouchableOpacity>
          </View>

          <LinearGradient
            colors={["#FF83B4", "#F45C9D", "#D66AB7"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={iosStyles.heroCard}
          >
            <View style={iosStyles.heroTopRow}>
              <View style={iosStyles.avatarWrap}>
                {hasProfileImage ? (
                  <Image
                    key={profileImage}
                    source={{ uri: `${profileImage}?t=${Date.now()}` }}
                    style={iosStyles.avatar}
                  />
                ) : (
                  <View style={iosStyles.avatarFallback}>
                    <Ionicons name="person" size={38} color="#FFFFFF" />
                  </View>
                )}
                {user?.verification?.status === "verified" && (
                  <View style={iosStyles.verifiedDot}>
                    <Ionicons name="checkmark" size={14} color="#FFFFFF" />
                  </View>
                )}
              </View>

              <View style={iosStyles.heroInfo}>
                <Text style={iosStyles.heroEyebrow}>YOUR TODO INDIA SPACE</Text>
                <Text numberOfLines={1} style={iosStyles.heroName}>
                  {user.name || "Welcome"}
                </Text>
                <View style={iosStyles.locationRow}>
                  <Ionicons
                    name="location-sharp"
                    size={14}
                    color="#FFFFFF"
                  />
                  <Text style={iosStyles.heroLocation}>Indore</Text>
                </View>
                <Text style={iosStyles.heroCaption}>
                  Make plans. Share ideas. Stay connected.
                </Text>
              </View>
            </View>

            <View style={iosStyles.heroDivider} />

            <View style={iosStyles.heroFooter}>
              <View style={iosStyles.heroFooterTextWrap}>
                <Text style={iosStyles.heroFooterTitle}>
                  Your space, your way
                </Text>
                <Text style={iosStyles.heroFooterSubtitle}>
                  Keep your profile up to date.
                </Text>
              </View>
              <TouchableOpacity
                style={iosStyles.heroEditButton}
                activeOpacity={0.85}
                onPress={() => router.push("/edit-profile")}
              >
                <Text style={iosStyles.heroEditText}>Edit Profile</Text>
                <Feather name="arrow-up-right" size={15} color="#E94389" />
              </TouchableOpacity>
            </View>
          </LinearGradient>

          <View style={iosStyles.section}>
            <View style={iosStyles.sectionHeader}>
              <Text style={iosStyles.sectionTitle}>Explore your space</Text>
              <Text style={iosStyles.sectionKicker}>QUICK ACCESS</Text>
            </View>

            <View style={iosStyles.quickRow}>
              <TouchableOpacity
                style={[iosStyles.quickCard, iosStyles.quickCardPink]}
                activeOpacity={0.85}
                onPress={() => router.push("/todo")}
              >
                <View style={iosStyles.quickIconPink}>
                  <Ionicons
                    name="calendar-outline"
                    size={22}
                    color="#E94F91"
                  />
                </View>
                <Text style={iosStyles.quickTitle}>My Plans</Text>
                <Text style={iosStyles.quickSubtitle}>
                  Created & upcoming
                </Text>
                <Feather
                  name="arrow-up-right"
                  size={16}
                  color="#D77BA0"
                  style={iosStyles.quickArrow}
                />
              </TouchableOpacity>

              <TouchableOpacity
                style={[iosStyles.quickCard, iosStyles.quickCardPurple]}
                activeOpacity={0.85}
                onPress={() => router.push("/(tabs)/ideas")}
              >
                <View style={iosStyles.quickIconPurple}>
                  <Ionicons
                    name="bulb-outline"
                    size={22}
                    color="#8B68D8"
                  />
                </View>
                <Text style={iosStyles.quickTitle}>Ideas</Text>
                <Text style={iosStyles.quickSubtitle}>
                  Discover activities
                </Text>
                <Feather
                  name="arrow-up-right"
                  size={16}
                  color="#9B83CB"
                  style={iosStyles.quickArrow}
                />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={iosStyles.wideQuickCard}
              activeOpacity={0.85}
              onPress={() => router.push("/(tabs)/chat")}
            >
              <View style={iosStyles.quickIconMint}>
                <Ionicons
                  name="chatbubbles-outline"
                  size={22}
                  color="#35A994"
                />
              </View>
              <View style={iosStyles.wideQuickText}>
                <Text style={iosStyles.quickTitle}>Chats & Groups</Text>
                <Text style={iosStyles.quickSubtitle}>
                  Your individual and group conversations
                </Text>
              </View>
              <Feather name="arrow-up-right" size={18} color="#8A9B98" />
            </TouchableOpacity>
          </View>

          <View style={iosStyles.section}>
            <View style={iosStyles.sectionHeader}>
              <Text style={iosStyles.sectionTitle}>Your photos</Text>
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={() => router.push("/edit-profile")}
              >
                <Text style={iosStyles.manageText}>Manage</Text>
              </TouchableOpacity>
            </View>

            {(user?.photos || []).length > 0 ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
              >
                {(user?.photos || []).map(
                  (photo: string, index: number) => (
                    <TouchableOpacity
                      key={index}
                      activeOpacity={0.85}
                      onPress={() => {
                        setViewerImage(photo);
                        setViewerVisible(true);
                      }}
                    >
                      <Image
                        source={{ uri: `${photo}?t=${Date.now()}` }}
                        style={iosStyles.galleryImage}
                      />
                    </TouchableOpacity>
                  ),
                )}
              </ScrollView>
            ) : (
              <TouchableOpacity
                style={iosStyles.emptyPhotos}
                activeOpacity={0.8}
                onPress={() => router.push("/edit-profile")}
              >
                <View style={iosStyles.emptyPhotosIcon}>
                  <Ionicons
                    name="images-outline"
                    size={23}
                    color="#E94F91"
                  />
                </View>
                <View style={iosStyles.emptyPhotosText}>
                  <Text style={iosStyles.quickTitle}>Add your photos</Text>
                  <Text style={iosStyles.quickSubtitle}>
                    Share a little about yourself
                  </Text>
                </View>
                <Feather name="chevron-right" size={19} color="#A99AA5" />
              </TouchableOpacity>
            )}
          </View>

          <View style={iosStyles.section}>
            <View style={iosStyles.sectionHeader}>
              <Text style={iosStyles.sectionTitle}>About you</Text>
            </View>
            <View style={iosStyles.whiteCard}>
              <View style={iosStyles.aboutHeader}>
                <View style={iosStyles.aboutIcon}>
                  <Ionicons
                    name="person-outline"
                    size={17}
                    color="#E94F91"
                  />
                </View>
                <Text style={iosStyles.aboutLabel}>ABOUT ME</Text>
                <TouchableOpacity
                  activeOpacity={0.75}
                  onPress={() => router.push("/edit-profile")}
                >
                  <Text style={iosStyles.manageText}>Edit</Text>
                </TouchableOpacity>
              </View>
              <Text style={iosStyles.bioText}>
                {user.bio || "Add a few words about yourself."}
              </Text>
            </View>
          </View>

          <View style={iosStyles.section}>
            <View style={iosStyles.sectionHeader}>
              <Text style={iosStyles.sectionTitle}>Account & support</Text>
            </View>

            <TouchableOpacity
              style={iosStyles.listCard}
              disabled={user?.verification?.status === "verified"}
              activeOpacity={0.8}
              onPress={() => {
                if (user?.verification?.status !== "verified") {
                  router.push("/verification");
                }
              }}
            >
              <View style={iosStyles.listIconPink}>
                <Ionicons
                  name="shield-checkmark-outline"
                  size={20}
                  color="#E94F91"
                />
              </View>
              <View style={iosStyles.listTextWrap}>
                <Text style={iosStyles.listTitle}>
                  {user?.verification?.status === "verified"
                    ? "Profile verified"
                    : "Get verified"}
                </Text>
                <Text style={iosStyles.listSubtitle}>
                  {user?.verification?.status === "verified"
                    ? "Your profile has been successfully verified."
                    : "Verify your profile and earn the Verified Badge."}
                </Text>
              </View>
              {user?.verification?.status === "verified" ? (
                <Ionicons
                  name="checkmark-circle"
                  size={21}
                  color="#26B982"
                />
              ) : (
                <Feather name="chevron-right" size={19} color="#A99AA5" />
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={iosStyles.listCard}
              activeOpacity={0.8}
              onPress={handleSupport}
            >
              <View style={iosStyles.listIconPurple}>
                <Ionicons
                  name="help-circle-outline"
                  size={20}
                  color="#8B68D8"
                />
              </View>
              <View style={iosStyles.listTextWrap}>
                <Text style={iosStyles.listTitle}>Contact support</Text>
                <Text style={iosStyles.listSubtitle}>
                  We are here to help you.
                </Text>
              </View>
              <Feather name="chevron-right" size={19} color="#A99AA5" />
            </TouchableOpacity>

            <TouchableOpacity
              style={iosStyles.logoutButton}
              activeOpacity={0.85}
              onPress={handleLogout}
            >
              <Ionicons name="log-out-outline" size={19} color="#FFFFFF" />
              <Text style={iosStyles.logoutText}>Logout</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={iosStyles.deleteButton}
              activeOpacity={0.8}
              onPress={handleDeleteProfile}
            >
              <Ionicons name="trash-outline" size={17} color="#D94F5B" />
              <Text style={iosStyles.deleteText}>Delete My Account</Text>
            </TouchableOpacity>
          </View>

          <Text style={iosStyles.footerText}>
            TODO INDIA  •  MAKE PLANS. MEET PEOPLE.
          </Text>
        </ScrollView>

        <Modal visible={viewerVisible} transparent animationType="fade">
          <View style={iosStyles.viewerContainer}>
            <TouchableOpacity
              style={iosStyles.closeBtn}
              onPress={() => setViewerVisible(false)}
            >
              <Ionicons name="close" size={34} color="#FFFFFF" />
            </TouchableOpacity>
            <Image
              source={{ uri: viewerImage }}
              style={iosStyles.fullImage}
              resizeMode="contain"
            />
          </View>
        </Modal>
      </View>
    );
  }
  return (
    <IndoreBackground>
      <FadeWrapper>
        <ScrollView
          contentContainerStyle={styles.container}
          showsVerticalScrollIndicator={false}
        >
          {/* HERO CARD */}
          <LinearGradient
            colors={["rgba(255,77,109,0.25)", "rgba(255,255,255,0.08)"]}
            style={styles.heroCard}
          >
            {hasProfileImage ? (
              <Image
                key={profileImage}
                source={{
                  uri: `${profileImage}?t=${Date.now()}`,
                }}
                style={styles.profileImage}
              />
            ) : (
              <View style={styles.emptyProfile}>
                <Ionicons name="person" size={50} color="#fff" />
              </View>
            )}

            <View style={styles.infoSection}>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                }}
              >
                <Text style={styles.name}>
                  {user.name}, <Text style={styles.age}>{user.age}</Text>
                </Text>

                {user?.verification?.status === "verified" && (
                  <Ionicons
                    name="checkmark-circle"
                    size={22}
                    color="#1DA1F2"
                    style={{
                      marginLeft: 8,
                      marginTop: 2,
                    }}
                  />
                )}
              </View>

              <View style={styles.badgeRow}>
                <View style={styles.genderBadge}>
                  <Ionicons
                    name={user?.gender === "female" ? "female" : "male"}
                    size={15}
                    color="#fff"
                  />

                  <Text style={styles.badgeText}>{user.gender}</Text>
                </View>

                <View style={styles.locationBadge}>
                  <Ionicons name="location" size={14} color="#fff" />

                  <Text style={styles.badgeText}>Indore</Text>
                </View>
              </View>
            </View>
          </LinearGradient>
          <View style={styles.section}>
            <TouchableOpacity
              style={styles.verifyCard}
              disabled={user?.verification?.status === "verified"}
              onPress={() => {
                if (user?.verification?.status !== "verified") {
                  router.push("/verification");
                }
              }}
            >
              <Ionicons
                name={
                  user?.verification?.status === "verified"
                    ? "checkmark-circle"
                    : "shield-checkmark"
                }
                size={34}
                color="#00E676"
              />

              <View
                style={{
                  flex: 1,
                  marginLeft: 15,
                }}
              >
                <Text style={styles.verifyTitle}>
                  {user?.verification?.status === "verified"
                    ? "Verified"
                    : "Get Verified"}
                </Text>

                <Text style={styles.verifySubtitle}>
                  {user?.verification?.status === "verified"
                    ? "Your profile has been successfully verified."
                    : "Verify your profile and earn the Verified Badge."}
                </Text>
              </View>

              {user?.verification?.status !== "verified" && (
                <Ionicons name="chevron-forward" size={22} color="#999" />
              )}
            </TouchableOpacity>
          </View>
          {/* ABOUT */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>About Me</Text>

            <View style={styles.glassCard}>
              <Text style={styles.bioText}>
                {user.bio || "No bio added yet"}
              </Text>
            </View>
          </View>

          {/* PHOTOS */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Photos</Text>

            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {(user?.photos || []).map((photo: string, index: number) => (
                <TouchableOpacity
                  key={index}
                  activeOpacity={0.8}
                  onPress={() => {
                    setViewerImage(photo);
                    setViewerVisible(true);
                  }}
                >
                  <Image
                    key={`${photo}-${index}`}
                    source={{
                      uri: `${photo}?t=${Date.now()}`,
                    }}
                    style={styles.galleryImage}
                  />
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* ACTION BUTTONS */}
          <View style={styles.section}>
            <TouchableOpacity
              style={styles.actionBtn}
              onPress={() => router.push("/edit-profile")}
            >
              <View style={styles.actionLeft}>
                <Feather name="edit-2" size={20} color="#fff" />

                <Text style={styles.actionText}>Edit Profile</Text>
              </View>

              <Ionicons name="chevron-forward" size={20} color="#aaa" />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionBtn}
              onPress={() => router.push("/todo")}
            >
              <View style={styles.actionLeft}>
                <Ionicons name="calendar-outline" size={20} color="#fff" />

                <Text style={styles.actionText}>My Plans</Text>
              </View>

              <Ionicons name="chevron-forward" size={20} color="#aaa" />
            </TouchableOpacity>

            <TouchableOpacity style={styles.actionBtn} onPress={handleSupport}>
              <View style={styles.actionLeft}>
                <Ionicons
                  name="chatbubble-ellipses-outline"
                  size={20}
                  color="#fff"
                />

                <Text style={styles.actionText}>Contact Support</Text>
              </View>

              <Ionicons name="chevron-forward" size={20} color="#aaa" />
            </TouchableOpacity>
            <Text style={styles.supportText}>
              Need help? Contact us anytime. We usually respond within 24-48
              hours.
            </Text>

            <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
              <Ionicons name="log-out-outline" size={20} color="#fff" />

              <Text style={styles.logoutText}>Logout</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.deleteBtn}
              onPress={handleDeleteProfile}
            >
              <Ionicons name="trash-outline" size={20} color="#fff" />

              <Text style={styles.deleteText}>Delete My Profile</Text>
            </TouchableOpacity>
          </View>
          <Modal visible={viewerVisible} transparent animationType="fade">
            <View style={styles.viewerContainer}>
              <TouchableOpacity
                style={styles.closeBtn}
                onPress={() => setViewerVisible(false)}
              >
                <Ionicons name="close" size={34} color="#fff" />
              </TouchableOpacity>

              <Image
                source={{ uri: viewerImage }}
                style={styles.fullImage}
                resizeMode="contain"
              />
            </View>
          </Modal>
          <View style={{ height: 120 }} />
        </ScrollView>
      </FadeWrapper>
    </IndoreBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingTop: 58,
    paddingBottom: 130,
  },

  heroCard: {
    borderRadius: 28,
    padding: 22,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.25)",
    backgroundColor: "rgba(35,35,70,0.55)",
  },

  profileImage: {
    width: 138,
    height: 138,
    borderRadius: 69,
    borderWidth: 4,
    borderColor: "#ff4f9b",
  },

  emptyProfile: {
    width: 138,
    height: 138,
    borderRadius: 69,
    backgroundColor: "rgba(255,255,255,0.12)",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 3,
    borderColor: "#ff4f9b",
  },

  infoSection: {
    alignItems: "center",
    marginTop: 16,
  },

  name: {
    color: "#fff",
    fontSize: 28,
    fontWeight: "900",
  },

  age: {
    color: "#ff6baa",
  },

  badgeRow: {
    flexDirection: "row",
    gap: 9,
    marginTop: 12,
  },

  genderBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.13)",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.16)",
  },

  locationBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.13)",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.16)",
  },

  badgeText: {
    color: "#fff",
    fontWeight: "700",
    marginLeft: 5,
  },

  section: {
    marginTop: 20,
  },

  sectionTitle: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "900",
    marginBottom: 12,
  },

  verifyCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.12)",
    borderRadius: 21,
    padding: 17,
    borderWidth: 1,
    borderColor: "rgba(70,220,255,0.45)",
  },

  verifyTitle: {
    color: "#fff",
    fontSize: 17,
    fontWeight: "800",
  },

  verifySubtitle: {
    color: "#e1e1ec",
    fontSize: 12,
    lineHeight: 17,
    marginTop: 5,
  },

  glassCard: {
    backgroundColor: "rgba(255,255,255,0.11)",
    borderRadius: 21,
    padding: 18,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.18)",
  },

  bioText: {
    color: "#f2f2f7",
    lineHeight: 23,
    fontSize: 15,
  },

  galleryImage: {
    width: 120,
    height: 165,
    borderRadius: 19,
    marginRight: 11,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
  },

  actionBtn: {
    backgroundColor: "rgba(255,255,255,0.11)",
    borderRadius: 20,
    padding: 17,
    minHeight: 60,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 11,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.17)",
  },

  actionLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },

  actionText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "800",
  },

  supportText: {
    color: "#e5e3eb",
    fontSize: 11,
    lineHeight: 16,
    marginTop: -2,
    marginBottom: 12,
    marginLeft: 7,
  },

  logoutBtn: {
    backgroundColor: "#ff3f97",
    borderRadius: 21,
    padding: 18,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 10,
    marginTop: 5,
  },

  logoutText: {
    color: "#fff",
    fontWeight: "900",
    fontSize: 16,
  },

  deleteBtn: {
    backgroundColor: "#f04444",
    borderRadius: 21,
    padding: 17,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 10,
    marginTop: 9,
  },

  deleteText: {
    color: "#fff",
    fontWeight: "900",
    fontSize: 15,
  },

  viewerContainer: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.96)",
    justifyContent: "center",
    alignItems: "center",
  },

  fullImage: {
    width: "100%",
    height: "85%",
  },

  closeBtn: {
    position: "absolute",
    top: 60,
    right: 25,
    zIndex: 10,
  },
});


const iosStyles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#FFF8FC",
  },
  container: {
    paddingHorizontal: 20,
    paddingTop: 55,
    paddingBottom: 125,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 21,
  },
  brand: {
    color: "#E94F91",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 2.2,
    marginBottom: 4,
  },
  pageTitle: {
    color: "#302633",
    fontSize: 31,
    fontWeight: "900",
    letterSpacing: -0.7,
  },
  pageSubtitle: {
    color: "#928491",
    fontSize: 12,
    marginTop: 3,
  },
  headerEditButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    backgroundColor: "#FFFFFF",
    borderRadius: 15,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderWidth: 1,
    borderColor: "#F5DCE8",
  },
  headerEditText: {
    color: "#E94389",
    fontSize: 12,
    fontWeight: "800",
  },
  heroCard: {
    borderRadius: 27,
    padding: 19,
    marginBottom: 5,
    shadowColor: "#D83D87",
    shadowOffset: { width: 0, height: 9 },
    shadowOpacity: 0.2,
    shadowRadius: 17,
    elevation: 7,
  },
  heroTopRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  avatarWrap: {
    width: 88,
    height: 88,
    position: "relative",
  },
  avatar: {
    width: 84,
    height: 84,
    borderRadius: 42,
    borderWidth: 3,
    borderColor: "#FFFFFF",
  },
  avatarFallback: {
    width: 84,
    height: 84,
    borderRadius: 42,
    borderWidth: 3,
    borderColor: "#FFFFFF",
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  verifiedDot: {
    position: "absolute",
    right: 1,
    bottom: 2,
    width: 25,
    height: 25,
    borderRadius: 13,
    backgroundColor: "#24B982",
    borderWidth: 2,
    borderColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  heroInfo: {
    flex: 1,
    marginLeft: 14,
  },
  heroEyebrow: {
    color: "rgba(255,255,255,0.83)",
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 1.2,
  },
  heroName: {
    color: "#FFFFFF",
    fontSize: 22,
    fontWeight: "900",
    marginTop: 4,
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 5,
    gap: 4,
  },
  heroLocation: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
  },
  heroCaption: {
    color: "rgba(255,255,255,0.9)",
    fontSize: 9,
    lineHeight: 13,
    marginTop: 5,
  },
  heroDivider: {
    height: 1,
    backgroundColor: "rgba(255,255,255,0.24)",
    marginVertical: 15,
  },
  heroFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  heroFooterTextWrap: {
    flex: 1,
  },
  heroFooterTitle: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "900",
  },
  heroFooterSubtitle: {
    color: "rgba(255,255,255,0.84)",
    fontSize: 9,
    marginTop: 3,
  },
  heroEditButton: {
    backgroundColor: "#FFFFFF",
    borderRadius: 13,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  heroEditText: {
    color: "#E94389",
    fontSize: 10,
    fontWeight: "900",
  },
  section: {
    marginTop: 23,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  sectionTitle: {
    color: "#302633",
    fontSize: 18,
    fontWeight: "900",
    letterSpacing: -0.3,
  },
  sectionKicker: {
    color: "#B09BA9",
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 1.1,
  },
  quickRow: {
    flexDirection: "row",
    gap: 11,
  },
  quickCard: {
    flex: 1,
    minHeight: 133,
    padding: 13,
    borderRadius: 21,
    borderWidth: 1,
    borderColor: "#F3E5ED",
  },
  quickCardPink: {
    backgroundColor: "#FFFFFF",
  },
  quickCardPurple: {
    backgroundColor: "#FFFFFF",
  },
  quickIconPink: {
    width: 39,
    height: 39,
    borderRadius: 14,
    backgroundColor: "#FFF0F6",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 11,
  },
  quickIconPurple: {
    width: 39,
    height: 39,
    borderRadius: 14,
    backgroundColor: "#F3EEFF",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 11,
  },
  quickIconMint: {
    width: 43,
    height: 43,
    borderRadius: 15,
    backgroundColor: "#E9F8F4",
    alignItems: "center",
    justifyContent: "center",
  },
  quickTitle: {
    color: "#342936",
    fontSize: 13,
    fontWeight: "900",
  },
  quickSubtitle: {
    color: "#958795",
    fontSize: 9,
    lineHeight: 13,
    marginTop: 4,
  },
  quickArrow: {
    position: "absolute",
    right: 12,
    top: 13,
  },
  wideQuickCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#F3E5ED",
    borderRadius: 20,
    padding: 14,
    marginTop: 11,
    gap: 12,
    minHeight: 73,
  },
  wideQuickText: {
    flex: 1,
  },
  manageText: {
    color: "#E94F91",
    fontSize: 11,
    fontWeight: "900",
  },
  galleryImage: {
    width: 112,
    height: 142,
    borderRadius: 18,
    marginRight: 10,
    borderWidth: 1,
    borderColor: "#F1DDE7",
  },
  emptyPhotos: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 19,
    padding: 15,
    borderWidth: 1,
    borderColor: "#F3E5ED",
    gap: 12,
  },
  emptyPhotosIcon: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: "#FFF0F6",
    alignItems: "center",
    justifyContent: "center",
  },
  emptyPhotosText: {
    flex: 1,
  },
  whiteCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 21,
    padding: 17,
    borderWidth: 1,
    borderColor: "#F3E5ED",
  },
  aboutHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 11,
    gap: 9,
  },
  aboutIcon: {
    width: 30,
    height: 30,
    borderRadius: 11,
    backgroundColor: "#FFF0F6",
    alignItems: "center",
    justifyContent: "center",
  },
  aboutLabel: {
    color: "#A18E9D",
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 1.1,
    flex: 1,
  },
  bioText: {
    color: "#655866",
    fontSize: 12,
    lineHeight: 19,
  },
  listCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 19,
    padding: 13,
    borderWidth: 1,
    borderColor: "#F3E5ED",
    marginBottom: 10,
    gap: 11,
  },
  listIconPink: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: "#FFF0F6",
    alignItems: "center",
    justifyContent: "center",
  },
  listIconPurple: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: "#F3EEFF",
    alignItems: "center",
    justifyContent: "center",
  },
  listTextWrap: {
    flex: 1,
  },
  listTitle: {
    color: "#342936",
    fontSize: 12,
    fontWeight: "900",
  },
  listSubtitle: {
    color: "#958795",
    fontSize: 9,
    lineHeight: 13,
    marginTop: 3,
  },
  logoutButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
    backgroundColor: "#EF5596",
    borderRadius: 17,
    paddingVertical: 15,
    marginTop: 10,
  },
  logoutText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "900",
  },
  deleteButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    marginTop: 4,
  },
  deleteText: {
    color: "#D94F5B",
    fontSize: 11,
    fontWeight: "800",
  },
  footerText: {
    color: "#B5A5B1",
    fontSize: 8,
    fontWeight: "800",
    letterSpacing: 1,
    textAlign: "center",
    marginTop: 23,
  },
  viewerContainer: {
    flex: 1,
    backgroundColor: "rgba(20,12,22,0.97)",
    justifyContent: "center",
    alignItems: "center",
  },
  fullImage: {
    width: "100%",
    height: "85%",
  },
  closeBtn: {
    position: "absolute",
    top: 60,
    right: 25,
    zIndex: 10,
  },
});
