import { useRouter } from "expo-router";
import { Button, Text, View } from "react-native";

export default function GetStart() {
  const router = useRouter();

  return (
    <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
     <Text
  style={{
    fontSize: 42,
    fontWeight: "bold",
    color: "#111",
  }}
>
  TODO
</Text>

<Text
  style={{
    fontSize: 24,
    fontWeight: "700",
    marginTop: 10,
    textAlign: "center",
  }}
>
  Meet. Connect. Explore.
</Text>

<Text
  style={{
    fontSize: 15,
    color: "#666",
    textAlign: "center",
    marginTop: 14,
    paddingHorizontal: 30,
    lineHeight: 22,
  }}
>
  Discover genuine people, create exciting plans and build real connections across India.
</Text>
      <Button title="Get Started" onPress={() => router.push("/login")} />
    </View>
  );
}
