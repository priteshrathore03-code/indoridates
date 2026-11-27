import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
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
import { useUserProfile } from "../data/userProfile";
import FadeWrapper from "./components/FadeWrapper";
import IndoreBackground from "./components/IndoreBackground";

export default function ProfileMore() {
  const router = useRouter();
  const { user, saveProfile } = useUserProfile();

  const [age, setAge] = useState("");
  const [gender, setGender] = useState<"male" | "female" | null>(null);
  const [loading, setLoading] = useState(false);

  if (!user) return null;

  const handleNext = async () => {
    if (!age || !gender) return;

    if (Number(age) < 18) {
      Alert.alert("Age Restriction", "Age must be 18+");
      return;
    }

    try {
      setLoading(true);

      await saveProfile({
        ...user,
        age: Number(age),
        gender,
      });

      router.push(Platform.OS === "ios" ? "/profile-photos" : "/intent");
    } catch (e) {
      console.log(e);
    } finally {
      setLoading(false);
    }
  };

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
              Real People • Real Connections
            </Text>

            <View style={styles.progress}>
              <View style={styles.doneDot}>
                <Ionicons name="checkmark" size={11} color="#fff" />
              </View>
              <View style={styles.activeLine} />
              <View style={styles.activeDot}>
                <Text style={styles.dotText}>2</Text>
              </View>
              <View style={styles.progressLine} />
              <View style={styles.progressDot}>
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
              <Ionicons
                name="calendar-outline"
                size={34}
                color="#fff"
              />
            </View>

            <Text style={styles.title}>
              How Old <Text style={styles.titlePink}>Are You?</Text>
            </Text>

            <Text style={styles.subtitle}>
              Just a little info to get started.
            </Text>

            <View style={styles.ageInput}>
              <Ionicons
                name="calendar-outline"
                size={22}
                color="#d9d9ee"
              />

              <TextInput
                placeholder="Enter your age"
                placeholderTextColor="#b9bad0"
                keyboardType="numeric"
                value={age}
                onChangeText={(t) =>
                  setAge(t.replace(/[^0-9]/g, ""))
                }
                style={styles.input}
                maxLength={2}
              />

              <Ionicons
                name="chevron-down"
                size={22}
                color="#fff"
              />
            </View>

            <Text style={styles.genderTitle}>Select Your Gender</Text>

            <Text style={styles.genderSubtitle}>
              This helps us personalize your experience.
            </Text>

            <View style={styles.genderRow}>
              <TouchableOpacity
                style={[
                  styles.genderCard,
                  gender === "male" && styles.maleSelected,
                ]}
                onPress={() => setGender("male")}
                activeOpacity={0.85}
              >
                <Ionicons
                  name="male"
                  size={50}
                  color="#42cfff"
                />

                <Text style={styles.genderText}>Male</Text>

                <View
                  style={[
                    styles.radio,
                    gender === "male" && styles.radioSelectedBlue,
                  ]}
                >
                  {gender === "male" && (
                    <View style={styles.radioInnerBlue} />
                  )}
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.genderCard,
                  gender === "female" && styles.femaleSelected,
                ]}
                onPress={() => setGender("female")}
                activeOpacity={0.85}
              >
                <Ionicons
                  name="female"
                  size={50}
                  color="#ff63b0"
                />

                <Text style={styles.genderText}>Female</Text>

                <View
                  style={[
                    styles.radio,
                    gender === "female" && styles.radioSelectedPink,
                  ]}
                >
                  {gender === "female" && (
                    <View style={styles.radioInnerPink} />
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
                  Your information is safe with us.
                </Text>
                <Text style={styles.safeText}>
                  We will never share it with anyone.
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
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 20,
    paddingVertical: 20,
  },

  top: {
    alignItems: "center",
    marginBottom: 17,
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
    padding: 22,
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
    marginBottom: 13,
  },

  title: {
    color: "#fff",
    fontSize: 30,
    fontWeight: "800",
    textAlign: "center",
  },

  titlePink: {
    color: "#ff65a2",
    fontWeight: "900",
  },

  subtitle: {
    color: "#d1d1e4",
    fontSize: 14,
    lineHeight: 21,
    textAlign: "center",
    marginTop: 7,
    marginBottom: 17,
  },

  ageInput: {
    height: 57,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.11)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.24)",
  },

  input: {
    flex: 1,
    color: "#fff",
    fontSize: 16,
    marginLeft: 12,
  },

  genderTitle: {
    color: "#fff",
    fontSize: 19,
    fontWeight: "800",
    marginTop: 19,
  },

  genderSubtitle: {
    color: "#bfc0d7",
    fontSize: 13,
    marginTop: 3,
    marginBottom: 11,
  },

  genderRow: {
    flexDirection: "row",
    gap: 12,
  },

  genderCard: {
    flex: 1,
    height: 145,
    borderRadius: 21,
    backgroundColor: "rgba(255,255,255,0.09)",
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.16)",
    alignItems: "center",
    justifyContent: "center",
  },

  maleSelected: {
    borderColor: "#42cfff",
    backgroundColor: "rgba(66,207,255,0.13)",
  },

  femaleSelected: {
    borderColor: "#ff63b0",
    backgroundColor: "rgba(255,99,176,0.13)",
  },

  genderText: {
    color: "#fff",
    fontSize: 17,
    fontWeight: "800",
    marginTop: 4,
  },

  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.35)",
    marginTop: 8,
    alignItems: "center",
    justifyContent: "center",
  },

  radioSelectedBlue: {
    borderColor: "#42cfff",
  },

  radioSelectedPink: {
    borderColor: "#ff63b0",
  },

  radioInnerBlue: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#42cfff",
  },

  radioInnerPink: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#ff63b0",
  },

  safeBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.08)",
    borderRadius: 17,
    padding: 13,
    marginTop: 13,
  },

  safeTextBox: {
    flex: 1,
    marginLeft: 10,
  },

  safeTitle: {
    color: "#eeeefa",
    fontSize: 12,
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
    marginTop: 17,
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
