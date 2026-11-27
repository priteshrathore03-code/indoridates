import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { signOut } from "firebase/auth";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  ScrollView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { auth } from "../firebaseConfig";
import { useUserProfile } from "../data/userProfile";
import FadeWrapper from "./components/FadeWrapper";
import IndoreBackground from "./components/IndoreBackground";

export default function ProfileCompletion() {
  const router = useRouter();
  const { saveProfile } = useUserProfile();

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [loading, setLoading] = useState(false);

  const handleNext = async () => {
    if (loading) return;

    if (!firstName.trim() || !lastName.trim()) {
      Alert.alert("Error", "Enter both names");
      return;
    }

    try {
      setLoading(true);

      await saveProfile({
        name: `${firstName.trim()} ${lastName.trim()}`,
      });

      router.push("/profile-more");
    } catch (error) {
      console.log("SAVE ERROR:", error);
      Alert.alert("Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      router.replace("/welcome");
    } catch (error: any) {
      Alert.alert("Logout Error", error.message);
    }
  };

  return (
    <IndoreBackground>
      <FadeWrapper>
        <KeyboardAvoidingView
          style={styles.screen}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          <View style={styles.top}>
            <View style={styles.logoCircle}>
              <Ionicons name="heart" size={30} color="#ff4d8d" />
            </View>

            <Text style={styles.logo}>TODO</Text>
            <Text style={styles.tagline}>Real People • Real Connections</Text>

            <View style={styles.progress}>
              <View style={styles.progressActive} />
              <View style={styles.progressLine} />
              <View style={styles.progressDot} />
              <View style={styles.progressLine} />
              <View style={styles.progressDot} />
              <View style={styles.progressLine} />
              <View style={styles.progressDot} />
              <View style={styles.progressLine} />
              <View style={styles.progressDot} />
            </View>
          </View>

          <View style={styles.card}>
            <View style={styles.iconCircle}>
              <Ionicons name="person-outline" size={34} color="#fff" />
            </View>

            <Text style={styles.title}>What's Your</Text>
            <Text style={styles.titlePink}>Name?</Text>

            <Text style={styles.subtitle}>
              Let's get started! Enter your name{"\n"}
              so we can personalize your experience.
            </Text>

            <View style={styles.inputWrapper}>
              <Ionicons name="person-outline" size={21} color="#d9d9ee" />
              <TextInput
                placeholder="First Name"
                placeholderTextColor="#b9bad0"
                value={firstName}
                onChangeText={setFirstName}
                style={styles.input}
                autoCapitalize="words"
              />
            </View>

            <View style={styles.inputWrapper}>
              <Ionicons name="person-outline" size={21} color="#d9d9ee" />
              <TextInput
                placeholder="Last Name"
                placeholderTextColor="#b9bad0"
                value={lastName}
                onChangeText={setLastName}
                style={styles.input}
                autoCapitalize="words"
              />
            </View>

            <View style={styles.safeBox}>
              <Ionicons name="shield-checkmark-outline" size={25} color="#ff75a8" />
              <View style={styles.safeTextBox}>
                <Text style={styles.safeTitle}>Your information is safe with us.</Text>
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
                <Ionicons name="arrow-forward" size={25} color="#fff" />
              </>
            )}
          </TouchableOpacity>

          <TouchableOpacity onPress={handleLogout} style={styles.logout}>
            <Text style={styles.logoutText}>Logout</Text>
          </TouchableOpacity>
          </ScrollView>
        </KeyboardAvoidingView>
      </FadeWrapper>
    </IndoreBackground>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    justifyContent: "flex-start",
    paddingHorizontal: 14,
    paddingVertical: 6,
  },

  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    paddingVertical: 8,
  },

  top: {
    alignItems: "center",
    marginBottom: 10,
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
    fontSize: 26,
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
    marginTop: 10,
  },

  progressActive: {
    width: 17,
    height: 17,
    borderRadius: 9,
    backgroundColor: "#ff4d8d",
    borderWidth: 2,
    borderColor: "#ffb0cb",
  },

  progressDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.3)",
    backgroundColor: "rgba(255,255,255,0.05)",
  },

  progressLine: {
    width: 27,
    height: 2,
    backgroundColor: "rgba(255,255,255,0.25)",
  },

  card: {
    backgroundColor: "rgba(30,35,80,0.58)",
    borderRadius: 28,
    padding: 16,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.25)",
  },

  iconCircle: {
    alignSelf: "center",
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: "rgba(255,60,145,0.7)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },

  title: {
    color: "#fff",
    fontSize: 26,
    fontWeight: "800",
    textAlign: "center",
  },

  titlePink: {
    color: "#ff65a2",
    fontSize: 29,
    fontWeight: "900",
    textAlign: "center",
    marginBottom: 8,
  },

  subtitle: {
    color: "#d1d1e4",
    fontSize: 15,
    lineHeight: 22,
    textAlign: "center",
    marginBottom: 8,
  },

  inputWrapper: {
    height: 49,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 17,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.11)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.24)",
    marginBottom: 8,
  },

  input: {
    flex: 1,
    color: "#fff",
    fontSize: 16,
    marginLeft: 12,
  },

  safeBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.08)",
    borderRadius: 17,
    padding: 10,
    marginTop: 5,
  },

  safeTextBox: {
    flex: 1,
    marginLeft: 11,
  },

  safeTitle: {
    color: "#eeeefa",
    fontSize: 13,
    fontWeight: "700",
  },

  safeText: {
    color: "#b9bad0",
    fontSize: 11,
    marginTop: 3,
  },

  nextButton: {
    height: 52,
    borderRadius: 31,
    backgroundColor: "#ff2f8a",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 10,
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

  logout: {
    alignSelf: "center",
    marginTop: 10,
    padding: 6,
  },

  logoutText: {
    color: "rgba(255,255,255,0.65)",
    fontSize: 12,
  },
});
