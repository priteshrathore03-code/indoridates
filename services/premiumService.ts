import { doc, updateDoc } from "firebase/firestore";
import { db } from "../firebaseConfig";

export type PremiumPlan = "interest" | "creator";

export async function activatePremium(
  uid: string,
  plan: PremiumPlan,
) {
  if (!uid) {
    throw new Error("User UID missing");
  }

  const expiresAt =
    Date.now() + 30 * 24 * 60 * 60 * 1000;

  await updateDoc(doc(db, "users", uid), {
    premium: {
      active: true,
      plan,
      expiresAt,
    },
  });
}

export async function deactivatePremium(uid: string) {
  if (!uid) return;

  await updateDoc(doc(db, "users", uid), {
    premium: {
      active: false,
      plan: "free",
      expiresAt: null,
    },
  });
}