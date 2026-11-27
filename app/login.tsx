import * as Crypto from "expo-crypto";
import * as AppleAuthentication from "expo-apple-authentication";
import { Ionicons } from "@expo/vector-icons";
import { GoogleSignin } from "@react-native-google-signin/google-signin";
import { useRouter } from "expo-router";
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  OAuthProvider,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithCredential,
  signInWithEmailAndPassword,
  signInWithPopup,
} from "firebase/auth";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ImageBackground,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { auth } from "../firebaseConfig";
import { registerForPushNotifications } from "../services/notificationService";

export default function Login() {
  const router = useRouter();

  useEffect(() => {
    if (Platform.OS !== "web") {
      GoogleSignin.configure({
        webClientId:
          "860588660053-p5rk7kth3hbavua92d5bog1pa87sdp7h.apps.googleusercontent.com",
        // For iOS, the webClientId above is used for authentication
	iosClientId:
    "860588660053-uju1gef2drr9tndtfgfj2hk3iid3tlft.apps.googleusercontent.com",
        // Ensure GoogleService-Info.plist is added to Xcode for native iOS features
      });
    }
  }, []);

  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleForgotPassword = async () => {
    if (!email.trim()) {
      Alert.alert("Enter your email first");
      return;
    }

    try {
      await sendPasswordResetEmail(auth, email.trim());

      Alert.alert(
        "Success",
        "Password reset link sent. Check Inbox, Spam, or Promotions.",
      );
    } catch (error: any) {
      Alert.alert("Error", error.message);
    }
  };

  const handleGoogleLogin = async () => {
    if (loading) return;

    try {
      setLoading(true);
      console.log("Starting Google Sign-In...");

      let userCredential;

      if (Platform.OS === "web") {
        // Web-based Google Sign-In using Firebase popup
        console.log("Using web-based Google authentication");
        const provider = new GoogleAuthProvider();
        userCredential = await signInWithPopup(auth, provider);
        console.log(
          "Web Google Sign-In successful:",
          userCredential.user.email,
        );
      } else {
        // Native (React Native) Google Sign-In
        console.log("Using native Google authentication");

        // Check if Google Play Services are available
        await GoogleSignin.hasPlayServices();

        console.log("Google Play Services available");

        // Sign in with Google
        const userInfo = await GoogleSignin.signIn();
        console.log(
          "Native Google Sign-In successful:",
          userInfo.data?.user?.email,
        );

        // Get ID token for Firebase authentication
        const idToken = userInfo.data?.idToken;
        if (!idToken) {
          throw new Error("No ID token received from Google Sign-In");
        }

        // Create Firebase credential
        const credential = GoogleAuthProvider.credential(idToken);
        console.log("Firebase credential created");

        // Sign in with Firebase using Google credential
        userCredential = await signInWithCredential(auth, credential);
        console.log(
          "Native Firebase authentication successful:",
          userCredential.user.email,
        );
      }

      // Register for push notifications
      await registerForPushNotifications(userCredential.user.uid);
      console.log("Push notifications registered");

      // Navigate to home screen
      router.replace("/");
    } catch (error: any) {
      console.error("Google Login Error:", error.message);
      Alert.alert(
        "Google Sign-In Error",
        error.message || "Failed to sign in with Google. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleAppleLogin = async () => {
    if (loading) return;

    try {
      setLoading(true);

      const rawNonce = Crypto.randomUUID();
      const hashedNonce = await Crypto.digestStringAsync(
        Crypto.CryptoDigestAlgorithm.SHA256,
        rawNonce,
      );

      const appleResult = await AppleAuthentication.signInAsync({
        requestedScopes: [
          AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
          AppleAuthentication.AppleAuthenticationScope.EMAIL,
        ],
        nonce: hashedNonce,
      });

      if (!appleResult.identityToken) {
        throw new Error("Apple Sign-In did not return an identity token.");
      }

      const provider = new OAuthProvider("apple.com");
      const credential = provider.credential({
        idToken: appleResult.identityToken,
        rawNonce,
      });

      const userCredential = await signInWithCredential(auth, credential);
      await registerForPushNotifications(userCredential.user.uid);
      router.replace("/");
    } catch (error: any) {
      if (error?.code !== "ERR_REQUEST_CANCELED") {
        console.error("Apple Login Error:", error?.message);
        Alert.alert(
          "Apple Sign-In Error",
          error?.message || "Failed to sign in with Apple. Please try again.",
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const handleAuth = async () => {
    if (loading) return;

    if (!email.trim() || !password.trim()) {
      Alert.alert("Error", "Enter email and password");
      return;
    }

    if (isRegister && password.trim() !== confirmPassword.trim()) {
      Alert.alert("Error", "Passwords do not match");
      return;
    }

    try {
      setLoading(true);

      if (isRegister) {
        const userCredential = await createUserWithEmailAndPassword(
          auth,
          email.trim(),
          password.trim(),
        );

        await sendEmailVerification(userCredential.user);

        Alert.alert(
          "Verify Email",
          "Verification email sent. Please check Inbox, Spam, or Promotions folder before login.",
        );

        return;
      } else {
        const userCredential = await signInWithEmailAndPassword(
          auth,
          email.trim(),
          password.trim(),
        );

        // if (!userCredential.user.emailVerified) {
        //   Alert.alert(
        //     "Email Not Verified",
        //     "Please verify your email before login.",
        //   );
        //   return;
        // }

        await registerForPushNotifications(userCredential.user.uid);

        router.replace("/");
      }
    } catch (error: any) {
      Alert.alert("Auth Error", error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <ImageBackground
        source={require("../assets/indore-bg.png")}
        style={styles.background}
        imageStyle={styles.image}
        resizeMode="cover"
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.overlay}
        >
          <View style={styles.content}>

            <View style={styles.brandSection}>
              <Text style={styles.logo}>TODO</Text>
              <Text style={styles.brandTagline}>Meet. Connect. Explore.</Text>
            </View>

            <View style={styles.card}>
              <View style={styles.iconCircle}>
                <Ionicons
                  name={isRegister ? "person-add-outline" : "person-outline"}
                  size={28}
                  color="#ff1654"
                />
              </View>

              <Text style={styles.title}>
                {isRegister ? "Create Account" : "Welcome Back"}
              </Text>

              <Text style={styles.description}>
                {isRegister
                  ? "Join TODO and start exploring"
                  : "Sign in to continue your journey"}
              </Text>

              <View style={styles.inputWrapper}>
                <Ionicons name="mail-outline" size={20} color="#777" />
                <TextInput
                  placeholder="Email"
                  placeholderTextColor="#999"
                  style={styles.input}
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  keyboardType="email-address"
                />
              </View>

              <View style={styles.inputWrapper}>
                <Ionicons name="lock-closed-outline" size={20} color="#777" />

                <TextInput
                  placeholder="Password"
                  placeholderTextColor="#999"
                  style={styles.input}
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                />

                <Pressable onPress={() => setShowPassword(!showPassword)}>
                  <Ionicons
                    name={showPassword ? "eye-off-outline" : "eye-outline"}
                    size={21}
                    color="#777"
                  />
                </Pressable>
              </View>


              {isRegister && (
                <View style={styles.inputWrapper}>
                  <Ionicons name="lock-closed-outline" size={20} color="#777" />
                  <TextInput
                    placeholder="Confirm Password"
                    placeholderTextColor="#999"
                    style={styles.input}
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    secureTextEntry={!showPassword}
                  />
                </View>
              )}

              <TouchableOpacity
                style={styles.button}
                onPress={handleAuth}
                disabled={loading}
                activeOpacity={0.85}
              >
                {loading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <>
                    <Text style={styles.buttonText}>
                      {isRegister ? "Register" : "Login"}
                    </Text>
                    <Ionicons name="arrow-forward" size={20} color="#fff" />
                  </>
                )}
              </TouchableOpacity>

              {Platform.OS === "ios" && !isRegister && (
                <AppleAuthentication.AppleAuthenticationButton
                  buttonType={AppleAuthentication.AppleAuthenticationButtonType.SIGN_IN}
                  buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
                  cornerRadius={15}
                  style={{ width: "100%", height: 52, marginBottom: 12 }}
                  onPress={handleAppleLogin}
                />
              )}

              <TouchableOpacity
                style={styles.googleButton}
                onPress={handleGoogleLogin}
                disabled={loading}
                activeOpacity={0.85}
              >
                {loading ? (
                  <ActivityIndicator color="#333" />
                ) : (
                  <>
                    <View style={styles.googleIcon}>
                      <Text style={styles.googleG}>G</Text>
                    </View>
                    <Text style={styles.googleText}>
                      Continue with Google
                    </Text>
                  </>
                )}
              </TouchableOpacity>

              {!isRegister && (
                <TouchableOpacity onPress={handleForgotPassword}>
                  <Text style={styles.forgotText}>Forgot Password?</Text>
                </TouchableOpacity>
              )}

              <Text style={styles.noteText}>
                Check Inbox / Spam / Promotions for email
              </Text>

              <TouchableOpacity onPress={() => setIsRegister(!isRegister)}>
                <Text style={styles.switchText}>
                  {isRegister
                    ? "Already have an account? Login"
                    : "New user? Create account"}
                </Text>
              </TouchableOpacity>
            </View>

          </View>
        </KeyboardAvoidingView>
      </ImageBackground>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  background: {
    flex: 1,
  },

  image: {
    width: "100%",
    height: "100%",
  },

  overlay: {
    flex: 1,
    backgroundColor: "rgba(255,255,255,0.18)",
  },

  content: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 20,
  },

  brandSection: {
    alignItems: "center",
    marginBottom: 18,
  },

  logo: {
    fontSize: 38,
    fontWeight: "900",
    color: "#ff1654",
    letterSpacing: 3,
    textShadowColor: "rgba(255,255,255,0.8)",
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 5,
  },

  brandTagline: {
    marginTop: 3,
    fontSize: 14,
    fontWeight: "700",
    color: "#3f3151",
    letterSpacing: 0.8,
  },

  card: {
    backgroundColor: "rgba(255,255,255,0.90)",
    padding: 24,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.95)",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.18,
    shadowRadius: 25,
    elevation: 10,
  },

  iconCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: "#ffe5ed",
    alignSelf: "center",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },

  title: {
    fontSize: 27,
    fontWeight: "800",
    textAlign: "center",
    color: "#2f2438",
    marginBottom: 5,
  },

  description: {
    textAlign: "center",
    color: "#777",
    fontSize: 13,
    marginBottom: 20,
  },

  inputWrapper: {
    height: 54,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#e4dfe5",
    borderRadius: 15,
    backgroundColor: "#fff",
    paddingHorizontal: 15,
    marginBottom: 13,
  },

  input: {
    flex: 1,
    color: "#333",
    fontSize: 15,
    marginLeft: 10,
  },

  button: {
    height: 54,
    backgroundColor: "#ff1654",
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 9,
    marginTop: 3,
    marginBottom: 12,
    shadowColor: "#ff1654",
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 5,
  },

  googleButton: {
    height: 54,
    backgroundColor: "#fff",
    borderRadius: 15,
    borderWidth: 1,
    borderColor: "#e2e2e2",
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    marginBottom: 15,
  },

  googleIcon: {
    width: 24,
    height: 24,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 8,
  },

  googleG: {
    fontSize: 21,
    fontWeight: "800",
    color: "#4285F4",
  },

  googleText: {
    color: "#333",
    fontSize: 15,
    fontWeight: "600",
  },

  buttonText: {
    color: "#fff",
    fontWeight: "800",
    fontSize: 16,
  },

  forgotText: {
    textAlign: "center",
    color: "#ff1654",
    fontWeight: "700",
    fontSize: 14,
    marginBottom: 13,
  },

  noteText: {
    textAlign: "center",
    color: "#999",
    fontSize: 11,
    marginBottom: 13,
  },

  switchText: {
    textAlign: "center",
    color: "#ff1654",
    fontWeight: "700",
    fontSize: 14,
  },
});
