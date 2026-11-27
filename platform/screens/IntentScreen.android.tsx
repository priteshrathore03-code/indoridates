import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useUserProfile } from "../../data/userProfile";
import FadeWrapper from "../../app/components/FadeWrapper";
import IndoreBackground from "../../app/components/IndoreBackground";

export default function Intent() {
  const router = useRouter();
  const { user, saveProfile } = useUserProfile();

  const [selected, setSelected] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (Platform.OS === "ios") router.replace("/profile-photos");
  }, [router]);

  if (!user) return null;

  const handleNext = async () => {
    if (!selected) {
      Alert.alert("Select an option", "Please choose why you are here.");
      return;
    }

    try {
      setLoading(true);

      await saveProfile({
        ...user,
        bio: selected,
      });

      router.push("/profile-photos");
    } catch (e) {
      console.log(e);
    } finally {
      setLoading(false);
    }
  };

  const options = [
    {
      key: "relationship",
      icon: "heart-outline" as const,
      iconColor: "#ff63a8",
      title: "Looking for a Relationship",
      subtitle: "I want something serious and long term.",
    },
    {
      key: "friends",
      icon: "people-outline" as const,
      iconColor: "#a66cff",
      title: "Just Friends",
      subtitle: "I'm here to make genuine friends.",
    },
    {
      key: "explore",
      icon: "chatbubble-ellipses-outline" as const,
      iconColor: "#42cfff",
      title: "Something Casual",
      subtitle: "I'm open to something fun and casual.",
    },
  ];

  return (
    <IndoreBackground>
      <FadeWrapper>
        <ScrollView showsVerticalScrollIndicator={true} contentContainerStyle={{ flexGrow: 1 }}>
          <View style={styles.screen}>
          <View style={styles.top}>
            <View style={styles.logoCircle}>
              <Ionicons name="heart" size={30} color="#ff4d8d" />
            </View>

            <Text style={styles.logo}>TODO</Text>

            <Text style={styles.tagline}>
              Real People â€¢ Real Connections
            </Text>

            <View style={styles.progress}>
              <View style={styles.doneDot}>
                <Ionicons name="checkmark" size={11} color="#fff" />
              </View>

              <View style={styles.activeLine} />

              <View style={styles.doneDot}>
                <Ionicons name="checkmark" size={11} color="#fff" />
              </View>

              <View style={styles.activeLine} />

              <View style={styles.activeDot}>
                <Text style={styles.dotText}>3</Text>
              </View>

              <View style={styles.progressLine} />

              <View style={styles.progressDot}>
                <Text style={styles.dotText}>4</Text>
              </View>

              <View style={styles.progressLine} />

              <View style={styles.progressDot}>
                <Text style={styles.dotText}>5</Text>
              </View>
            </View>
          </View>

          <View style={styles.card}>
            <View style={styles.iconCircle}>
              <Ionicons name="heart-outline" size={36} color="#fff" />
            </View>

            <Text style={styles.title}>
              Why You Are <Text style={styles.titlePink}>Here?</Text>
            </Text>

            <Text style={styles.subtitle}>
              Help us understand your intentions{"\n"}
              so we can find the best matches for you.
            </Text>

            <View>
              {options.map((option) => {
                const isSelected = selected === option.key;

                return (
                  <TouchableOpacity
                    key={option.key}
                    style={[
                      styles.option,
                      isSelected && styles.optionSelected,
                    ]}
                    onPress={() => setSelected(option.key)}
                    activeOpacity={0.85}
                  >
                    <View
                      style={[
                        styles.optionIcon,
                        { backgroundColor: `${option.iconColor}33` },
                      ]}
                    >
                      <Ionicons
                        name={option.icon}
                        size={27}
                        color={option.iconColor}
                      />
                    </View>

                    <View style={styles.optionTextBox}>
                      <Text style={styles.optionTitle}>
                        {option.title}
                      </Text>

                      <Text style={styles.optionSubtitle}>
                        {option.subtitle}
                      </Text>
                    </View>

                    <View
                      style={[
                        styles.radio,
                        isSelected && {
                          borderColor: option.iconColor,
                        },
                      ]}
                    >
                      {isSelected && (
                        <View
                          style={[
                            styles.radioInner,
                            { backgroundColor: option.iconColor },
                          ]}
                        />
                      )}
                    </View>
                  </TouchableOpacity>
                );
              })}

              <TouchableOpacity
                style={[
                  styles.option,
                  selected === "exploring" && styles.optionSelected,
                ]}
                onPress={() => setSelected("exploring")}
                activeOpacity={0.85}
              >
                <View
                  style={[
                    styles.optionIcon,
                    { backgroundColor: "rgba(166,108,255,0.20)" },
                  ]}
                >
                  <Ionicons name="star-outline" size={27} color="#a66cff" />
                </View>

                <View style={styles.optionTextBox}>
                  <Text style={styles.optionTitle}>Not Sure Yet</Text>
                  <Text style={styles.optionSubtitle}>
                    I'm just exploring for now.
                  </Text>
                </View>

                <View
                  style={[
                    styles.radio,
                    selected === "exploring" && {
                      borderColor: "#a66cff",
                    },
                  ]}
                >
                  {selected === "exploring" && (
                    <View
                      style={[
                        styles.radioInner,
                        { backgroundColor: "#a66cff" },
                      ]}
                    />
                  )}
                </View>
              </TouchableOpacity>
            </View>

            <View style={styles.safeBox}>
              <Ionicons
                name="shield-checkmark-outline"
                size={27}
                color="#ff63a8"
              />

              <View style={styles.safeTextBox}>
                <Text style={styles.safeTitle}>
                  Your choice is private and safe.
                </Text>

                <Text style={styles.safeText}>
                  We respect your privacy.
                </Text>
              </View>
            </View>
          </View>

          <TouchableOpacity
            style={[styles.nextButton, loading && styles.disabled]}
            onPress={handleNext}
            disabled={loading}
            activeOpacity={0.85}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Text style={styles.nextText}>Next</Text>
                <Ionicons
                  name="arrow-forward"
                  size={26}
                  color="#fff"
                />
              </>
            )}
          </TouchableOpacity>
        </View>
        </ScrollView>
      </FadeWrapper>
    </IndoreBackground>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 20,
    paddingVertical: 20,
  },

  top: {
    alignItems: "center",
    marginBottom: 16,
  },

  logoCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: "rgba(255,255,255,0.12)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.25)",
  },

  logo: {
    color: "#fff",
    fontSize: 31,
    fontWeight: "900",
    letterSpacing: 3,
    marginTop: 5,
  },

  tagline: {
    color: "#c9c9df",
    fontSize: 13,
    marginTop: 2,
  },

  progress: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 17,
  },

  doneDot: {
    width: 17,
    height: 17,
    borderRadius: 9,
    backgroundColor: "#ff4d8d",
    alignItems: "center",
    justifyContent: "center",
  },

  activeDot: {
    width: 17,
    height: 17,
    borderRadius: 9,
    backgroundColor: "#ff4d8d",
    borderWidth: 2,
    borderColor: "#ffb0cb",
    alignItems: "center",
    justifyContent: "center",
  },

  progressDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.3)",
    backgroundColor: "rgba(255,255,255,0.05)",
    alignItems: "center",
    justifyContent: "center",
  },

  dotText: {
    color: "#fff",
    fontSize: 8,
    fontWeight: "800",
  },

  activeLine: {
    width: 27,
    height: 2,
    backgroundColor: "#ff4d8d",
  },

  progressLine: {
    width: 27,
    height: 2,
    backgroundColor: "rgba(255,255,255,0.25)",
  },

  card: {
    backgroundColor: "rgba(30,35,80,0.58)",
    borderRadius: 28,
    padding: 21,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.25)",
  },

  iconCircle: {
    alignSelf: "center",
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: "rgba(180,45,220,0.75)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },

  title: {
    color: "#fff",
    fontSize: 29,
    fontWeight: "800",
    textAlign: "center",
  },

  titlePink: {
    color: "#ff65a2",
    fontWeight: "900",
  },

  subtitle: {
    color: "#d1d1e4",
    fontSize: 13,
    lineHeight: 20,
    textAlign: "center",
    marginTop: 6,
    marginBottom: 14,
  },

  option: {
    minHeight: 67,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.08)",
    borderRadius: 18,
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.13)",
    paddingHorizontal: 12,
    marginBottom: 9,
  },

  optionSelected: {
    borderColor: "#ff63a8",
    backgroundColor: "rgba(255,99,168,0.13)",
  },

  optionIcon: {
    width: 45,
    height: 45,
    borderRadius: 23,
    alignItems: "center",
    justifyContent: "center",
  },

  optionTextBox: {
    flex: 1,
    marginLeft: 11,
  },

  optionTitle: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "800",
  },

  optionSubtitle: {
    color: "#c0c1d8",
    fontSize: 10.5,
    marginTop: 3,
  },

  radio: {
    width: 21,
    height: 21,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.35)",
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 8,
  },

  radioInner: {
    width: 11,
    height: 11,
    borderRadius: 6,
  },

  safeBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.08)",
    borderRadius: 17,
    padding: 12,
    marginTop: 4,
  },

  safeTextBox: {
    flex: 1,
    marginLeft: 10,
  },

  safeTitle: {
    color: "#eeeefa",
    fontSize: 11.5,
    fontWeight: "700",
  },

  safeText: {
    color: "#b9bad0",
    fontSize: 10,
    marginTop: 3,
  },

  nextButton: {
    height: 59,
    borderRadius: 31,
    backgroundColor: "#ff2f8a",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 16,
    paddingHorizontal: 28,
  },

  nextText: {
    color: "#fff",
    fontSize: 19,
    fontWeight: "800",
    marginRight: 14,
  },

  disabled: {
    opacity: 0.7,
  },
});

