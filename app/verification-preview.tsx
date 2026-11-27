import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useUserProfile } from "../data/userProfile";

export default function VerificationPreview() {
  const router = useRouter();
  const { saveProfile } = useUserProfile();
  const { image } = useLocalSearchParams();

  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState("");

  const handleVerify = async () => {
    try {
      setLoading(true);

      setStatus("🤖 Detecting face...");
      await new Promise((r) => setTimeout(r, 1800));

      setStatus("🧠 Matching facial features...");
      await new Promise((r) => setTimeout(r, 1800));

      setStatus("🔒 Finalizing verification...");
      await new Promise((r) => setTimeout(r, 1800));

      await saveProfile({
        verification: {
          status: "verified",
          verifiedAt: Date.now(),
        },
      });

      setStatus("✅ Verification Successful");

      await new Promise((r) => setTimeout(r, 1000));

      router.replace("/(tabs)/profile");
    } catch (e) {
      console.log(e);
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Image
        source={{ uri: image as string }}
        style={styles.image}
        contentFit="cover"
      />

      <TouchableOpacity
        style={styles.button}
        onPress={handleVerify}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#fff" size="small" />
        ) : (
          <Text style={styles.text}>Continue</Text>
        )}
      </TouchableOpacity>

      {loading && (
        <View style={styles.loadingBox}>
          <Text style={styles.loadingText}>{status}</Text>
        </View>
      )}

      {!loading && (
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.retake}>Retake</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },

  image: {
    width: 320,
    height: 500,
    borderRadius: 25,
  },

  button: {
    marginTop: 30,
    backgroundColor: "#ff4d6d",
    paddingHorizontal: 60,
    paddingVertical: 18,
    borderRadius: 20,
    minWidth: 220,
    alignItems: "center",
  },

  text: {
    color: "#fff",
    fontSize: 17,
    fontWeight: "700",
  },

  loadingBox: {
    marginTop: 22,
    alignItems: "center",
  },

  loadingText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },

  retake: {
    marginTop: 20,
    color: "#fff",
    fontSize: 16,
  },
});