import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import {
    Modal,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";

type Props = {
  visible: boolean;
  onClose: () => void;
  onUpgrade: () => void;
  title: string;
  price: string;
  features: string[];
  icon: "king" | "queen";
};

export default function PremiumModal({
  visible,
  onClose,
  onUpgrade,
  title,
  price,
  features,
  icon,
}: Props) {
  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.card}>
          <LinearGradient
            colors={["#2b0a17", "#111111", "#000000"]}
            style={styles.header}
          >
            <Text style={styles.crown}>
              {icon === "king" ? "👑" : "👸"}
            </Text>

            <Text style={styles.title}>{title}</Text>

            <Text style={styles.price}>{price}</Text>
          </LinearGradient>

          <View style={styles.body}>
            {features.map((item, index) => (
              <View key={index} style={styles.row}>
                <Ionicons
                  name="checkmark-circle"
                  size={22}
                  color="#FFD700"
                />
                <Text style={styles.feature}>{item}</Text>
              </View>
            ))}

            <TouchableOpacity
              style={styles.upgradeBtn}
              onPress={onUpgrade}
            >
              <LinearGradient
                colors={["#ffb347", "#ff416c", "#ff2d95"]}
                style={styles.gradientBtn}
              >
                <Text style={styles.upgradeText}>
                  Upgrade Now
                </Text>
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity onPress={onClose}>
              <Text style={styles.cancel}>
                Not Now
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.75)",
    justifyContent: "flex-end",
  },

  card: {
    backgroundColor: "#111",
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    overflow: "hidden",
  },

  header: {
    alignItems: "center",
    paddingVertical: 30,
    paddingHorizontal: 20,
  },

  crown: {
    fontSize: 55,
    marginBottom: 8,
  },

  title: {
    color: "#fff",
    fontSize: 28,
    fontWeight: "800",
  },

  price: {
    color: "#FFD700",
    fontSize: 22,
    fontWeight: "700",
    marginTop: 10,
  },

  body: {
    padding: 25,
  },

  row: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 18,
  },

  feature: {
    color: "#fff",
    fontSize: 17,
    marginLeft: 12,
    flex: 1,
  },

  upgradeBtn: {
    marginTop: 25,
    borderRadius: 18,
    overflow: "hidden",
  },

  gradientBtn: {
    paddingVertical: 18,
    alignItems: "center",
  },

  upgradeText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "800",
  },

  cancel: {
    textAlign: "center",
    color: "#999",
    fontSize: 16,
    marginTop: 20,
    marginBottom: 10,
  },
});