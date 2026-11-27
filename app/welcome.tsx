import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import {
  Dimensions,
  ImageBackground,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

const { width, height } = Dimensions.get("window");

export default function Welcome() {
  const router = useRouter();

  return (
    <View style={styles.container}>
      <StatusBar hidden />

      <ImageBackground
        source={require("../assets/welcome-bg.png")}
        style={styles.background}
        resizeMode="cover"
      >
        {/* Real clickable button */}
        <View style={styles.buttonArea}>
          <TouchableOpacity activeOpacity={1} style={styles.button} onPress={() => router.replace("/login")} />
        </View>
      </ImageBackground>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000",
  },

  background: {
    width,
    height,
    flex: 1,
  },

  buttonArea: {
    position: "absolute",
    left: 0,
    right: 0,
    top: height * 0.535,
    alignItems: "center",
  },

  button: {
    width: width * 0.72,
    height: 58,
    borderRadius: 32,
    backgroundColor: "transparent",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",

    shadowColor: "transparent",
    shadowOffset: {
      width: 0,
      height: 8,
    },
    shadowOpacity: 0,
    shadowRadius: 14,
    elevation: 0,
  },

  buttonText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "800",
    letterSpacing: 1,
  },

  arrow: {
    color: "#fff",
    fontSize: 28,
    fontWeight: "400",
    marginLeft: 12,
    marginTop: -2,
  },
});
