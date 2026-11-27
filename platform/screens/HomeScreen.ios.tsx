import { useEffect } from "react";
import { useRouter } from "expo-router";
import { ActivityIndicator, StyleSheet, View } from "react-native";

export default function HomeScreen() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/(tabs)/todo");
  }, [router]);

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color="#E94F91" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFF8FC",
    alignItems: "center",
    justifyContent: "center",
  },
});