import React, { useCallback, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";
import { useTranslation } from "react-i18next";
import { HeaderStatusBar } from "@/components/HeaderStatusBar";
import { CustomTabBar } from "@/components/CustomTabBar";
import { formatApiImageUrl } from "@/services/api";
import { badgeService } from "@/services/badgeService";
import { socketService } from "@/services/socketService";
import {
  getLikesReceived,
  getSentLikes,
  type LikeReceivedItem,
  type SentLikeItem,
} from "@/services/matchApi";
import {
  PeopleProfileModal,
  type PeopleProfilePreview,
} from "@/components/PeopleProfileModal";
import { useTheme } from "@/hooks/use-theme";

export default function LikesScreen() {
  const theme = useTheme();
  const isDark = theme.isDark;
  const { t } = useTranslation();
  const [likesSubTab, setLikesSubTab] = useState<"likedYou" | "youLiked">(
    "likedYou",
  );
  const [liveLikesReceived, setLiveLikesReceived] = useState<
    LikeReceivedItem[]
  >([]);
  const [liveSentLikes, setLiveSentLikes] = useState<SentLikeItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedProfile, setSelectedProfile] =
    useState<PeopleProfilePreview | null>(null);

  React.useEffect(
    () =>
      socketService.onRelationshipChanged(({ otherUserId, action }) => {
        if (action !== "blocked") return;
        setLiveLikesReceived((current) =>
          current.filter(
            (item) => (item.user?.userId || item.userId) !== otherUserId,
          ),
        );
        setLiveSentLikes((current) =>
          current.filter((item) => item.userId !== otherUserId),
        );
        setSelectedProfile((current) =>
          current?.id === otherUserId ? null : current,
        );
        void badgeService.refresh();
      }),
    [],
  );

  const openReceivedProfile = (item: LikeReceivedItem) => {
    const id = item.user?.userId || item.userId;
    if (!id) {
      console.warn("Cannot open received like: profile user ID is missing.");
      return;
    }

    setSelectedProfile({
      id,
      name: item.user?.name || item.name || "Someone",
      age: item.user?.age ?? item.age ?? null,
      image: item.user?.primaryPhoto || item.photo || null,
      subtitle: item.user?.city,
      isMatched: item.isMatched === true,
      matchId: item.matchId ?? null,
      blurPhoto: item.isMatched !== true,
    });
  };

  const openSentProfile = (item: SentLikeItem) => {
    setSelectedProfile({
      id: item.userId,
      name: item.name,
      age: item.age,
      image: item.photo,
      subtitle: item.location || item.city || item.profession || undefined,
      alreadyLiked: true,
    });
  };

  useFocusEffect(
    useCallback(() => {
      let isFocused = true;
      setIsLoading(true);
      badgeService.clearLikesBadge();

      Promise.all([getLikesReceived(), getSentLikes()])
        .then(([received, sent]) => {
          if (isFocused) {
            setLiveLikesReceived(received);
            setLiveSentLikes(sent);
          }
        })
        .finally(() => {
          if (isFocused) setIsLoading(false);
        });

      return () => {
        isFocused = false;
      };
    }, [])
  );

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <HeaderStatusBar title={t('likes.title')} />

        {/* Sub Tabs Navigation (Liked You / You Liked) */}
        <View style={[styles.likesSubTabBar, isDark && { backgroundColor: theme.background, borderBottomColor: '#1F2228' }]}>
          <TouchableOpacity
            style={styles.likesSubTabItem}
            onPress={() => setLikesSubTab("likedYou")}
            activeOpacity={0.8}
          >
            <Text
              style={[
                styles.likesSubTabText,
                isDark && { color: '#9CA3AF' },
                likesSubTab === "likedYou" && [styles.activeLikesSubTabText, { color: theme.text }],
              ]}
            >
              {t('likes.likedYou')}
            </Text>
            {likesSubTab === "likedYou" && (
              <View style={styles.activeUnderline} />
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.likesSubTabItem}
            onPress={() => setLikesSubTab("youLiked")}
            activeOpacity={0.8}
          >
            <Text
              style={[
                styles.likesSubTabText,
                isDark && { color: '#9CA3AF' },
                likesSubTab === "youLiked" && [styles.activeLikesSubTabText, { color: theme.text }],
              ]}
            >
              {t('likes.youLiked')}
            </Text>
            {likesSubTab === "youLiked" && (
              <View style={styles.activeUnderline} />
            )}
          </TouchableOpacity>
        </View>

        {/* FRESH SEPARATE SECTION RENDERING BASED ON SUB TAB */}
        {likesSubTab === "likedYou" ? (
          <View key="liked-you-page" style={{ flex: 1 }}>
            <View style={styles.sectionHeaderContainer}>
              <Text style={[styles.headerSubtitle, { color: theme.subtext }]}>
                {t('likes.likedYouSubtitle')}
              </Text>
            </View>
            <ScrollView
              key="scroll-liked-you"
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={false}
            >
              {isLoading ? (
                <Text style={[styles.emptyText, { color: theme.subtext }]}>{t('likes.loadingLikes')}</Text>
              ) : liveLikesReceived.length === 0 ? (
                <Text style={[styles.emptyText, { color: theme.subtext }]}>{t('likes.noLikesYet')}</Text>
              ) : (
                <View style={styles.grid}>
                  {liveLikesReceived.map((item, idx) => {
                    const name = item.user?.name || item.name || "Someone";
                    const age = item.user?.age ?? item.age;
                    const photo = item.user?.primaryPhoto || item.photo;
                    return (
                      <TouchableOpacity
                        key={item.swipeId || item.userId || `like-${idx}`}
                        style={[styles.card, isDark && { backgroundColor: '#1E2024' }]}
                        activeOpacity={0.85}
                        onPress={() => openReceivedProfile(item)}
                      >
                        {photo ? (
                          <Image
                            source={{ uri: formatApiImageUrl(photo) }}
                            style={styles.cardImg}
                            resizeMode="cover"
                            blurRadius={item.isMatched ? 0 : 20}
                          />
                        ) : (
                          <View
                            style={[
                              styles.cardImg,
                              styles.imagePlaceholder,
                              isDark && { backgroundColor: '#2A2D32' },
                            ]}
                          >
                            <Ionicons
                              name="person-outline"
                              size={42}
                              color="#94A3B8"
                            />
                          </View>
                        )}
                        <View style={styles.infoBox}>
                          <Text style={styles.name}>
                            {name}
                            {age !== null && age !== undefined ? `, ${age}` : ""}
                          </Text>
                          {item.user?.city ? (
                            <Text style={styles.sub}>{item.user.city}</Text>
                          ) : null}
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}
            </ScrollView>
          </View>
        ) : (
          <View key="you-liked-page" style={{ flex: 1 }}>
            <View style={styles.sectionHeaderContainer}>
              <Text style={[styles.headerSubtitle, { color: theme.subtext }]}>{t('likes.youLikedSubtitle')}</Text>
            </View>
            <ScrollView
              key="scroll-you-liked"
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={false}
            >
              {isLoading ? (
                <Text style={[styles.emptyText, { color: theme.subtext }]}>{t('likes.loadingLikes')}</Text>
              ) : liveSentLikes.length === 0 ? (
                <Text style={[styles.emptyText, { color: theme.subtext }]}>
                  {t('likes.havenLikedAnyone')}
                </Text>
              ) : (
                <View style={styles.grid}>
                  {liveSentLikes.map((item, idx) => (
                    <TouchableOpacity
                      key={item.userId || `sent-${idx}`}
                      style={[styles.card, isDark && { backgroundColor: '#1E2024' }]}
                      activeOpacity={0.85}
                      onPress={() => openSentProfile(item)}
                    >
                      {item.photo ? (
                        <Image
                          source={{ uri: formatApiImageUrl(item.photo) }}
                          style={styles.cardImg}
                        />
                      ) : (
                        <View style={[styles.cardImg, styles.imagePlaceholder, isDark && { backgroundColor: '#2A2D32' }]}>
                          <Ionicons
                            name="person-outline"
                            size={42}
                            color="#94A3B8"
                          />
                        </View>
                      )}
                      <View style={styles.infoBox}>
                        <Text style={styles.name}>
                          {item.name}
                          {item.age !== null ? `, ${item.age}` : ""}
                        </Text>
                        {item.location || item.city ? (
                          <Text style={styles.sub}>
                            {item.location || item.city}
                          </Text>
                        ) : null}
                      </View>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </ScrollView>
          </View>
        )}

        <PeopleProfileModal
          profile={selectedProfile}
          onClose={() => setSelectedProfile(null)}
          onUnlike={(profileId) => {
            setLiveSentLikes((current) =>
              current.filter((item) => item.userId !== profileId),
            );
            setSelectedProfile(null);
          }}
        />

        <CustomTabBar />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#FFFFFF" },
  container: { flex: 1, backgroundColor: "#FFFFFF" },
  likesSubTabBar: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
    backgroundColor: "#FFFFFF",
  },
  likesSubTabItem: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 12,
    position: "relative",
  },
  likesSubTabText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#4B5563",
    fontFamily: "DM_Sans_500Medium",
  },
  activeLikesSubTabText: {
    color: "#111827",
    fontWeight: "800",
    fontFamily: "DM_Sans_700Bold",
  },
  activeUnderline: {
    position: "absolute",
    bottom: -1,
    left: 20,
    right: 20,
    height: 3,
    backgroundColor: "#0F766E",
    borderRadius: 1.5,
  },
  sectionHeaderContainer: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 4,
  },
  headerSubtitle: {
    fontFamily: "DM_Sans_400Regular",
    fontSize: 13,
    color: "#6B7280",
  },
  scrollContent: { paddingHorizontal: 20, paddingBottom: 20, paddingTop: 10 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  emptyText: {
    paddingHorizontal: 20,
    paddingVertical: 24,
    color: "#6B7280",
    fontSize: 14,
    fontFamily: "DM_Sans_400Regular",
    textAlign: "center",
  },
  imagePlaceholder: {
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#E2E8F0",
  },
  card: {
    width: "48%",
    height: 160,
    borderRadius: 14,
    overflow: "hidden",
    position: "relative",
    backgroundColor: "#F1F5F9",
  },
  cardImg: { width: "100%", height: "100%", resizeMode: "cover" },
  infoBox: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "rgba(0,0,0,0.5)",
    padding: 8,
  },
  name: { color: "#FFF", fontSize: 13, fontFamily: "DM_Sans_700Bold" },
  sub: { color: "#CBD5E1", fontSize: 11, fontFamily: "DM_Sans_400Regular" },
});
