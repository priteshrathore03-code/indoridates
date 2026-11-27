import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import {
  addDoc,
  collection,
  onSnapshot,
} from "firebase/firestore";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ImageBackground,
  Modal,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import { db } from "../../firebaseConfig";
import { useUserProfile } from "../../data/userProfile";
import { uploadImage } from "../../services/mediaService";

const categories = [
  { title: "All", icon: "grid-outline" as const, color: "#F3E5FF", iconColor: "#8B36D8" },
  { title: "Cafe & Food", icon: "cafe" as const, color: "#FFE0EB", iconColor: "#F02B70" },
  { title: "Movies & OTT", icon: "film" as const, color: "#E9DFFF", iconColor: "#7541D8" },
  { title: "Outdoor & Fun", icon: "leaf" as const, color: "#DDF5DE", iconColor: "#259A35" },
  { title: "Music & Events", icon: "headset" as const, color: "#FFE8D1", iconColor: "#E87814" },
  { title: "Friends Gathering", icon: "people" as const, color: "#DDF0FF", iconColor: "#168BD6" },
];

const ideas = [
  {
    id: "cafe-meetup",
    title: "Cafe Meetup in Indore ☕",
    category: "Cafe & Food",
    brief: "Discover a new cafe, enjoy coffee and have a great conversation.",
    image: "https://images.unsplash.com/photo-1442512595331-e89e73853f31?auto=format&fit=crop&w=900&q=85",
  },
  {
    id: "movie-night",
    title: "Movie Night Together 🎬",
    category: "Movies & OTT",
    brief: "Pick a movie, grab some popcorn and enjoy the show together.",
    image: "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=900&q=85",
  },
  {
    id: "sunset-walk",
    title: "Sunset Walk 🌅",
    category: "Outdoor & Fun",
    brief: "Explore a beautiful outdoor spot and enjoy the evening.",
    image: "https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?auto=format&fit=crop&w=900&q=85",
  },
  {
    id: "music-evening",
    title: "Live Music Evening 🎵",
    category: "Music & Events",
    brief: "Find a music event and enjoy a memorable evening.",
    image: "https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=900&q=85",
  },
  {
    id: "friends-gathering",
    title: "Friends Gathering 🥳",
    category: "Friends Gathering",
    brief: "Bring people together for food, games and conversations.",
    image: "https://images.unsplash.com/photo-1528605248644-14dd04022da1?auto=format&fit=crop&w=900&q=85",
  },
  {
    id: "food-exploration",
    title: "Explore Local Food 🍕",
    category: "Cafe & Food",
    brief: "Try something new and discover your next favourite food spot.",
    image: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=900&q=85",
  },
];

type StoryItem = {
  id: string;
  userId: string;
  userName: string;
  userPhoto: string;
  imageUrl: string;
  createdAt: number;
  expiresAt: number;
};

const STORY_DURATION = 24 * 60 * 60 * 1000;

export default function IdeasScreen() {
  const router = useRouter();
  const { user } = useUserProfile();

  const [activeCategory, setActiveCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [showAllStories, setShowAllStories] = useState(false);

  const [stories, setStories] = useState<StoryItem[]>([]);
  const [storiesLoading, setStoriesLoading] = useState(true);
  const [uploadingStory, setUploadingStory] = useState(false);
  const [activeStory, setActiveStory] = useState<StoryItem | null>(null);

  // Real user-created Stories only. No dummy profiles or sample stories.
  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, "stories"),
      (snapshot) => {
        const now = Date.now();

        const validStories: StoryItem[] = snapshot.docs
          .map((item) => {
            const data = item.data();

            const createdAt =
              typeof data.createdAt === "number"
                ? data.createdAt
                : data.createdAt?.toMillis?.() || 0;

            const expiresAt =
              typeof data.expiresAt === "number"
                ? data.expiresAt
                : data.expiresAt?.toMillis?.() || createdAt + STORY_DURATION;

            return {
              id: item.id,
              userId: data.userId || "",
              userName: data.userName || "User",
              userPhoto: data.userPhoto || "",
              imageUrl: data.imageUrl || "",
              createdAt,
              expiresAt,
            };
          })
          .filter(
            (story) =>
              !!story.userId &&
              !!story.imageUrl &&
              story.expiresAt > now,
          );

        // Latest active story per user.
        const latestByUser = new Map<string, StoryItem>();

        validStories
          .sort((a, b) => b.createdAt - a.createdAt)
          .forEach((story) => {
            if (!latestByUser.has(story.userId)) {
              latestByUser.set(story.userId, story);
            }
          });

        setStories(Array.from(latestByUser.values()));
        setStoriesLoading(false);
      },
      (error) => {
        console.log("Ideas Stories listener error:", error);
        setStoriesLoading(false);
      },
    );

    return () => unsubscribe();
  }, []);

  const filteredIdeas = useMemo(() => {
    const query = search.trim().toLowerCase();

    return ideas.filter((item) => {
      const categoryMatch =
        activeCategory === "All" || item.category === activeCategory;

      const searchMatch =
        !query ||
        item.title.toLowerCase().includes(query) ||
        item.brief.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query);

      return categoryMatch && searchMatch;
    });
  }, [activeCategory, search]);

  const createPlanFromIdea = (item: (typeof ideas)[number]) => {
    router.push({
      pathname: "/(tabs)/todo",
      params: {
        templateTitle: item.title,
        templateBrief: item.brief,
      },
    });
  };

  const createStory = async () => {
    if (!user?.uid) {
      Alert.alert("Login required", "Please login to create a Story.");
      return;
    }

    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          "Permission required",
          "Allow photo library access to upload a Story.",
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [9, 16],
        quality: 0.75,
      });

      if (result.canceled || !result.assets?.[0]?.uri) return;

      setUploadingStory(true);

      const imageUrl = await uploadImage(result.assets[0].uri);
      const now = Date.now();

      await addDoc(collection(db, "stories"), {
        userId: user.uid,
        userName: user.name || "User",
        userPhoto: user.photos?.[0] || "",
        imageUrl,
        createdAt: now,
        expiresAt: now + STORY_DURATION,
      });

      Alert.alert("Story added", "Your Story is live for 24 hours.");
    } catch (error) {
      console.log("Create Story error:", error);
      Alert.alert(
        "Upload failed",
        "Story upload nahi ho payi. Please try again.",
      );
    } finally {
      setUploadingStory(false);
    }
  };

  const renderStoryItem = (story: StoryItem) => (
    <TouchableOpacity
      key={story.id}
      style={styles.storyItem}
      activeOpacity={0.85}
      onPress={() => setActiveStory(story)}
    >
      <LinearGradient
        colors={["#FF2D79", "#FF8A37", "#A33BEA"]}
        style={styles.storyRing}
      >
        <View style={styles.storyInner}>
          <Image
            source={{ uri: story.imageUrl }}
            style={styles.storyImage}
            contentFit="cover"
            cachePolicy="memory-disk"
          />
        </View>
      </LinearGradient>
      <Text style={styles.storyName} numberOfLines={1}>
        {story.userId === user?.uid ? "Your Story" : story.userName}
      </Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#9E45B9" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* HERO */}
        <ImageBackground
          source={require("../../assets/indore-bg.png")}
          style={styles.hero}
          imageStyle={styles.heroImage}
        >
          <LinearGradient
            colors={[
              "rgba(191,50,156,0.40)",
              "rgba(255,103,116,0.28)",
              "rgba(38,19,47,0.30)",
            ]}
            style={styles.heroOverlay}
          >
            <View style={styles.heroTop}>
              <View style={styles.heroHeadingRow}>
                <Ionicons name="bulb" size={39} color="#FFD34E" />
                <Text style={styles.heroTitle}>Ideas</Text>
              </View>

              <View style={styles.locationPill}>
                <Ionicons name="location" size={15} color="#FFFFFF" />
                <Text style={styles.locationText}>Indore</Text>
                <Ionicons name="chevron-down" size={14} color="#FFFFFF" />
              </View>
            </View>

            <Text style={styles.heroSubtitle}>
              Discover new plans{"\n"}and activities.
            </Text>
          </LinearGradient>
        </ImageBackground>

        {/* MAIN CONTENT */}
        <View style={styles.mainContent}>
          {/* SEARCH */}
          <View style={styles.searchRow}>
            <View style={styles.searchBox}>
              <Ionicons name="search" size={21} color="#343044" />
              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder="Search ideas..."
                placeholderTextColor="#777487"
                style={styles.searchInput}
                returnKeyType="search"
              />
              {!!search && (
                <TouchableOpacity onPress={() => setSearch("")}>
                  <Ionicons name="close-circle" size={19} color="#999" />
                </TouchableOpacity>
              )}
            </View>

            <TouchableOpacity
              style={styles.filterButton}
              onPress={() => setShowFilters(true)}
              activeOpacity={0.8}
            >
              <Ionicons name="options" size={23} color="#302B43" />
            </TouchableOpacity>
          </View>

          {/* CATEGORIES */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Popular Categories</Text>
            <TouchableOpacity
              onPress={() => setActiveCategory("All")}
            >
              <Text style={styles.seeAll}>See All ›</Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoryList}
          >
            {categories.slice(1).map((category) => {
              const selected = activeCategory === category.title;

              return (
                <TouchableOpacity
                  key={category.title}
                  onPress={() =>
                    setActiveCategory(
                      selected ? "All" : category.title,
                    )
                  }
                  activeOpacity={0.85}
                  style={[
                    styles.categoryTile,
                    { backgroundColor: category.color },
                    selected && styles.categorySelected,
                  ]}
                >
                  <Ionicons
                    name={category.icon}
                    size={30}
                    color={category.iconColor}
                  />
                  <Text style={styles.categoryName}>
                    {category.title === "Cafe & Food"
                      ? "Cafe\n& Food"
                      : category.title === "Movies & OTT"
                        ? "Movies\n& OTT"
                        : category.title === "Outdoor & Fun"
                          ? "Outdoor\n& Fun"
                          : category.title === "Music & Events"
                            ? "Music &\nEvents"
                            : "Friends\nGathering"}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* STORIES */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Stories</Text>
            <TouchableOpacity
              onPress={() => setShowAllStories((value) => !value)}
            >
              <Text style={styles.seeAll}>
                {showAllStories ? "Show Less" : "See All ›"}
              </Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            horizontal={!showAllStories}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={
              showAllStories ? styles.storyGrid : styles.storyList
            }
          >
            <TouchableOpacity
              style={styles.storyItem}
              activeOpacity={0.85}
              onPress={createStory}
              disabled={uploadingStory}
            >
              <LinearGradient
                colors={["#FF8B31", "#FF1980", "#BC31D7"]}
                style={styles.createStoryCircle}
              >
                {uploadingStory ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Ionicons name="add" size={37} color="#FFFFFF" />
                )}
              </LinearGradient>
              <Text style={styles.storyName}>
                {uploadingStory ? "Uploading..." : "Create Story"}
              </Text>
            </TouchableOpacity>

            {storiesLoading ? (
              <View style={styles.storyLoading}>
                <ActivityIndicator size="small" color="#E83D83" />
              </View>
            ) : (
              stories.map(renderStoryItem)
            )}

            {!storiesLoading && stories.length === 0 && (
              <View style={styles.noStories}>
                <Text style={styles.noStoriesText}>
                  No stories yet
                </Text>
                <Text style={styles.noStoriesSubtext}>
                  Share the first one!
                </Text>
              </View>
            )}
          </ScrollView>

          {/* SUGGESTED IDEAS */}
          <View style={[styles.sectionHeader, styles.suggestedHeader]}>
            <View style={styles.suggestedHeading}>
              <Ionicons name="sparkles" size={24} color="#FF4289" />
              <Text style={styles.sectionTitle}>Suggested Plans</Text>
            </View>
            <View style={styles.inspirationBadge}>
              <Ionicons name="flame" size={14} color="#EF3F7B" />
              <Text style={styles.inspirationText}>Inspiration</Text>
            </View>
          </View>

          <Text style={styles.suggestedSubtitle}>
            Ideas to inspire your next Todo plan
          </Text>

          {filteredIdeas.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="search-outline" size={34} color="#CC9EB5" />
              <Text style={styles.emptyTitle}>No ideas found</Text>
              <Text style={styles.emptyText}>
                Try another search or category.
              </Text>
              <TouchableOpacity
                onPress={() => {
                  setSearch("");
                  setActiveCategory("All");
                }}
              >
                <Text style={styles.clearText}>Clear filters</Text>
              </TouchableOpacity>
            </View>
          ) : (
            filteredIdeas.map((item) => (
              <View key={item.id} style={styles.ideaCard}>
                <Image
                  source={{ uri: item.image }}
                  style={styles.ideaImage}
                  contentFit="cover"
                  cachePolicy="memory-disk"
                  transition={150}
                />

                <View style={styles.ideaDetails}>
                  <Text style={styles.ideaCategory}>{item.category}</Text>
                  <Text style={styles.ideaTitle} numberOfLines={2}>
                    {item.title}
                  </Text>
                  <Text style={styles.ideaBrief} numberOfLines={2}>
                    {item.brief}
                  </Text>

                  <TouchableOpacity
                    style={styles.createPlanButton}
                    onPress={() => createPlanFromIdea(item)}
                    activeOpacity={0.85}
                  >
                    <Text style={styles.createPlanText}>Create Plan</Text>
                    <Ionicons
                      name="arrow-forward"
                      size={15}
                      color="#FFFFFF"
                    />
                  </TouchableOpacity>
                </View>
              </View>
            ))
          )}

          <Text style={styles.footer}>
            GOOD IDEAS MAKE GREAT MEMORIES 💗
          </Text>
          <View style={{ height: 95 }} />
        </View>
      </ScrollView>

      {/* FLOATING CREATE PLAN */}
      <TouchableOpacity
        style={styles.floatingButton}
        activeOpacity={0.85}
        onPress={() => router.push("/(tabs)/todo")}
      >
        <Ionicons name="add" size={34} color="#FFFFFF" />
      </TouchableOpacity>

      {/* CATEGORY FILTER */}
      <Modal
        visible={showFilters}
        transparent
        animationType="slide"
        onRequestClose={() => setShowFilters(false)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setShowFilters(false)}
        >
          <Pressable
            style={styles.filterSheet}
            onPress={(event) => event.stopPropagation()}
          >
            <View style={styles.sheetHandle} />
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Filter Ideas</Text>
              <TouchableOpacity onPress={() => setShowFilters(false)}>
                <Ionicons name="close" size={24} color="#332A37" />
              </TouchableOpacity>
            </View>

            <Text style={styles.filterLabel}>Choose a category</Text>

            <View style={styles.filterOptions}>
              {categories.map((category) => (
                <TouchableOpacity
                  key={category.title}
                  onPress={() => {
                    setActiveCategory(category.title);
                    setShowFilters(false);
                  }}
                  style={[
                    styles.filterOption,
                    activeCategory === category.title &&
                      styles.filterOptionActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.filterOptionText,
                      activeCategory === category.title &&
                        styles.filterOptionTextActive,
                    ]}
                  >
                    {category.title}
                  </Text>
                  {activeCategory === category.title && (
                    <Ionicons name="checkmark" size={17} color="#FFFFFF" />
                  )}
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity
              style={styles.clearFilterButton}
              onPress={() => {
                setActiveCategory("All");
                setSearch("");
                setShowFilters(false);
              }}
            >
              <Text style={styles.clearFilterText}>Clear all filters</Text>
            </TouchableOpacity>
          </Pressable>
        </Pressable>
      </Modal>

      {/* STORY VIEWER */}
      <Modal
        visible={!!activeStory}
        animationType="fade"
        onRequestClose={() => setActiveStory(null)}
      >
        {activeStory && (
          <View style={styles.storyViewer}>
            <Image
              source={{ uri: activeStory.imageUrl }}
              style={styles.storyViewerImage}
              contentFit="contain"
            />
            <View style={styles.storyViewerTop}>
              <View style={styles.storyViewerUser}>
                {activeStory.userPhoto ? (
                  <Image
                    source={{ uri: activeStory.userPhoto }}
                    style={styles.storyViewerAvatar}
                    contentFit="cover"
                  />
                ) : (
                  <Ionicons name="person-circle" size={36} color="#FFFFFF" />
                )}
                <Text style={styles.storyViewerName}>
                  {activeStory.userName}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setActiveStory(null)}>
                <Ionicons name="close" size={29} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          </View>
        )}
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FFF9FC" },
  scrollContent: { paddingBottom: 20 },

  hero: {
    height: 270,
    backgroundColor: "#A84FA5",
  },
  heroImage: { resizeMode: "cover" },
  heroOverlay: {
    flex: 1,
    paddingTop: 57,
    paddingHorizontal: 24,
    paddingBottom: 28,
    justifyContent: "space-between",
  },
  heroTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  heroHeadingRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  heroTitle: {
    color: "#FFFFFF",
    fontSize: 36,
    fontWeight: "900",
  },
  locationPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 25,
    backgroundColor: "rgba(36,25,49,0.55)",
  },
  locationText: { color: "#FFFFFF", fontSize: 12, fontWeight: "800" },
  heroSubtitle: {
    color: "#FFFFFF",
    fontSize: 23,
    lineHeight: 32,
    fontWeight: "700",
  },

  mainContent: {
    backgroundColor: "#FFF9FC",
    marginTop: -17,
    borderTopLeftRadius: 29,
    borderTopRightRadius: 29,
    paddingTop: 13,
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 19,
    gap: 9,
    marginBottom: 24,
  },
  searchBox: {
    flex: 1,
    height: 54,
    borderRadius: 30,
    backgroundColor: "#F0EFF8",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 17,
  },
  searchInput: {
    flex: 1,
    marginLeft: 12,
    fontSize: 14,
    color: "#302A3C",
  },
  filterButton: {
    height: 53,
    width: 53,
    borderRadius: 28,
    backgroundColor: "#F0EFF8",
    alignItems: "center",
    justifyContent: "center",
  },

  sectionHeader: {
    paddingHorizontal: 21,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionTitle: {
    fontSize: 19,
    color: "#171627",
    fontWeight: "900",
  },
  seeAll: {
    color: "#EF2474",
    fontSize: 13,
    fontWeight: "800",
  },

  categoryList: {
    paddingHorizontal: 20,
    paddingTop: 15,
    paddingBottom: 25,
    gap: 11,
  },
  categoryTile: {
    height: 116,
    width: 105,
    borderRadius: 24,
    justifyContent: "center",
    alignItems: "center",
    gap: 9,
    padding: 7,
    borderWidth: 2,
    borderColor: "transparent",
  },
  categorySelected: { borderColor: "#EF2474" },
  categoryName: {
    textAlign: "center",
    color: "#211C2D",
    fontSize: 12,
    fontWeight: "800",
    lineHeight: 17,
  },

  storyList: {
    paddingHorizontal: 19,
    paddingTop: 14,
    paddingBottom: 22,
    alignItems: "flex-start",
    gap: 12,
  },
  storyGrid: {
    paddingHorizontal: 19,
    paddingTop: 14,
    paddingBottom: 22,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 14,
  },
  storyItem: {
    width: 72,
    alignItems: "center",
  },
  createStoryCircle: {
    height: 72,
    width: 72,
    borderRadius: 36,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: "#FFFFFF",
  },
  storyRing: {
    height: 74,
    width: 74,
    borderRadius: 37,
    alignItems: "center",
    justifyContent: "center",
  },
  storyInner: {
    height: 66,
    width: 66,
    borderRadius: 33,
    borderWidth: 2,
    borderColor: "#FFFFFF",
    overflow: "hidden",
  },
  storyImage: { height: "100%", width: "100%" },
  storyName: {
    marginTop: 6,
    color: "#292436",
    fontSize: 11,
    fontWeight: "700",
    textAlign: "center",
  },
  storyLoading: {
    height: 72,
    width: 72,
    justifyContent: "center",
    alignItems: "center",
  },
  noStories: {
    justifyContent: "center",
    paddingHorizontal: 5,
    paddingTop: 13,
  },
  noStoriesText: {
    fontSize: 11,
    color: "#605567",
    fontWeight: "800",
  },
  noStoriesSubtext: {
    fontSize: 10,
    color: "#A092A0",
    marginTop: 4,
  },

  suggestedHeader: { marginTop: 3 },
  suggestedHeading: { flexDirection: "row", alignItems: "center", gap: 9 },
  inspirationBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#FFE0EC",
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 25,
  },
  inspirationText: {
    color: "#DB286E",
    fontSize: 11,
    fontWeight: "900",
  },
  suggestedSubtitle: {
    marginHorizontal: 21,
    marginTop: 5,
    marginBottom: 13,
    color: "#958995",
    fontSize: 11,
  },

  ideaCard: {
    marginHorizontal: 18,
    marginBottom: 13,
    borderRadius: 21,
    flexDirection: "row",
    backgroundColor: "#FFFFFF",
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#F1E8EF",
    elevation: 3,
    shadowColor: "#70566A",
    shadowOpacity: 0.07,
    shadowRadius: 7,
    shadowOffset: { width: 0, height: 3 },
  },
  ideaImage: {
    width: "39%",
    minHeight: 160,
    backgroundColor: "#E9DCE4",
  },
  ideaDetails: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 12,
    justifyContent: "center",
  },
  ideaCategory: {
    color: "#E45191",
    fontWeight: "900",
    fontSize: 9,
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  ideaTitle: {
    color: "#211B2C",
    fontSize: 14,
    lineHeight: 19,
    fontWeight: "900",
    marginTop: 5,
  },
  ideaBrief: {
    color: "#6E6573",
    fontSize: 10,
    lineHeight: 15,
    marginTop: 5,
  },
  createPlanButton: {
    alignSelf: "flex-start",
    backgroundColor: "#EE2875",
    borderRadius: 25,
    marginTop: 11,
    paddingHorizontal: 14,
    paddingVertical: 9,
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  createPlanText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "900",
  },

  emptyState: {
    alignItems: "center",
    paddingVertical: 35,
  },
  emptyTitle: {
    color: "#302638",
    fontSize: 16,
    fontWeight: "900",
    marginTop: 10,
  },
  emptyText: {
    color: "#958995",
    fontSize: 12,
    marginTop: 5,
  },
  clearText: {
    color: "#E45191",
    fontWeight: "800",
    marginTop: 12,
  },
  footer: {
    color: "#BD8EA5",
    fontSize: 9,
    letterSpacing: 1,
    fontWeight: "900",
    textAlign: "center",
    marginTop: 12,
  },

  floatingButton: {
    position: "absolute",
    right: 21,
    bottom: 23,
    height: 60,
    width: 60,
    borderRadius: 30,
    backgroundColor: "#F01978",
    justifyContent: "center",
    alignItems: "center",
    elevation: 9,
    shadowColor: "#B51B63",
    shadowOpacity: 0.27,
    shadowRadius: 9,
    shadowOffset: { width: 0, height: 4 },
  },

  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(20,13,24,0.45)",
    justifyContent: "flex-end",
  },
  filterSheet: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 27,
    borderTopRightRadius: 27,
    paddingHorizontal: 22,
    paddingTop: 12,
    paddingBottom: 35,
  },
  sheetHandle: {
    height: 4,
    width: 42,
    borderRadius: 4,
    backgroundColor: "#DCD3DB",
    alignSelf: "center",
    marginBottom: 20,
  },
  sheetHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  sheetTitle: {
    fontSize: 20,
    color: "#302638",
    fontWeight: "900",
  },
  filterLabel: {
    color: "#887C88",
    fontSize: 12,
    fontWeight: "700",
    marginTop: 22,
    marginBottom: 13,
  },
  filterOptions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 9,
  },
  filterOption: {
    borderWidth: 1,
    borderColor: "#E9DFE7",
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  filterOptionActive: {
    backgroundColor: "#E82D78",
    borderColor: "#E82D78",
  },
  filterOptionText: {
    color: "#766B77",
    fontSize: 11,
    fontWeight: "700",
  },
  filterOptionTextActive: { color: "#FFFFFF" },
  clearFilterButton: {
    marginTop: 22,
    paddingVertical: 14,
    alignItems: "center",
    borderRadius: 14,
    backgroundColor: "#FCE8F0",
  },
  clearFilterText: {
    color: "#E32F78",
    fontSize: 13,
    fontWeight: "900",
  },

  storyViewer: {
    flex: 1,
    backgroundColor: "#110D15",
    justifyContent: "center",
  },
  storyViewerImage: {
    width: "100%",
    height: "100%",
    position: "absolute",
  },
  storyViewerTop: {
    position: "absolute",
    top: 55,
    left: 18,
    right: 18,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  storyViewerUser: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },
  storyViewerAvatar: {
    height: 36,
    width: 36,
    borderRadius: 18,
  },
  storyViewerName: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "800",
  },
});
