import { useLocalSearchParams, useRouter } from "expo-router";
import { addDoc, collection, serverTimestamp, doc, getDoc, updateDoc } from "firebase/firestore";
import { Alert, Image, StyleSheet, Text, TouchableOpacity } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { auth, db } from "../firebaseConfig";
import { uploadImage } from "../services/mediaService";
import { sendPersonalNotification } from "../services/notificationService";

export default function ImagePreview() {
  const router = useRouter();

  const { mediaUri, roomId, mediaType } = useLocalSearchParams<{
    mediaUri: string;
    roomId: string;
    mediaType: "image" | "video";
  }>();
  const sendMedia = async () => {
    try {
      if (!mediaUri) return;

      const uid = auth.currentUser?.uid;
      if (!uid) {
        Alert.alert("Login Required", "Please login again.");
        return;
      }

      Alert.alert("Uploading...", "Please wait");

      const imageUrl = await uploadImage(String(mediaUri));

      await addDoc(collection(db, "messages"), {
        roomId: String(roomId),
        senderId: uid,
        type: mediaType,
        text: "",
        mediaUrl: imageUrl,
        thumbnail: "",
        fileName: "",
        fileSize: 0,
        duration: 0,
        replyTo: null,
        reactions: {},
        edited: false,
        deletedFor: [],
        status: "sending",
        sentAt: null,
        deliveredAt: null,
        readAt: null,
        createdAt: serverTimestamp(),
      });

      // Only group rooms get the additional notifications and preview update.
      try {
        const roomRef = doc(db, "chatRooms", String(roomId));
        const roomSnap = await getDoc(roomRef);

        if (roomSnap.exists()) {
          const roomData = roomSnap.data();

          if (roomData.type === "group") {
            const previewText = mediaType === "video" ? "Video" : "Photo";

            await updateDoc(roomRef, {
              lastMessage: {
                text: previewText,
                senderId: uid,
                type: mediaType,
                createdAt: serverTimestamp(),
              },
              updatedAt: serverTimestamp(),
            });

            let senderName = auth.currentUser?.displayName || "A member";

            try {
              const senderSnap = await getDoc(doc(db, "profiles", uid));
              if (senderSnap.exists()) {
                senderName = senderSnap.data().name || senderName;
              }
            } catch (error) {
              console.log("SENDER NAME LOOKUP ERROR =>", error);
            }

            for (const memberUid of roomData.users || []) {
              if (memberUid === uid) continue;

              try {
                await sendPersonalNotification(
                  memberUid,
                  "New message in " + (roomData.groupName || "Group Event"),
                  senderName + " shared a " + previewText.toLowerCase() + "."
                );
              } catch (error) {
                console.log("GROUP MEDIA NOTIFICATION ERROR =>", memberUid, error);
              }
            }
          }
        }
      } catch (error) {
        console.log("GROUP MEDIA PREVIEW ERROR =>", error);
      }

      router.back();
    } catch (e) {
      console.log("UPLOAD ERROR =>", e);
      Alert.alert("Upload Error", JSON.stringify((e as any)?.message || e));
    }
  };

    return (
    <SafeAreaView style={styles.container}>
      <TouchableOpacity style={styles.close} onPress={() => router.back()}>
        <Text style={styles.icon}>✕</Text>
      </TouchableOpacity>

      {mediaType === "image" ? (
        <Image
          source={{ uri: mediaUri }}
          style={styles.image}
          resizeMode="contain"
        />
      ) : (
        <Text
          style={{
            color: "white",
            textAlign: "center",
            marginTop: 50,
          }}
        >
          Video Preview Coming...
        </Text>
      )}

      <TouchableOpacity style={styles.send} onPress={sendMedia}>
        <Text style={styles.sendText}>➤</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "black",
  },

  image: {
    flex: 1,
    width: "100%",
  },

  close: {
    position: "absolute",
    top: 20,
    left: 20,
    zIndex: 100,
  },

  icon: {
    color: "white",
    fontSize: 28,
  },

  send: {
    position: "absolute",
    bottom: 40,
    right: 25,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#6a0dad",
    justifyContent: "center",
    alignItems: "center",
  },

  sendText: {
    color: "white",
    fontSize: 26,
  },
});
