import { useEffect } from "react";
import { useRouter } from "expo-router";

export default function LikesScreen() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/(tabs)/todo");
  }, [router]);

  return null;
}
