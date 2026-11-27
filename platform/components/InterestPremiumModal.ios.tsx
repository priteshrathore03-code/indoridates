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
  onInterest: () => void;
  onCreator: () => void;
  onRestore: () => void;
  gender: "male" | "female";
};

export default function InterestPremiumModal({
  visible,
  onClose,
  onInterest,
  onCreator,
  onRestore,
  gender,
}: Props) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.card}>
          <Text style={styles.heading}>
            Unlock Premium
          </Text>

          {/* Interest Pass */}

          <View style={styles.planCard}>
            <Text style={styles.icon}>ðŸ’Ž</Text>

            <Text style={styles.planTitle}>
              Interest Pass
            </Text>

            <Text style={styles.price}>
              â‚¹99 / Month
            </Text>

            <Row text="Unlimited Interests" />
            <Row text="Send Interest to Anyone" />

            <TouchableOpacity
              style={styles.interestBtn}
              onPress={onInterest}
            >
              <Text style={styles.btnText}>
                Buy Interest Pass
              </Text>
            </TouchableOpacity>
          </View>

          <>
    <Text style={styles.or}>
      OR
    </Text>

    <LinearGradient
      colors={["#FFCC70", "#FF7A18"]}
      style={styles.creatorCard}
    >
      <Text style={styles.best}>
        â­ BEST VALUE
      </Text>

      <Text style={styles.icon}>
        ðŸ‘‘
      </Text>

      <Text style={styles.planTitleDark}>
        Creator Pass
      </Text>

      <Text style={styles.priceDark}>
        â‚¹199 / Month
      </Text>

      <RowDark text="Unlimited Plans" />
      <RowDark text="Unlimited Interests" />
      <RowDark text="Premium Badge ðŸ‘‘" />
      <RowDark text="Top Profile Ranking" />

      <Text style={styles.saveText}>
        Save â‚¹38 every month compared to buying separately.
      </Text>

      <TouchableOpacity
        style={styles.creatorBtn}
        onPress={onCreator}
      >
        <Text style={styles.creatorBtnText}>
          Buy Creator Pass
        </Text>
      </TouchableOpacity>
    </LinearGradient>
  </>

          <TouchableOpacity onPress={onRestore}>
            <Text style={styles.cancel}>Restore Purchases</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={onClose}>
            <Text style={styles.cancel}>
              Not Now
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

function Row({ text }: { text: string }) {
  return (
    <View style={styles.row}>
      <Ionicons
        name="checkmark-circle"
        color="#FFD700"
        size={20}
      />
      <Text style={styles.rowText}>{text}</Text>
    </View>
  );
}

function RowDark({ text }: { text: string }) {
  return (
    <View style={styles.row}>
      <Ionicons
        name="checkmark-circle"
        color="#fff"
        size={20}
      />
      <Text style={styles.rowDark}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,.75)",
    justifyContent: "flex-end",
  },

  card: {
    backgroundColor: "#111",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 20,
  },

  heading: {
    color: "#fff",
    fontSize: 28,
    fontWeight: "800",
    textAlign: "center",
    marginBottom: 20,
  },

  planCard: {
    backgroundColor: "#1b1b1b",
    borderRadius: 18,
    padding: 18,
  },

  creatorCard: {
  borderRadius: 22,
  padding: 20,
  marginTop: 15,
  borderWidth: 3,
  borderColor: "#FFD700",
},

  best: {
    color: "#fff",
    fontWeight: "800",
    textAlign: "center",
    marginBottom: 8,
  },

  icon: {
    fontSize: 40,
    textAlign: "center",
  },

  planTitle: {
    color: "#fff",
    fontSize: 22,
    fontWeight: "700",
    textAlign: "center",
    marginTop: 5,
  },

  planTitleDark: {
    color: "#111",
    fontSize: 22,
    fontWeight: "800",
    textAlign: "center",
    marginTop: 5,
  },

  price: {
    color: "#FFD700",
    fontSize: 22,
    fontWeight: "800",
    textAlign: "center",
    marginVertical: 10,
  },

  priceDark: {
    color: "#111",
    fontSize: 22,
    fontWeight: "900",
    textAlign: "center",
    marginVertical: 10,
  },

  row: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 10,
  },

  rowText: {
    color: "#fff",
    marginLeft: 10,
    fontSize: 16,
  },

  rowDark: {
    color: "#111",
    marginLeft: 10,
    fontSize: 16,
    fontWeight: "600",
  },

  interestBtn: {
    backgroundColor: "#ff2d95",
    padding: 15,
    borderRadius: 14,
    marginTop: 18,
  },

  creatorBtn: {
    backgroundColor: "#111",
    padding: 15,
    borderRadius: 14,
    marginTop: 18,
  },

  btnText: {
    color: "#fff",
    textAlign: "center",
    fontWeight: "700",
    fontSize: 17,
  },

  creatorBtnText: {
    color: "#fff",
    textAlign: "center",
    fontWeight: "700",
    fontSize: 17,
  },

  or: {
    color: "#888",
    textAlign: "center",
    marginVertical: 15,
    fontWeight: "700",
  },

  cancel: {
    color: "#888",
    textAlign: "center",
    marginTop: 20,
    marginBottom: 5,
    fontSize: 16,
  },
  saveText: {
  color: "#111",
  fontWeight: "800",
  fontSize: 15,
  textAlign: "center",
  marginTop: 15,
},

lifetime: {
  color: "#222",
  fontSize: 13,
  textAlign: "center",
  marginTop: 5,
  fontWeight: "600",
},
});

