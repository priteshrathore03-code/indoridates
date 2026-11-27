import { useEffect } from "react";
import { useRouter } from "expo-router";

export default function IntentScreen() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/profile-photos");
  }, [router]);

  return null;
}
