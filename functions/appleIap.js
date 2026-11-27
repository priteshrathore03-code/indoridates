/* global __dirname */
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const admin = require("firebase-admin");
const { onCall, HttpsError } = require("firebase-functions/v2/https");
const {
  Environment,
  SignedDataVerifier,
} = require("@apple/app-store-server-library");

const db = admin.firestore();

const BUNDLE_ID = "com.indoridates.app";
const APPLE_APP_ID = 6818077037;

const rootCertificates = [
  "AppleIncRootCertificate.cer",
  "AppleRootCA-G2.cer",
  "AppleRootCA-G3.cer",
].map((file) =>
  fs.readFileSync(path.join(__dirname, "apple-certificates", file))
);

const verifiers = [
  new SignedDataVerifier(
    rootCertificates,
    true,
    Environment.PRODUCTION,
    BUNDLE_ID,
    APPLE_APP_ID
  ),
  new SignedDataVerifier(
    rootCertificates,
    true,
    Environment.SANDBOX,
    BUNDLE_ID
  ),
];

async function verifyAppleJws(signedTransaction) {
  let lastError;

  for (const verifier of verifiers) {
    try {
      return await verifier.verifyAndDecodeTransaction(signedTransaction);
    } catch (error) {
      lastError = error;
    }
  }

  throw lastError || new Error("Apple transaction verification failed");
}

exports.getAppleAppAccountToken = onCall(async (request) => {
  if (!request.auth?.uid) {
    throw new HttpsError("unauthenticated", "Login required.");
  }

  const uid = request.auth.uid;
  const userRef = db.collection("users").doc(uid);

  const token = await db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(userRef);
    const existing = snapshot.get("appleIap.appAccountToken");

    if (existing) return existing;

    const newToken = crypto.randomUUID();

    transaction.set(
      userRef,
      {
        appleIap: {
          appAccountToken: newToken,
        },
      },
      { merge: true }
    );

    return newToken;
  });

  return { appAccountToken: token };
});

exports.verifyAppleSubscription = onCall(async (request) => {
  if (!request.auth?.uid) {
    throw new HttpsError("unauthenticated", "Login required.");
  }

  const uid = request.auth.uid;
  const signedTransaction = request.data?.signedTransaction;

  if (
    typeof signedTransaction !== "string" ||
    signedTransaction.length < 20
  ) {
    throw new HttpsError("invalid-argument", "Apple transaction data missing.");
  }

  let transactionInfo;

  try {
    transactionInfo = await verifyAppleJws(signedTransaction);
  } catch (error) {
    console.error("Apple JWS verification failed:", error);
    throw new HttpsError("permission-denied", "Apple transaction could not be verified.");
  }

  const allowedProducts = {
    interest_monthly: "interest",
    creator_monthly: "creator",
  };

  const plan = allowedProducts[transactionInfo.productId];

  if (
    transactionInfo.bundleId !== BUNDLE_ID ||
    !plan ||
    !transactionInfo.transactionId ||
    !transactionInfo.originalTransactionId
  ) {
    throw new HttpsError("permission-denied", "Apple transaction details are invalid.");
  }

  const userRef = db.collection("users").doc(uid);
  const originalRef = db.collection("appleIapSubscriptions")
    .doc(transactionInfo.originalTransactionId);

  const expiresAt = Number(transactionInfo.expiresDate || 0);
  const now = Date.now();

  if (
    !expiresAt ||
    expiresAt <= now ||
    transactionInfo.revocationDate
  ) {
    throw new HttpsError("failed-precondition", "Apple subscription is expired or revoked.");
  }

  await db.runTransaction(async (transaction) => {
    const [userSnapshot, originalSnapshot] = await Promise.all([
      transaction.get(userRef),
      transaction.get(originalRef),
    ]);

    const expectedToken = userSnapshot.get("appleIap.appAccountToken");

    if (
      !expectedToken ||
      transactionInfo.appAccountToken !== expectedToken
    ) {
      throw new HttpsError("permission-denied", "Apple account ownership could not be verified.");
    }

    const existingUid = originalSnapshot.get("uid");

    if (existingUid && existingUid !== uid) {
      throw new HttpsError("permission-denied", "This Apple subscription belongs to another account.");
    }

    transaction.set(
      originalRef,
      {
        uid,
        originalTransactionId: transactionInfo.originalTransactionId,
        latestTransactionId: transactionInfo.transactionId,
        productId: transactionInfo.productId,
        environment: transactionInfo.environment || null,
        expiresAt,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

    transaction.set(
      userRef,
      {
        premium: {
          active: true,
          plan,
          expiresAt,
          source: "apple",
          productId: transactionInfo.productId,
          originalTransactionId: transactionInfo.originalTransactionId,
        },
      },
      { merge: true }
    );
  });

  return {
    verified: true,
    plan,
    expiresAt,
  };
});

const { onRequest } = require("firebase-functions/v2/https");

exports.appleSubscriptionNotifications = onRequest(async (req, res) => {
  if (req.method !== "POST") {
    res.status(405).send("Method not allowed");
    return;
  }

  try {
    const signedPayload = req.body?.signedPayload;

    if (typeof signedPayload !== "string") {
      res.status(400).send("Missing signedPayload");
      return;
    }

    let notification;
    let lastError;

    for (const verifier of verifiers) {
      try {
        notification = await verifier.verifyAndDecodeNotification(signedPayload);
        break;
      } catch (error) {
        lastError = error;
      }
    }

    if (!notification) {
      throw lastError || new Error("Notification verification failed");
    }

    const notificationId = notification.notificationUUID;
    const notificationType = notification.notificationType;
    const signedDate = Number(notification.signedDate || 0);
    const signedTransaction = notification.data?.signedTransactionInfo;

    if (!notificationId || !signedTransaction) {
      res.status(200).send("Notification acknowledged");
      return;
    }

    const tx = await verifyAppleJws(signedTransaction);
    const originalId = tx.originalTransactionId;

    if (!originalId || tx.bundleId !== BUNDLE_ID) {
      throw new Error("Invalid notification transaction");
    }

    const subscriptionRef = db.collection("appleIapSubscriptions").doc(originalId);
    const eventRef = db.collection("appleIapNotifications").doc(notificationId);

    await db.runTransaction(async (transaction) => {
      const [eventSnapshot, subscriptionSnapshot] = await Promise.all([
        transaction.get(eventRef),
        transaction.get(subscriptionRef),
      ]);

      if (eventSnapshot.exists) return;

      if (!subscriptionSnapshot.exists) {
        throw new Error("Apple subscription owner not found; retry notification");
      }

      const uid = subscriptionSnapshot.get("uid");
      const userRef = db.collection("users").doc(uid);
      const userSnapshot = await transaction.get(userRef);

      const previousSignedDate = Number(
        subscriptionSnapshot.get("lastNotificationSignedDate") || 0
      );

      transaction.set(eventRef, {
        notificationType: notificationType || "UNKNOWN",
        originalTransactionId: originalId,
        processedAt: admin.firestore.FieldValue.serverTimestamp(),
      });

      if (signedDate && signedDate < previousSignedDate) return;

      const planByProduct = {
        interest_monthly: "interest",
        creator_monthly: "creator",
      };

      const plan = planByProduct[tx.productId];
      const expiresAt = Number(tx.expiresDate || 0);

      const shouldDeactivate =
        ["EXPIRED", "GRACE_PERIOD_EXPIRED", "REFUND", "REVOKE"].includes(notificationType) ||
        !!tx.revocationDate ||
        !expiresAt ||
        expiresAt <= Date.now();

      const currentPremium = userSnapshot.get("premium") || {};
      const ownsCurrentPremium =
        currentPremium.source === "apple" &&
        currentPremium.originalTransactionId === originalId;

      if (shouldDeactivate) {
        if (ownsCurrentPremium) {
          transaction.set(userRef, {
            premium: {
              active: false,
              plan: "free",
              expiresAt: null,
              source: "apple",
              originalTransactionId: originalId,
            },
          }, { merge: true });
        }
      } else if (plan) {
        transaction.set(userRef, {
          premium: {
            active: true,
            plan,
            expiresAt,
            source: "apple",
            productId: tx.productId,
            originalTransactionId: originalId,
          },
        }, { merge: true });
      }

      transaction.set(subscriptionRef, {
        latestTransactionId: tx.transactionId || null,
        productId: tx.productId || null,
        expiresAt: expiresAt || null,
        lastNotificationSignedDate: signedDate,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      }, { merge: true });
    });

    res.status(200).send("OK");
  } catch (error) {
    console.error("Apple notification processing failed:", error);
    res.status(500).send("Notification processing failed");
  }
});
