import { Platform } from "react-native";
import {
    fetchProducts,
    getAvailablePurchases,
    requestPurchase,
    type ProductSubscription,
} from "expo-iap";
import { getFunctions, httpsCallable } from "firebase/functions";
import app from "../firebaseConfig";

export const INTEREST_PRODUCT_ID = "interest_monthly";
export const CREATOR_PRODUCT_ID = "creator_monthly";

const functions = getFunctions(app);

const getAppleAppAccountToken = httpsCallable<
  void,
  { appAccountToken: string }
>(functions, "getAppleAppAccountToken");

export const verifyAppleSubscription = httpsCallable<
  { signedTransaction: string },
  { verified: boolean; plan: "interest" | "creator"; expiresAt: number }
>(functions, "verifyAppleSubscription");

export async function loadPremiumProducts(): Promise<
  ProductSubscription[]
> {
  const products = await fetchProducts({
    skus: [INTEREST_PRODUCT_ID, CREATOR_PRODUCT_ID],
    type: "subs",
  });

  return (products ?? []) as ProductSubscription[];
}

export async function buyPremium(
  product: ProductSubscription,
): Promise<void> {
  if (Platform.OS === "ios") {
    const tokenResult = await getAppleAppAccountToken();
    const appAccountToken = tokenResult.data.appAccountToken;

    if (!appAccountToken) {
      throw new Error("Unable to create Apple account token.");
    }

    await requestPurchase({
      request: {
        apple: {
          sku: product.id,
          appAccountToken,
        },
      },
      type: "subs",
    });
    return;
  }

  const offers = product.subscriptionOffers ?? [];
console.log("ðŸ”Ž IAP subscription offers:", product.id, JSON.stringify(offers, null, 2));

  const offer = offers.find(
    (item) => item.offerTokenAndroid
  );

  if (!offer?.offerTokenAndroid) {
    throw new Error(
      `No active Google Play subscription offer found for ${product.id}.`
    );
  }

  await requestPurchase({
    request: {
      google: {
        skus: [product.id],
        subscriptionOffers: [
          {
            sku: product.id,
            offerToken: offer.offerTokenAndroid,
          },
        ],
      },
    },
    type: "subs",
  });
}

export async function getExistingPremiumPurchases() {
  return await getAvailablePurchases();
}
