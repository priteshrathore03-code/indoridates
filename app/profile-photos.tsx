import { Ionicons } from "@expo/vector-icons";
import { ResizeMode, Video } from "expo-av";
import * as ImageManipulator from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { checkImageSafety } from "../data/imageSafety";
import { useUserProfile } from "../data/userProfile";
import { auth } from "../firebaseConfig";
import { getDownloadURL, getStorage, ref, uploadBytes } from "firebase/storage";
import FadeWrapper from "./components/FadeWrapper";
import IndoreBackground from "./components/IndoreBackground";
import ProfilePhotoTipTitle from "../platform/components/ProfilePhotoTipTitle";

export default function ProfilePhotos() {
  const router = useRouter();
  const { user, saveProfile } = useUserProfile();

  const [photos, setPhotos] = useState<string[]>(
    user?.photos && user.photos.length > 0
      ? [...user.photos]
      : ["", "", "", "", ""],
  );

  const [video, setVideo] = useState<string | null>(user?.video || null);
  const [loading, setLoading] = useState(false);

  if (!user) return null;

  const pickImage = async (index: number) => {
    const { granted } =
      await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!granted) {
      Alert.alert("Permission required");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: false,
      quality: 0.6,
    });

    if (!result.canceled) {
      const updated = [...photos];
      updated[index] = result.assets[0].uri;
      setPhotos(updated);
    }
  };

  const pickVideo = async () => {
    const { granted } =
      await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!granted) return;

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Videos,
      videoMaxDuration: 30,
      quality: 0.7,
    });

    if (!result.canceled) {
      setVideo(result.assets[0].uri);
    }
  };

  const storage = getStorage();

  const uploadToFirebase = async (uri: string, path: string) => {
    const response = await fetch(uri);
    const blob = await response.blob();

    const storageRef = ref(storage, path);

    await uploadBytes(storageRef, blob);

    const downloadURL = await getDownloadURL(storageRef);

    return downloadURL;
  };

  const handleNext = async () => {
    const validPhotos = photos.filter(
      (p) => p && p.trim() !== "",
    );

    if (validPhotos.length < 3) {
      Alert.alert(
        "Add More Photos",
        "Kam se kam 3 photos upload karein",
      );
      return;
    }

    try {
      setLoading(true);

      const firebaseUser = auth.currentUser;

      if (!firebaseUser) return;

      const finalPhotoURLs: string[] = [];

      for (let i = 0; i < photos.length; i++) {
        const uri = photos[i];

        if (!uri) continue;

        if (uri.startsWith("http")) {
          finalPhotoURLs.push(uri);
          continue;
        }

        const fileName = `users/${firebaseUser.uid}/photo_${i}_${Date.now()}.jpg`;

        let finalUriForUpload = uri;

        try {
          const compressedResult =
            await ImageManipulator.manipulateAsync(
              uri,
              [{ resize: { width: 800 } }],
              {
                compress: 0.7,
                format: ImageManipulator.SaveFormat.JPEG,
              },
            );

          finalUriForUpload = compressedResult.uri;

          console.log(
            `Photo ${i} compressed successfully! Size reduced.`,
          );
        } catch (manipError) {
          console.error(
            "Compression failed, uploading original as fallback:",
            manipError,
          );

          finalUriForUpload = uri;
        }

        const url = await uploadToFirebase(
          finalUriForUpload,
          fileName,
        );

        const check = await checkImageSafety(url);

        if (!check?.ok) {
          Alert.alert(
            "Photo Rejected",
            "Ye photo upload nahi ki ja sakti.",
          );

          setLoading(false);
          return;
        }

        finalPhotoURLs.push(url);
      }

      console.log("FINAL PHOTO URLS:", finalPhotoURLs);

      let finalVideoURL = video;

      if (video && !video.startsWith("http")) {
        const videoPath = `users/${firebaseUser.uid}/video_${Date.now()}.mp4`;

        finalVideoURL = await uploadToFirebase(
          video,
          videoPath,
        );
      }

      await saveProfile({
        photos: finalPhotoURLs,
        video: finalVideoURL,
        isProfileComplete: true,
      });

      await new Promise((res) => setTimeout(res, 1500));

      router.replace(Platform.OS === "ios" ? "/(tabs)/todo" : "/(tabs)/home");
    } catch (error) {
      console.error("Profile save error:", error);

      Alert.alert(
        "Error",
        "Profile save nahi ho paya. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  const photoCount = photos.filter(
    (p) => p && p.trim() !== "",
  ).length;

  return (
    <IndoreBackground>
      <FadeWrapper>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.top}>
            <View style={styles.logoCircle}>
              <Ionicons name="heart" size={30} color="#ff4d8d" />
            </View>

            <Text style={styles.logo}>TODO</Text>

            <Text style={styles.tagline}>
              Real People â€¢ Real Connections
            </Text>

            <View style={styles.progress}>
              <View style={styles.doneDot}>
                <Ionicons name="checkmark" size={11} color="#fff" />
              </View>

              <View style={styles.activeLine} />

              <View style={styles.doneDot}>
                <Ionicons name="checkmark" size={11} color="#fff" />
              </View>

              <View style={styles.activeLine} />

              <View style={styles.doneDot}>
                <Ionicons name="checkmark" size={11} color="#fff" />
              </View>

              <View style={styles.activeLine} />

              <View style={styles.activeDot}>
                <Text style={styles.dotText}>4</Text>
              </View>

              <View style={styles.progressLine} />

              <View style={styles.progressDot}>
                <Text style={styles.dotText}>5</Text>
              </View>
            </View>
          </View>

          <View style={styles.card}>
            <View style={styles.iconCircle}>
              <Ionicons name="camera-outline" size={36} color="#fff" />
            </View>

            <Text style={styles.title}>
              Add Your <Text style={styles.titlePink}>Photos</Text>
            </Text>

            <Text style={styles.subtitle}>
              Show us the real you! Upload at least 3 photos{"\n"}
              and up to 5 photos. A short video is optional.
            </Text>

            <View style={styles.countBadge}>
              <Ionicons
                name="images-outline"
                size={16}
                color="#ff75ae"
              />
              <Text style={styles.countText}>
                {photoCount}/5 Photos
              </Text>
            </View>

            <View style={styles.photoGrid}>
              {photos.map((uri, index) => (
                <TouchableOpacity
                  key={index}
                  style={[
                    styles.photoBox,
                    uri && styles.photoBoxFilled,
                  ]}
                  onPress={() => pickImage(index)}
                  disabled={loading}
                  activeOpacity={0.85}
                >
                  {uri ? (
                    <>
                      <Image
                        source={{ uri }}
                        style={styles.photo}
                      />

                      <View style={styles.photoNumber}>
                        <Text style={styles.photoNumberText}>
                          {index + 1}/5
                        </Text>
                      </View>

                      <View style={styles.photoCheck}>
                        <Ionicons
                          name="checkmark"
                          size={13}
                          color="#fff"
                        />
                      </View>
                    </>
                  ) : (
                    <>
                      <View style={styles.addIconCircle}>
                        <Ionicons
                          name="camera-outline"
                          size={27}
                          color="#aeb5ff"
                        />
                        <View style={styles.plusBadge}>
                          <Ionicons
                            name="add"
                            size={12}
                            color="#fff"
                          />
                        </View>
                      </View>

                      <Text style={styles.addText}>Add Photo</Text>

                      <Text style={styles.slotText}>
                        {index + 1}/5
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity
              style={styles.videoCard}
              onPress={pickVideo}
              disabled={loading}
              activeOpacity={0.85}
            >
              <View style={styles.videoIconCircle}>
                <Ionicons
                  name="videocam-outline"
                  size={30}
                  color="#fff"
                />
              </View>

              <View style={styles.videoInfo}>
                <Text style={styles.videoTitle}>
                  Add a Video{" "}
                  <Text style={styles.optional}>(Optional)</Text>
                </Text>

                <Text style={styles.videoSubtitle}>
                  A short video can help you stand out.
                </Text>

                {video && (
                  <Text style={styles.videoAdded}>
                    ? Video added
                  </Text>
                )}
              </View>

              <View style={styles.videoAction}>
                {video ? (
                  <Ionicons
                    name="checkmark-circle"
                    size={34}
                    color="#ff5fa6"
                  />
                ) : (
                  <>
                    <Ionicons
                      name="add-circle-outline"
                      size={30}
                      color="#aeb5ff"
                    />
                    <Text style={styles.videoActionText}>
                      Add
                    </Text>
                  </>
                )}
              </View>
            </TouchableOpacity>

            {video && !video.startsWith("http") && (
              <View style={styles.videoPreview}>
                <Video
                  source={{ uri: video }}
                  style={styles.videoPlayer}
                  useNativeControls
                  resizeMode={ResizeMode.COVER}
                  isLooping
                />
              </View>
            )}

            <View style={styles.tipBox}>
              <View style={styles.tipIcon}>
                <Ionicons
                  name="bulb-outline"
                  size={25}
                  color="#ff63a8"
                />
              </View>

              <View style={styles.tipTextBox}>
                <Text style={styles.tipTitle}>
                  <ProfilePhotoTipTitle />
                </Text>

                <Text style={styles.tipText}>
                  Use clear, recent photos of yourself.
                </Text>
              </View>
            </View>

            <View style={styles.safeBox}>
              <Ionicons
                name="shield-checkmark-outline"
                size={27}
                color="#ff63a8"
              />

              <View style={styles.safeTextBox}>
                <Text style={styles.safeTitle}>
                  Your photos are private and secure.
                </Text>

                <Text style={styles.safeText}>
                  We will never share them with anyone.
                </Text>
              </View>
            </View>
          </View>

          <TouchableOpacity
            style={[styles.nextButton, loading && styles.disabled]}
            onPress={handleNext}
            disabled={loading}
            activeOpacity={0.85}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Text style={styles.nextText}>Next</Text>

                <Ionicons
                  name="arrow-forward"
                  size={26}
                  color="#fff"
                />
              </>
            )}
          </TouchableOpacity>
        </ScrollView>
      </FadeWrapper>
    </IndoreBackground>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 20,
    paddingVertical: 22,
  },

  top: {
    alignItems: "center",
    marginBottom: 16,
  },

  logoCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: "rgba(255,255,255,0.12)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.25)",
  },

  logo: {
    color: "#fff",
    fontSize: 31,
    fontWeight: "900",
    letterSpacing: 3,
    marginTop: 5,
  },

  tagline: {
    color: "#c9c9df",
    fontSize: 13,
    marginTop: 2,
  },

  progress: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 17,
  },

  doneDot: {
    width: 17,
    height: 17,
    borderRadius: 9,
    backgroundColor: "#ff4d8d",
    alignItems: "center",
    justifyContent: "center",
  },

  activeDot: {
    width: 17,
    height: 17,
    borderRadius: 9,
    backgroundColor: "#ff4d8d",
    borderWidth: 2,
    borderColor: "#ffb0cb",
    alignItems: "center",
    justifyContent: "center",
  },

  progressDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.3)",
    backgroundColor: "rgba(255,255,255,0.05)",
    alignItems: "center",
    justifyContent: "center",
  },

  dotText: {
    color: "#fff",
    fontSize: 8,
    fontWeight: "800",
  },

  activeLine: {
    width: 27,
    height: 2,
    backgroundColor: "#ff4d8d",
  },

  progressLine: {
    width: 27,
    height: 2,
    backgroundColor: "rgba(255,255,255,0.25)",
  },

  card: {
    backgroundColor: "rgba(30,35,80,0.58)",
    borderRadius: 28,
    padding: 20,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.25)",
  },

  iconCircle: {
    alignSelf: "center",
    width: 66,
    height: 66,
    borderRadius: 33,
    backgroundColor: "rgba(180,45,220,0.75)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },

  title: {
    color: "#fff",
    fontSize: 29,
    fontWeight: "800",
    textAlign: "center",
  },

  titlePink: {
    color: "#ff65a2",
    fontWeight: "900",
  },

  subtitle: {
    color: "#d1d1e4",
    fontSize: 13,
    lineHeight: 20,
    textAlign: "center",
    marginTop: 6,
    marginBottom: 10,
  },

  countBadge: {
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,99,168,0.12)",
    borderRadius: 15,
    paddingHorizontal: 11,
    paddingVertical: 5,
    marginBottom: 13,
  },

  countText: {
    color: "#ff9bc5",
    fontSize: 11,
    fontWeight: "700",
    marginLeft: 5,
  },

  photoGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },

  photoBox: {
    width: "18.7%",
    aspectRatio: 0.72,
    borderRadius: 15,
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: "rgba(174,181,255,0.65)",
    backgroundColor: "rgba(255,255,255,0.045)",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    marginBottom: 10,
  },

  photoBoxFilled: {
    borderStyle: "solid",
    borderColor: "#ff63a8",
  },

  photo: {
    width: "100%",
    height: "100%",
  },

  addIconCircle: {
    width: 43,
    height: 43,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(100,110,220,0.18)",
    position: "relative",
  },

  plusBadge: {
    position: "absolute",
    right: -4,
    bottom: -3,
    width: 17,
    height: 17,
    borderRadius: 9,
    backgroundColor: "#ff4d9b",
    alignItems: "center",
    justifyContent: "center",
  },

  addText: {
    color: "#c6c9ef",
    fontSize: 9,
    fontWeight: "700",
    marginTop: 5,
  },

  slotText: {
    color: "#858bb9",
    fontSize: 8,
    marginTop: 3,
  },

  photoNumber: {
    position: "absolute",
    bottom: 6,
    left: 6,
    backgroundColor: "rgba(15,20,70,0.75)",
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 3,
  },

  photoNumberText: {
    color: "#fff",
    fontSize: 8,
    fontWeight: "700",
  },

  photoCheck: {
    position: "absolute",
    top: 5,
    right: 5,
    width: 21,
    height: 21,
    borderRadius: 11,
    backgroundColor: "#ff2f8a",
    alignItems: "center",
    justifyContent: "center",
  },

  videoCard: {
    minHeight: 82,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.07)",
    borderRadius: 19,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.15)",
    padding: 11,
    marginTop: 4,
  },

  videoIconCircle: {
    width: 49,
    height: 49,
    borderRadius: 25,
    backgroundColor: "rgba(166,80,255,0.72)",
    alignItems: "center",
    justifyContent: "center",
  },

  videoInfo: {
    flex: 1,
    marginLeft: 11,
  },

  videoTitle: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "800",
  },

  optional: {
    color: "#aeb1cf",
    fontWeight: "500",
  },

  videoSubtitle: {
    color: "#bfc1d8",
    fontSize: 9.5,
    marginTop: 4,
  },

  videoAdded: {
    color: "#ff72ad",
    fontSize: 9.5,
    fontWeight: "700",
    marginTop: 4,
  },

  videoAction: {
    width: 52,
    alignItems: "center",
    justifyContent: "center",
  },

  videoActionText: {
    color: "#aeb5ff",
    fontSize: 8,
    marginTop: 2,
  },

  videoPreview: {
    height: 130,
    borderRadius: 17,
    overflow: "hidden",
    marginTop: 10,
    backgroundColor: "#080d35",
  },

  videoPlayer: {
    width: "100%",
    height: "100%",
  },

  tipBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.08)",
    borderRadius: 17,
    padding: 12,
    marginTop: 11,
  },

  tipIcon: {
    width: 43,
    height: 43,
    borderRadius: 22,
    backgroundColor: "rgba(255,99,168,0.13)",
    alignItems: "center",
    justifyContent: "center",
  },

  tipTextBox: {
    flex: 1,
    marginLeft: 10,
  },

  tipTitle: {
    color: "#eeeefa",
    fontSize: 11.5,
    fontWeight: "800",
  },

  tipText: {
    color: "#b9bad0",
    fontSize: 9.5,
    marginTop: 3,
  },

  safeBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.08)",
    borderRadius: 17,
    padding: 12,
    marginTop: 9,
  },

  safeTextBox: {
    flex: 1,
    marginLeft: 10,
  },

  safeTitle: {
    color: "#eeeefa",
    fontSize: 11,
    fontWeight: "700",
  },

  safeText: {
    color: "#b9bad0",
    fontSize: 9.5,
    marginTop: 3,
  },

  nextButton: {
    height: 59,
    borderRadius: 31,
    backgroundColor: "#ff2f8a",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 16,
    paddingHorizontal: 28,
  },

  nextText: {
    color: "#fff",
    fontSize: 19,
    fontWeight: "800",
    marginRight: 14,
  },

  disabled: {
    opacity: 0.7,
  },
});


