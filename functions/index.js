const { onDocumentCreated } = require("firebase-functions/v2/firestore");
const admin = require("firebase-admin");
const { Expo } = require("expo-server-sdk");

admin.initializeApp();

const db = admin.firestore();
const expo = new Expo();

exports.sendTodoNotification = onDocumentCreated(
  {
    document: "plans/{planId}",
    timeoutSeconds: 300, // Timeout badha kar 5 minute kar diya hai safe operations ke liye
    memory: "512MiB",
  },
  async (event) => {
    try {
      const plan = event.data?.data();

      if (!plan) return;

      const visibleTo = plan.visibleTo || "everyone";
      const hostUid = plan.createdBy;

      // Sirf unhi users ko retrieve karein jinke paas pushToken hai
      let usersQuery = db.collection("users").where("pushToken", "!=", null);

      switch (visibleTo) {
        case "male":
          usersQuery = usersQuery.where("gender", "==", "male");
          break;

        case "female":
          usersQuery = usersQuery.where("gender", "==", "female");
          break;

        case "verified":
          usersQuery = usersQuery.where("verification.status", "==", "verified");
          break;

        default:
          break;
      }

      const usersSnapshot = await usersQuery.get();

      if (usersSnapshot.empty) {
        console.log("No eligible users with push tokens found.");
        return;
      }

      const messages = [];
      const tokenToUidMap = {};

      usersSnapshot.forEach((doc) => {
        const user = doc.data();

        // Host khud ko notification na bheje
        if (doc.id === hostUid) return;

        // Token valid hai ya nahi check karein
        if (!user.pushToken || !Expo.isExpoPushToken(user.pushToken)) return;

        tokenToUidMap[user.pushToken] = doc.id;

        messages.push({
          to: user.pushToken,
          sound: "default",
          title: "New Plan Alert! 🔥",
          body: `${plan.createdByName || "Someone"} has posted a new plan.`,
          data: {
            type: "todo",
            planId: event.params.planId,
          },
        });
      });

      console.log(`Sending push to ${messages.length} device(s)...`);

      if (messages.length === 0) return;

      // Chunks me divide karein
      const chunks = expo.chunkPushNotifications(messages);

      // Chunks ko parallel execution me bhejein
      await Promise.all(
        chunks.map(async (chunk) => {
          try {
            const tickets = await expo.sendPushNotificationsAsync(chunk);

            // Invalid tokens cleanup
            const cleanupPromises = [];

            tickets.forEach((ticket, index) => {
              if (
                ticket.status === "error" &&
                ticket.details &&
                ticket.details.error === "DeviceNotRegistered"
              ) {
                const badToken = chunk[index].to;
                const uid = tokenToUidMap[badToken];

                if (uid) {
                  cleanupPromises.push(
                    db.collection("users").doc(uid).update({
                      pushToken: admin.firestore.FieldValue.delete(),
                    })
                  );
                }
              }
            });

            await Promise.all(cleanupPromises);
          } catch (err) {
            console.error("Chunk Send Error:", err);
          }
        })
      );

      console.log("✅ Notifications dispatched successfully.");
    } catch (err) {
      console.error("Cloud Function Error:", err);
    }
  }
);
Object.assign(exports, require('./appleIap'));
