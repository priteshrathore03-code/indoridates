import { Feather, Ionicons } from "@expo/vector-icons";
import { useIAP } from "expo-iap";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { sendPersonalNotification } from "../../services/notificationService";
import InterestPremiumModal from "../../platform/components/InterestPremiumModal";

import { createChatRoom } from "../../data/chatStore";
import {
  acceptGroupEventRequests,
  addPlan,
  deletePlan,
  listenPlans,
  PlanType,
  updatePlan,
} from "../../data/planStore";

import Slider from "@react-native-community/slider";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { useUserProfile } from "../../data/userProfile";
import { auth, db } from "../../firebaseConfig";
import { buyPremium, CREATOR_PRODUCT_ID, INTEREST_PRODUCT_ID, verifyAppleSubscription, getExistingPremiumPurchases } from "../../services/premiumBilling";
import { activatePremium } from "../../services/premiumService";
import FadeWrapper from "../components/FadeWrapper";
import IndoreBackground from "../components/IndoreBackground";
export default function Todo() {
  const router = useRouter();
  const { templateTitle, templateBrief } = useLocalSearchParams<{
    templateTitle?: string;
    templateBrief?: string;
  }>();
  const { user } = useUserProfile();
  const {
    connected,
    subscriptions,
    fetchProducts,
    finishTransaction,
  } = useIAP({
    onPurchaseSuccess: async (purchase) => {
      try {
        console.log("? Purchase success:", purchase.productId);

        if (purchase.purchaseState !== "purchased") {
          console.log("? Purchase not completed:", purchase.purchaseState);
          return;
        }

        const uid = user?.uid;
        if (!uid) {
          console.log("? User UID missing after purchase");
          return;
        }

        let plan: "interest" | "creator" | null = null;

        if (purchase.productId === INTEREST_PRODUCT_ID) {
          plan = "interest";
        } else if (purchase.productId === CREATOR_PRODUCT_ID) {
          plan = "creator";
        }

        if (!plan) {
          console.log("? Unknown premium product:", purchase.productId);
          return;
        }

        if (Platform.OS === "ios") {
          const signedTransaction = purchase.purchaseToken;

          if (typeof signedTransaction !== "string" || !signedTransaction) {
            throw new Error("Apple signed transaction data is missing.");
          }

          const verification = await verifyAppleSubscription({
            signedTransaction,
          });

          if (!verification.data.verified) {
            throw new Error("Apple transaction verification failed.");
          }
        } else {
          await activatePremium(uid, plan);
        }

        await finishTransaction({
          purchase,
          isConsumable: false,
        });

        console.log("? Premium activated:", plan);
        Alert.alert("Payment Successful", "Premium has been activated.");
      } catch (error) {
        console.log("? Purchase processing error:", error);
        Alert.alert("Payment Error", "Payment completed but premium activation failed. Please contact support.");
      }
    },
    onPurchaseError: (error) => {
      console.log("? Purchase error:", error);
      Alert.alert("Payment Error", error.message || "Unable to complete payment.");
    },
  });
  const handleRestorePurchases = async () => {
    if (Platform.OS !== "ios") return;

    if (!user?.uid) {
      Alert.alert("Login Required", "Please log in before restoring purchases.");
      return;
    }

    try {
      const purchases = await getExistingPremiumPurchases();
      let restored = false;

      for (const purchase of purchases ?? []) {
        if (
          purchase.productId !== INTEREST_PRODUCT_ID &&
          purchase.productId !== CREATOR_PRODUCT_ID
        ) continue;

        const signedTransaction = purchase.purchaseToken;
        if (typeof signedTransaction !== "string" || !signedTransaction) continue;

        try {
          const result = await verifyAppleSubscription({ signedTransaction });
          if (result.data.verified) restored = true;
        } catch (purchaseError) {
          console.log("Individual purchase restore skipped:", purchaseError);
          continue;
        }
      }

      if (restored) {
        setShowInterestPremium(false);
        Alert.alert("Purchases Restored", "Your Premium subscription has been restored.");
      } else {
        Alert.alert("No Active Subscription", "No active Premium subscription was found for your Apple account.");
      }
    } catch (error) {
      console.log("Restore purchases error:", error);
      Alert.alert("Restore Error", "Unable to restore purchases. Please try again.");
    }
  };
  const [showPremium, setShowPremium] = useState(false);
  const [showInterestPremium, setShowInterestPremium] = useState(false);
  const [premiumType, setPremiumType] = useState<"creator" | "interest">(
  "creator"
);
  const [plans, setPlans] = useState<PlanType[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [showRadius, setShowRadius] = useState(false);
  const [radius, setRadius] = useState(250);
  const [title, setTitle] = useState("");
  const [time, setTime] = useState("");
  const [brief, setBrief] = useState("");
  const [planKind, setPlanKind] = useState<"individual" | "group">("individual");
  const [visibleTo, setVisibleTo] = useState<
  "male" | "female" | "everyone" | "verified">(Platform.OS === "ios" ? "everyone" : "male");
  const [expandedPlans, setExpandedPlans] = useState<string[]>([]);
  const [loadingPlanId, setLoadingPlanId] = useState<string | null>(null);
  const [selectedGroupRequests, setSelectedGroupRequests] = useState<Record<string, string[]>>({});
  const [activePlanTab, setActivePlanTab] = useState<"individual" | "group">("individual");
  useEffect(() => {
    if (!templateTitle || !user?.uid) return;

    if (Platform.OS === "ios" ? user.premium?.plan !== "creator" : user.gender === "male" && user.premium?.plan !== "creator") {
      setShowInterestPremium(true);
      return;
    }

    setTitle(String(templateTitle));
    setBrief(String(templateBrief || ""));
    setShowForm(true);
  }, [templateTitle, templateBrief, user?.uid, user?.gender, user?.premium?.plan]);

  const hasActivePlan = plans.some((p) => p.createdBy === user?.uid);
  useEffect(() => {
    if (!connected) return;

    fetchProducts({
      skus: ["interest_monthly", "creator_monthly"],
      type: "subs",
    }).catch((error) => {
      console.log("? Premium products error:", error);
    });
  }, [connected]);

  useEffect(() => {
    const unsubscribe = listenPlans(async (data) => {
      const now = Date.now();

      const validPlans = data.filter((plan) => {
        const expired = now - plan.createdAt > 24 * 60 * 60 * 1000;

        if (expired && plan.id) {
          deletePlan(plan.id);
          return false;
        }

        return true;
      });

      validPlans.forEach((plan) => {
        // 1. Host ki photo prefetch karo
        if (plan.createdByPhoto && plan.createdByPhoto.startsWith("http")) {
          Image.prefetch(plan.createdByPhoto).catch(() => {});
        }
        // 2. Agar koi request aayi hai toh un users ki photos bhi pehle se hi load kar lo
        if (plan.requests && Array.isArray(plan.requests)) {
          plan.requests.forEach((req) => {
            if (req.photo && req.photo.startsWith("http")) {
              Image.prefetch(req.photo).catch(() => {});
            }
          });
        }
      });

      setPlans(validPlans);
    });

    return () => unsubscribe();
  }, []);
  useEffect(() => {
    const loadRadius = async () => {
      if (!user?.uid) return;

      const snap = await getDoc(doc(db, "users", user.uid));

      if (!snap.exists()) return;

      const data = snap.data();

      setRadius(data.searchRadius ?? 250);
    };

    loadRadius();
  }, [user?.uid]);
  const getDistanceKm = (
    lat1: number,
    lon1: number,
    lat2: number,
    lon2: number,
  ) => {
    const R = 6371;

    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;

    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);

    return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
  };
  if (!user) return null;

  const visiblePlans = plans.filter((plan) => {
    const isMyPlan = plan.createdBy === user.uid;

    // Female host always sees her own plan
    if (isMyPlan) {
      return true;
    }

    // Closed plans hide
    if (plan.status !== "open") {
      return false;
    }

    // Old plans without visibleTo
    if (!plan.visibleTo) {
      return true;
    }
    // Distance Filter
    if (plan.latitude && plan.longitude && user.latitude && user.longitude) {
      const distance = getDistanceKm(
        user.latitude,
        user.longitude,
        plan.latitude,
        plan.longitude,
      );

      if (distance > radius) {
        return false;
      }
    }
    // iOS shows legacy gender-restricted plans to everyone.
    if (Platform.OS === "ios" && (plan.visibleTo === "male" || plan.visibleTo === "female")) return true;

    // Plan visible to everyone
    if (plan.visibleTo === "everyone") {
      return true;
    }

    // Male users
    if (user.gender === "male" && plan.visibleTo === "male") {
      return true;
    }

    // Female users
    if (user.gender === "female" && plan.visibleTo === "female") {
      return true;
    }
    // Verified users only
// Verified users only
if (plan.visibleTo === "verified") {
  return user.verification?.status === "verified";
}
    return false;
  });

  const displayedPlans = visiblePlans.filter((plan) =>
    activePlanTab === "group"
      ? plan.planType === "group"
      : plan.planType !== "group"
  );

  const handleCreate = async () => {
    if (!title || !time || !brief) {
      Alert.alert("Error", "Please fill all fields");
      return;
    }

    await addPlan({
      title,
      time,
      brief,
      planType: planKind,
      ...(planKind === "group" ? { maxParticipants: 6 } : {}),
      acceptedMembers: [],

      createdBy: user.uid,
      createdByGender: user.gender === "male" ? "male" : "female",
      createdByName: user.name || "User",
      createdByPhoto: user.photos?.[0] || "",
      latitude: user.latitude,
      longitude: user.longitude,

      createdAt: Date.now(),
      requests: [],
      accepted: "",
      status: "open",
      visibleTo,
    });


    setTitle("");
    setTime("");
    setBrief("");
    setPlanKind("individual");
    setShowForm(false);
  };

  const handleDelete = async (planId: string) => {
    Alert.alert("Delete Plan", "Are you sure you want to cancel this plan?", [
      { text: "No" },
      { text: "Yes", onPress: () => deletePlan(planId) },
    ]);
  };

  const handleInterested = async (plan: PlanType) => {
   if (Platform.OS === "ios") {
  if (user.premium?.plan !== "interest" && user.premium?.plan !== "creator") {
    setShowInterestPremium(true);
    return;
  }
} else {
  // Original Android eligibility preserved.
  if (user.gender === "male") {
    if (user.premium?.plan !== "interest" && user.premium?.plan !== "creator") {
      setShowInterestPremium(true);
      return;
    }
  }

  let hostGender = plan.createdByGender;
  if (!hostGender && plan.createdBy) {
    const hostSnap = await getDoc(doc(db, "profiles", plan.createdBy));
    if (hostSnap.exists()) {
      const hostData = hostSnap.data();
      if (hostData.gender === "male" || hostData.gender === "female") {
        hostGender = hostData.gender;
      }
    }
  }

  if (user.gender === "female" && hostGender !== "male" && !user.premium?.active) {
    setShowInterestPremium(true);
    return;
  }
}
    if (!plan.id) return;

    if (plan.requests.some((r) => r.uid === user.uid)) {
      Alert.alert("Already Sent", "You have already requested to join.");
      return;
    }

    await updatePlan(plan.id, {
      requests: [
        ...plan.requests,
        {
          uid: user.uid,
          name: user.name || "User",
          photo: user.photos?.[0] || "",
        },
      ],
    });

    await sendPersonalNotification(
      plan.createdBy,
      "New Interest! ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚ÂÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¤ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¯ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¸ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â",
      `${user.name} is interested in your plan!`,
    );

    Alert.alert("Success", "Interest sent to the host!");
  };

  const toggleGroupRequest = (planId: string, requestId: string, maxSelectable: number) => {
    setSelectedGroupRequests((previous) => {
      const current = previous[planId] || [];
      if (current.includes(requestId)) {
        return { ...previous, [planId]: current.filter((id) => id !== requestId) };
      }
      if (current.length >= maxSelectable) {
        Alert.alert('Group capacity reached', 'You can select only ' + maxSelectable + ' more member(s).');
        return previous;
      }
      return { ...previous, [planId]: [...current, requestId] };
    });
  };

  const handleAcceptSelectedGroup = async (plan: PlanType) => {
    if (!plan.id || plan.planType !== 'group') return;
    const selectedIds = selectedGroupRequests[plan.id] || [];
    const selectedMembers = (plan.requests || []).filter((member) => selectedIds.includes(member.uid));
    if (selectedMembers.length === 0) {
      Alert.alert('Select members', 'Select at least one interested member.');
      return;
    }
    try {
      const result = await acceptGroupEventRequests(plan.id, selectedMembers);
      for (const member of result.acceptedMembers) {
        try {
          await sendPersonalNotification(member.uid, 'Group Event Accepted!', 'You have been accepted for ' + plan.title + '. Open Messages to join the group chat.');
        } catch (notificationError) {
          console.log('Group acceptance notification error:', notificationError);
        }
      }
      setSelectedGroupRequests((previous) => {
        const next = { ...previous };
        delete next[plan.id!];
        return next;
      });
      Alert.alert('Members Accepted!', result.isFull
        ? 'The group has reached 6 members. The event listing is now closed and the group chat is ready.'
        : result.acceptedMembers.length + ' member(s) accepted. Group chat is ready.');
      router.replace('/(tabs)/chat');
    } catch (error) {
      console.log('Group acceptance error:', error);
      Alert.alert('Unable to accept members', error instanceof Error ? error.message : 'Please try again.');
    }
  };

  const handleAccept = async (plan: PlanType, reqUid: string) => {
    if (!plan.id) return;

    await createChatRoom(plan.createdBy, reqUid);

    await sendPersonalNotification(
      reqUid,
      "Plan Accepted! ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã¢â‚¬Â¦ÃƒÂ¢Ã¢â€šÂ¬Ã…â€œÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â¦",
      `${user.name} accepted your request. Let's chat!`,
    );

    const otherUsers = plan.requests.filter((r) => r.uid !== reqUid);

    for (const otherUser of otherUsers) {
      await sendPersonalNotification(
        otherUser.uid,
        "Plan Closed ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚ÂÃƒÆ’Ã¢â‚¬Â¦ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢",
        "This plan has already been accepted by someone else.",
      );
    }

    await deletePlan(plan.id);

    Alert.alert("Accepted!", "Chat room created. Heading to messages...");
    router.replace("/(tabs)/chat");
  };

  return (
    <IndoreBackground>
      <FadeWrapper>
        <InterestPremiumModal
  visible={showInterestPremium}
  gender={user.gender as "male" | "female"}
  onClose={() => setShowInterestPremium(false)}
  onRestore={handleRestorePurchases}
  onInterest={async () => {
    try {
      const product = subscriptions.find((p) => p.id === INTEREST_PRODUCT_ID);
      if (!product) {
        Alert.alert("Error", "Interest Pass is currently unavailable.");
        return;
      }
      await buyPremium(product);
      setShowInterestPremium(false);
    } catch (error) {
      console.log("Interest purchase error:", error);
      Alert.alert("Payment Error", "Unable to start Interest Pass purchase.");
    }
  }}
  onCreator={async () => {
    try {
      const product = subscriptions.find((p) => p.id === CREATOR_PRODUCT_ID);
      if (!product) {
        Alert.alert("Error", "Creator Pass is currently unavailable.");
        return;
      }
      await buyPremium(product);
      setShowInterestPremium(false);
    } catch (error) {
      console.log("Creator purchase error:", error);
      Alert.alert("Payment Error", "Unable to start Creator Pass purchase.");
    }
  }}
/>

        <SafeAreaView style={{ flex: 1 }}>
          <ScrollView
            removeClippedSubviews={true}
            showsVerticalScrollIndicator={false}
            style={styles.container}
            contentContainerStyle={{ paddingBottom: 120 }}
          >
            <View
              style={{
                flexDirection: "row",
                backgroundColor: "rgba(255,255,255,0.10)",
                borderRadius: 16,
                padding: 5,
                marginHorizontal: 15,
                marginTop: 12,
                marginBottom: 18,
                gap: 6,
              }}
            >
              <TouchableOpacity
                onPress={() => setActivePlanTab("individual")}
                style={{
                  flex: 1,
                  paddingVertical: 13,
                  borderRadius: 12,
                  alignItems: "center",
                  backgroundColor: activePlanTab === "individual" ? "#E75091" : "transparent",
                }}
              >
                <Ionicons
                  name="calendar-outline"
                  size={19}
                  color="#FFFFFF"
                />
                <Text style={{ color: "#FFFFFF", fontWeight: "800", fontSize: 13, marginTop: 4 }}>
                  Individual Plans
                </Text>
                <Text style={{ color: "#FFFFFF", fontSize: 10, marginTop: 2, opacity: 0.85 }}>
                  {visiblePlans.filter((plan) => plan.planType !== "group").length} plans
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setActivePlanTab("group")}
                style={{
                  flex: 1,
                  paddingVertical: 13,
                  borderRadius: 12,
                  alignItems: "center",
                  backgroundColor: activePlanTab === "group" ? "#E87928" : "transparent",
                }}
              >
                <Ionicons
                  name="people-outline"
                  size={19}
                  color="#FFFFFF"
                />
                <Text style={{ color: "#FFFFFF", fontWeight: "800", fontSize: 13, marginTop: 4 }}>
                  Group Events
                </Text>
                <Text style={{ color: "#FFFFFF", fontSize: 10, marginTop: 2, opacity: 0.85 }}>
                  {visiblePlans.filter((plan) => plan.planType === "group").length} events
                </Text>
              </TouchableOpacity>
            </View>

            {displayedPlans.length === 0 && (
              <View style={styles.emptyContainer}>
                <Feather
                  name="calendar"
                  size={70}
                  color="rgba(255,255,255,0.5)"
                />

                <Text style={styles.emptyTitle}>
                  {activePlanTab === "group" ? "No Group Events Yet" : "No Individual Plans Yet"}
                </Text>
              </View>
            )}
            {displayedPlans.map((plan) => {
              const creator = {
                name: plan.createdByName,
                photos: [plan.createdByPhoto],
              };
              const isMyPlan = plan.createdBy === user.uid;

              return (
                <View key={plan.id} style={styles.card}>
                  <View style={styles.cardHeader}>
                    <TouchableOpacity
                      style={styles.profileRow}
                      onPress={() => router.push(`/user/${plan.createdBy}`)}
                    >
                      <Image
                        source={{
                          uri:
                            creator?.photos?.[0] ||
                            "https://via.placeholder.com/150",
                        }}
                        style={styles.profileImage}
                        contentFit="cover"
                        cachePolicy="memory-disk"
                        priority="high"
                        transition={50}
                      />
                      <View>
                        <Text style={styles.name}>
                          {creator?.name || "Loading..."}
                        </Text>
                        <Text style={styles.timeText}>{plan.time}</Text>
                      </View>
                    </TouchableOpacity>

                    {isMyPlan && (
                      <TouchableOpacity onPress={() => handleDelete(plan.id!)}>
                        <Feather name="trash-2" size={20} color="#ff416c" />
                      </TouchableOpacity>
                    )}
                  </View>

                  <Text style={styles.title}>{plan.title}</Text>
                  <Text style={styles.brief}>{plan.brief}</Text>

                  {!isMyPlan && (
                    <TouchableOpacity
                      style={[
                        styles.interestBtn,
                        plan.requests.some((r) => r.uid === user.uid) && {
                          opacity: 0.6,
                        },
                      ]}
                      onPress={() => handleInterested(plan)}
                      disabled={plan.requests.some((r) => r.uid === user.uid)}
                    >
                      <Text style={styles.btnText}>
                        {plan.requests.some((r) => r.uid === user.uid)
                          ? "Request Sent"
                          : "Interested"}
                      </Text>
                    </TouchableOpacity>
                  )}

                  {isMyPlan && plan.requests.length > 0 && (
                    <View style={styles.requestSection}>
                      <TouchableOpacity
                        onPress={() => {
                          if (expandedPlans.includes(plan.id!)) {
                            setExpandedPlans((prev) =>
                              prev.filter((id) => id !== plan.id),
                            );
                            return;
                          }

                          setLoadingPlanId(plan.id!);

                          setTimeout(() => {
                            setExpandedPlans((prev) => [...prev, plan.id!]);
                            setLoadingPlanId(null);
                          }, 300);
                        }}
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          justifyContent: "space-between",
                          marginBottom: 12,
                        }}
                      >
                        <Text style={styles.requestCount}>
                          Interests ({plan.requests.length})
                        </Text>

                        {loadingPlanId === plan.id ? (
                          <ActivityIndicator size="small" color="#FFD700" />
                        ) : (
                          <Ionicons
                            name={
                              expandedPlans.includes(plan.id!)
                                ? "chevron-up"
                                : "chevron-down"
                            }
                            size={20}
                            color="#FFD700"
                          />
                        )}
                      </TouchableOpacity>

                      {expandedPlans.includes(plan.id!) &&
                        plan.requests.map((reqUser) => {
                          const isAcceptedMember = (plan.acceptedMembers || []).some(
                            (member) => member.uid === reqUser.uid
                          );
                          const isSelectedMember = (selectedGroupRequests[plan.id!] || []).includes(reqUser.uid);
                          const remainingGroupSlots = Math.max(
                            0,
                            (plan.maxParticipants || 6) - 1 - (plan.acceptedMembers || []).length
                          );

                          return (
                            <View key={reqUser.uid} style={styles.reqUserRow}>
                              <TouchableOpacity
                                style={styles.reqInfo}
                                onPress={() =>
                                  router.push(`/user/${reqUser.uid}`)
                                }
                              >
                                <Image
                                  source={{
                                    uri:
                                      reqUser.photo ||
                                      "https://via.placeholder.com/150",
                                  }}
                                  style={styles.reqAvatar}
                                  contentFit="cover"
                                  cachePolicy="memory-disk"
                                  transition={100}
                                />
                                <Text style={styles.reqName}>
                                  {reqUser.name}
                                </Text>
                              </TouchableOpacity>

                              {plan.planType === "group" ? (
                                <TouchableOpacity
                                  style={[
                                    styles.smallAcceptBtn,
                                    isSelectedMember && { backgroundColor: "#e87928" },
                                    isAcceptedMember && { backgroundColor: "#15966b", opacity: 0.7 },
                                  ]}
                                  disabled={
                                    isAcceptedMember ||
                                    (remainingGroupSlots === 0 && !isSelectedMember)
                                  }
                                  onPress={() =>
                                    toggleGroupRequest(
                                      plan.id!,
                                      reqUser.uid,
                                      remainingGroupSlots,
                                    )
                                  }
                                >
                                  <Text style={styles.smallBtnText}>
                                    {isAcceptedMember
                                      ? "Accepted"
                                      : isSelectedMember
                                        ? "Selected ?"
                                        : "Select"}
                                  </Text>
                                </TouchableOpacity>
                              ) : (
                                <TouchableOpacity
                                  style={styles.smallAcceptBtn}
                                  onPress={() => handleAccept(plan, reqUser.uid)}
                                >
                                  <Text style={styles.smallBtnText}>Accept</Text>
                                </TouchableOpacity>
                              )}
                            </View>
                          );
                        })}

                      {plan.planType === "group" && (
                        <View style={{ marginTop: 12 }}>
                          <Text style={[styles.requestCount, { marginBottom: 10 }]}>
                            Accepted: {(plan.acceptedMembers || []).length}/5 members
                            {"  "}?{"  "}Group total: 6 including you
                          </Text>

                          <TouchableOpacity
                            style={[
                              styles.interestBtn,
                              {
                                backgroundColor: "#e87928",
                                opacity: (selectedGroupRequests[plan.id!] || []).length === 0 ? 0.5 : 1,
                              },
                            ]}
                            disabled={(selectedGroupRequests[plan.id!] || []).length === 0}
                            onPress={() => handleAcceptSelectedGroup(plan)}
                          >
                            <Text style={styles.btnText}>
                              Accept Selected ({(selectedGroupRequests[plan.id!] || []).length})
                            </Text>
                          </TouchableOpacity>
                        </View>
                      )}
                    </View>
                  )}
                </View>
              );
            })}
          </ScrollView>
          {showRadius && (
            <View style={styles.overlay}>
              <View style={styles.radiusCard}>
                <Text style={styles.formTitle}>Search Distance</Text>

                <Text
                  style={{
                    color: "#FFD700",
                    fontSize: 22,
                    fontWeight: "bold",
                    textAlign: "center",
                    marginBottom: 20,
                  }}
                >
                  {radius} km
                </Text>

                <Slider
                  minimumValue={20}
                  maximumValue={250}
                  step={5}
                  value={radius}
                  minimumTrackTintColor="#ff2d95"
                  maximumTrackTintColor="#666"
                  thumbTintColor="#fff"
                  onValueChange={(value) => setRadius(value)}
                />

                <TouchableOpacity
                  onPress={async () => {
                    const uid = auth.currentUser?.uid;

                    if (!uid) return;

                    await updateDoc(doc(db, "users", uid), {
                      searchRadius: radius,
                    });

                    setShowRadius(false);
                  }}
                >
                  <LinearGradient
                    colors={["#ffb347", "#ff416c", "#ff2d95"]}
                    style={styles.saveBtn}
                  >
                    <Text style={styles.saveText}>Save</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            </View>
          )}
          {showForm && (
            <View style={styles.overlay}>
              <View style={styles.formCard}>
                <Text style={styles.formTitle}>Post a Plan</Text>

                <Text style={styles.requestCount}>Choose plan type</Text>
                <View style={{ flexDirection: "row", gap: 10, marginBottom: 15 }}>
                  <TouchableOpacity
                    style={[
                      styles.interestBtn,
                      { flex: 1 },
                      planKind === "individual" && { backgroundColor: "#3b82f6" },
                    ]}
                    onPress={() => setPlanKind("individual")}
                  >
                    <Text style={styles.btnText}>Individual Plan</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.interestBtn,
                      { flex: 1 },
                      planKind === "group" && { backgroundColor: "#e87928" },
                    ]}
                    onPress={() => setPlanKind("group")}
                  >
                    <Text style={styles.btnText}>Group Event</Text>
                  </TouchableOpacity>
                </View>

                {planKind === "group" && (
                  <Text style={[styles.requestCount, { marginBottom: 15 }]}>
                    Maximum 6 members: you + 5 accepted people.
                  </Text>
                )}

                <View style={styles.inputBox}>
                  <Feather name="edit-2" size={18} color="#fff" />
                  <TextInput
                    placeholder="Where to? (e.g. Starbucks)"
                    placeholderTextColor="#ddd"
                    style={styles.input}
                    value={title}
                    onChangeText={setTitle}
                  />
                </View>

                <View style={styles.inputBox}>
                  <Feather name="clock" size={18} color="#fff" />
                  <TextInput
                    placeholder="What time? (e.g. 7:00 PM)"
                    placeholderTextColor="#ddd"
                    style={styles.input}
                    value={time}
                    onChangeText={setTime}
                  />
                </View>

                <View style={styles.inputBox}>
                  <Feather name="file-text" size={18} color="#fff" />
                  <TextInput
                    placeholder="Short description..."
                    placeholderTextColor="#ddd"
                    style={styles.input}
                    value={brief}
                    onChangeText={setBrief}
                  />
                </View>
                <Text style={styles.requestCount}>Who can see this plan?</Text>

                <View style={{ marginBottom: 15 }}>
                  {Platform.OS !== "ios" && (
                    <>
                  <TouchableOpacity
                    style={[
                      styles.interestBtn,
                      visibleTo === "male" && {
                        backgroundColor: "#3b82f6",
                      },
                    ]}
                    onPress={() => setVisibleTo("male")}
                  >
                    <Text style={styles.btnText}>{"\u{1F466} Only Boys"}</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.interestBtn,
                      visibleTo === "female" && {
                        backgroundColor: "#ec4899",
                      },
                    ]}
                    onPress={() => setVisibleTo("female")}
                  >
                    <Text style={styles.btnText}>{"\u{1F467} Only Girls"}</Text>
                  </TouchableOpacity>

                    </>
                  )}
                  <TouchableOpacity
                    style={[
                      styles.interestBtn,
                      visibleTo === "everyone" && {
                        backgroundColor: "#10b981",
                      },
                    ]}
                    onPress={() => setVisibleTo("everyone")}
                  >
                    <Text style={styles.btnText}>{"\u{1F30D} Everyone"}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
  style={[
    styles.interestBtn,
    visibleTo === "verified" && {
      backgroundColor: "#f59e0b",
    },
  ]}
  onPress={() => setVisibleTo("verified")}
>
  <Text style={styles.btnText}>{"\u{2705} Verified Users Only"}</Text>
</TouchableOpacity>
                </View>
                <TouchableOpacity onPress={handleCreate}>
                  <LinearGradient
                    colors={["#ffb347", "#ff416c", "#ff2d95"]}
                    style={styles.saveBtn}
                  >
                    <Text style={styles.saveText}>Post Now</Text>
                  </LinearGradient>
                </TouchableOpacity>

                <TouchableOpacity onPress={() => setShowForm(false)}>
                  <Text style={styles.cancel}>Cancel</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
          <TouchableOpacity
            style={styles.radiusBtnContainer}
            onPress={() => setShowRadius(true)}
          >
            <LinearGradient
              colors={["#3b82f6", "#2563eb"]}
              style={styles.radiusBtn}
            >
              <Ionicons
                name="location"
                size={18}
                color="#fff"
                style={{ marginRight: 6 }}
              />
              <Text style={styles.radiusText}>{radius} km</Text>
            </LinearGradient>
          </TouchableOpacity>
          {!showForm && !hasActivePlan && (
            <TouchableOpacity
              onPress={() => {
  if (
    Platform.OS === "ios"
      ? user.premium?.plan !== "creator"
      : user.gender === "male" && user.premium?.plan !== "creator"
  ) {
    setShowInterestPremium(true);
    return;
  }

  setShowForm(true);
}}
              style={styles.createBtnContainer}
            >
              <LinearGradient
                colors={["#ffb347", "#ff416c", "#ff2d95"]}
                style={styles.createBtn}
              >
                <>
                  <Ionicons
                    name="add"
                    size={22}
                    color="#fff"
                    style={{ marginRight: 6 }}
                  />
                  <Text style={styles.createText}>New Plan</Text>
                </>
              </LinearGradient>
            </TouchableOpacity>
          )}
        </SafeAreaView>
      </FadeWrapper>
    </IndoreBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  card: {
    backgroundColor: "rgba(0,0,0,0.85)",
    padding: 16,
    borderRadius: 20,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: "rgba(255,215,0,0.2)",
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 12,
  },
  profileRow: { flexDirection: "row", alignItems: "center" },
  profileImage: {
    width: 50,
    height: 50,
    borderRadius: 25,
    marginRight: 12,
    borderWidth: 2,
    borderColor: "#FFD700",
  },
  name: { color: "#FFD700", fontWeight: "bold", fontSize: 16 },
  timeText: { color: "#aaa", fontSize: 12 },
  title: { color: "white", fontSize: 19, fontWeight: "bold", marginBottom: 5 },
  brief: { color: "#ccc", fontSize: 14, lineHeight: 20 },
  interestBtn: {
    backgroundColor: "#ff2d95",
    padding: 12,
    borderRadius: 12,
    marginTop: 15,
    alignItems: "center",
  },
  btnText: { color: "white", fontWeight: "bold" },
  requestSection: {
    marginTop: 20,
    borderTopWidth: 1,
    borderTopColor: "#333",
    paddingTop: 15,
  },
  requestCount: {
    color: "#FFD700",
    fontSize: 14,
    fontWeight: "bold",
    marginBottom: 10,
  },
  reqUserRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "rgba(255,255,255,0.05)",
    padding: 10,
    borderRadius: 12,
    marginBottom: 8,
  },
  reqInfo: { flexDirection: "row", alignItems: "center", flex: 1 },
  reqAvatar: { width: 35, height: 35, borderRadius: 17.5, marginRight: 10 },
  reqName: { color: "white", fontWeight: "600" },
  smallAcceptBtn: {
    backgroundColor: "#3b82f6",
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 8,
  },
  smallBtnText: { color: "white", fontWeight: "bold", fontSize: 12 },
  overlay: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    top: 0,
    backgroundColor: "rgba(0,0,0,0.8)",
    justifyContent: "center",
    padding: 20,
  },
  formCard: {
    width: "100%",
    backgroundColor: "#1a1a1a",
    borderRadius: 25,
    padding: 25,
    borderWidth: 1,
    borderColor: "#333",
  },
  radiusCard: {
    width: "100%",
    backgroundColor: "#1a1a1a",
    borderRadius: 25,
    padding: 25,
    borderWidth: 1,
    borderColor: "#333",
  },
  formTitle: {
    fontSize: 26,
    color: "white",
    textAlign: "center",
    marginBottom: 25,
    fontWeight: "bold",
  },
  inputBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.1)",
    paddingHorizontal: 15,
    paddingVertical: 12,
    borderRadius: 15,
    marginBottom: 15,
  },
  input: { flex: 1, color: "white", fontSize: 16, marginLeft: 10 },
  saveBtn: {
    paddingVertical: 16,
    borderRadius: 15,
    alignItems: "center",
    marginTop: 10,
  },
  saveText: { color: "white", fontWeight: "bold", fontSize: 18 },
  cancel: { textAlign: "center", color: "#888", marginTop: 15, fontSize: 16 },
  radiusBtnContainer: {
    position: "absolute",
    bottom: 160,
    right: 20,
  },

  radiusBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    height: 48,
    paddingHorizontal: 18,
    borderRadius: 24,
    elevation: 8,
  },

  radiusText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 15,
  },
  createBtnContainer: {
    position: "absolute",
    bottom: 95,
    right: 20,
  },
  createBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    height: 56,
    paddingHorizontal: 22,
    borderRadius: 28,
    elevation: 8,
  },

  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 180,
  },

  emptyTitle: {
    color: "#fff",
    fontSize: 24,
    fontWeight: "bold",
    marginTop: 18,
  },
  createText: { color: "white", fontWeight: "bold", fontSize: 18 },
});




