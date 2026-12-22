import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, router } from "expo-router";
import { useTranslation } from "react-i18next";
import { useTheme } from "@/hooks/use-theme";
import { formatApiImageUrl } from "@/services/api";
import {
  getPeopleCategories,
  type CategoryUser,
  type PeopleCategoriesResponse,
} from "@/services/matchApi";
import {
  PeopleProfileModal,
  type PeopleProfilePreview,
} from "@/components/PeopleProfileModal";
import {
  getNearbyUsers,
  getMyProfile,
  updateDatingPreferences,
} from "@/services/profileApi";

interface SectionImageItem {
  id: string;
  name: string;
  age: number | null;
  image: string | null;
  subtitle?: string;
  badgeText?: string;
  badgeType?: "active" | "distance" | "match" | "interest";
  isOnline?: boolean;
}

export default function ViewAllScreen() {
  const { t } = useTranslation();
  const { theme, isDark } = useTheme();
  const params = useLocalSearchParams<{ sectionId?: string; title?: string }>();
  const sectionId = params.sectionId || "active";
  const title = params.title || "All Images";

  const [selectedProfile, setSelectedProfile] = useState<PeopleProfilePreview | null>(
    null,
  );
  const [items, setItems] = useState<SectionImageItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [radiusKm, setRadiusKm] = useState(50);
  const [isRadiusSaving, setIsRadiusSaving] = useState(false);

  React.useEffect(() => {
    let isMounted = true;
    const sectionKeys: Record<string, keyof PeopleCategoriesResponse> = {
      active: "active",
      near_you: "nearYou",
      you_may_like: "youMayLike",
      similar_interest: "similarInterest",
      same_religion: "sameReligion",
      recently_active: "recentlyActive",
    };

    const loadItems = async () => {
      if (sectionId === "near_you") {
        const profile = await getMyProfile();
        const savedRadius = Number(profile?.datingPreferences?.maxDistanceKm);
        const nextRadius = [1, 5, 10, 25, 50].includes(savedRadius)
          ? savedRadius
          : 50;
        setRadiusKm(nextRadius);
        const users = await getNearbyUsers(nextRadius);
        if (!isMounted) return;
        setItems(
          users.map((user) => ({
            id: user.userId,
            name: user.name,
            age: user.age,
            image: user.image,
            subtitle: user.city || undefined,
            badgeText: user.distanceLabel,
            badgeType: "distance",
            isOnline: user.isOnline,
          })),
        );
        return;
      }

      const categories = await getPeopleCategories();
      if (!isMounted) return;
      const categoryKey = sectionKeys[sectionId] ?? "active";
      const users = categories?.[categoryKey] ?? [];
      setItems(
        users.map((user: CategoryUser) => {
            let subtitle: string | undefined;
            let badgeText: string | undefined;
            let badgeType: SectionImageItem["badgeType"];

            if (categoryKey === "active") {
              subtitle = "Active now";
              badgeType = "active";
            } else if (categoryKey === "nearYou") {
              subtitle = user.city || user.location || undefined;
              badgeText = user.distance || undefined;
              badgeType = "distance";
            } else if (categoryKey === "youMayLike") {
              subtitle = user.profession || undefined;
              badgeText = `${user.matchPercentage}% Match`;
              badgeType = "match";
            } else if (categoryKey === "similarInterest") {
              subtitle = user.interest || undefined;
              badgeText = subtitle;
              badgeType = "interest";
            } else if (categoryKey === "sameReligion") {
              subtitle = user.religion || undefined;
              badgeText = subtitle;
              badgeType = "interest";
            } else {
              subtitle = user.timeAgo || undefined;
            }

          return {
            id: user.id,
            name: user.name,
            age: user.age,
            image: user.image,
            subtitle,
            badgeText,
            badgeType,
          };
        }),
      );
    };

    void loadItems()
      .catch(() => {
        if (isMounted) setItems([]);
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [sectionId, radiusKm]);

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        {/* Custom Header Bar with Back Button */}
        <View style={[styles.headerBar, { borderBottomColor: isDark ? '#1F2228' : '#F1F5F9' }]}>
          <TouchableOpacity
            style={styles.backButton}
            activeOpacity={0.7}
            onPress={() => router.back()}
          >
            <Ionicons name="chevron-back-outline" size={24} color={theme.text} />
          </TouchableOpacity>
          <View style={styles.headerTitleContainer}>
            <Text style={[styles.headerTitle, { color: theme.text }]}>{title}</Text>
            <Text style={[styles.headerCount, { color: isDark ? '#94A3B8' : '#6B7280' }]}>
              {isLoading ? t('common.loading') : `${items.length} ${t('people.title')}`}
            </Text>
          </View>
          <View style={{ width: 40 }} />
        </View>

        {sectionId === "near_you" && (
          <View style={styles.radiusRow}>
            <Text style={[styles.radiusLabel, { color: theme.subtext }]}>Distance</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.radiusChips}
            >
              {[1, 5, 10, 25, 50].map((option) => {
                const active = radiusKm === option;
                return (
                  <TouchableOpacity
                    key={option}
                    style={[
                      styles.radiusChip,
                      { borderColor: isDark ? "#475569" : "#D8F3F7" },
                      active && styles.radiusChipActive,
                    ]}
                    disabled={isRadiusSaving}
                    onPress={() => {
                      if (option === radiusKm) return;
                      setRadiusKm(option);
                      setIsRadiusSaving(true);
                      void updateDatingPreferences({ maxDistanceKm: option })
                        .finally(() => setIsRadiusSaving(false));
                    }}
                  >
                    <Text
                      style={[
                        styles.radiusChipText,
                        { color: active ? "#FFFFFF" : theme.text },
                      ]}
                    >
                      {option} km
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        )}

        {/* Section Images Grid */}
        <ScrollView
          contentContainerStyle={styles.gridContainer}
          showsVerticalScrollIndicator={false}
        >
          <Text style={[styles.gridDesc, { color: isDark ? '#94A3B8' : '#6B7280' }]}>
            {isLoading ? (
              t('editScreens.viewAll.loading')
            ) : items.length > 0 ? (
              <>
                {t('editScreens.viewAll.matchingIn')}{" "}
                <Text style={[styles.boldText, { color: theme.text }]}>{title}</Text>
              </>
            ) : (
              t('editScreens.viewAll.noMatching')
            )}
          </Text>

          <View style={styles.grid}>
            {items.map((item) => (
              <TouchableOpacity
                key={item.id}
                style={[styles.gridCard, { backgroundColor: isDark ? '#16191E' : '#FFFFFF', borderColor: isDark ? '#262A32' : '#F1F5F9' }]}
                activeOpacity={0.88}
                onPress={() =>
                  setSelectedProfile({
                    id: item.id,
                    name: item.name,
                    age: item.age,
                    image: item.image,
                    subtitle: item.subtitle,
                  })
                }
              >
                <View style={[styles.imageWrapper, { backgroundColor: isDark ? '#1E2229' : '#F1F5F9' }]}>
                  {item.image ? (
                    <Image
                      source={{ uri: formatApiImageUrl(item.image) }}
                      style={styles.cardImage}
                    />
                  ) : (
                    <View style={[styles.cardImage, styles.imagePlaceholder, { backgroundColor: isDark ? '#262A32' : '#E2E8F0' }]}>
                      <Ionicons
                        name="person-outline"
                        size={40}
                        color="#94A3B8"
                      />
                    </View>
                  )}

                  {/* Render Badge based on type */}
                  {item.badgeType === "active" && (
                    <View style={styles.activePill}>
                      <View style={styles.greenDot} />
                      <Text style={styles.activePillText}>Online</Text>
                    </View>
                  )}

                  {item.badgeType === "distance" && item.badgeText && (
                    <View style={styles.distanceBadge}>
                      <Text style={styles.distanceBadgeText}>
                        {item.badgeText}
                      </Text>
                    </View>
                  )}

                  {item.badgeType === "match" && item.badgeText && (
                    <View style={styles.matchBadge}>
                      <Text style={styles.matchBadgeText}>
                        {item.badgeText}
                      </Text>
                    </View>
                  )}
                </View>

                <View style={styles.cardInfo}>
                  <Text style={[styles.cardName, { color: theme.text }]}>
                    {item.name}
                    {item.age !== null ? `, ${item.age}` : ""}
                  </Text>
                  {item.subtitle && (
                    <Text style={[styles.cardSubtitle, { color: isDark ? '#94A3B8' : '#6B7280' }]}>{item.subtitle}</Text>
                  )}
                </View>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>

        <PeopleProfileModal
          profile={selectedProfile}
          onClose={() => setSelectedProfile(null)}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  headerBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  backButton: {
    padding: 8,
  },
  headerTitleContainer: {
    alignItems: "center",
  },
  headerTitle: {
    fontFamily: "DM_Sans_700Bold",
    fontSize: 18,
    fontWeight: "700",
    color: "#111827",
  },
  headerCount: {
    fontFamily: "DM_Sans_400Regular",
    fontSize: 12,
    color: "#6B7280",
    marginTop: 2,
  },
  radiusRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: 10,
  },
  radiusLabel: {
    fontFamily: "DM_Sans_600SemiBold",
    fontSize: 12,
    marginRight: 8,
  },
  radiusChips: {
    gap: 6,
  },
  radiusChip: {
    height: 32,
    minWidth: 54,
    paddingHorizontal: 10,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  radiusChipActive: {
    backgroundColor: "#00A9BE",
    borderColor: "#00A9BE",
  },
  radiusChipText: {
    fontFamily: "DM_Sans_600SemiBold",
    fontSize: 12,
  },
  gridContainer: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 32,
  },
  gridDesc: {
    fontFamily: "DM_Sans_400Regular",
    fontSize: 13,
    color: "#6B7280",
    marginBottom: 16,
  },
  boldText: {
    fontFamily: "DM_Sans_700Bold",
    color: "#111827",
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  gridCard: {
    width: "48%",
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#F1F5F9",
    overflow: "hidden",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
  },
  imageWrapper: {
    width: "100%",
    height: 180,
    position: "relative",
    backgroundColor: "#F1F5F9",
  },
  cardImage: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  imagePlaceholder: {
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#E2E8F0",
  },
  activePill: {
    position: "absolute",
    top: 8,
    left: 8,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.65)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  greenDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#00E676",
    marginRight: 4,
  },
  activePillText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontFamily: "DM_Sans_500Medium",
  },
  distanceBadge: {
    position: "absolute",
    bottom: 8,
    left: 8,
    backgroundColor: "rgba(30, 41, 59, 0.85)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
  },
  distanceBadgeText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontFamily: "DM_Sans_500Medium",
  },
  matchBadge: {
    position: "absolute",
    bottom: 8,
    right: 8,
    backgroundColor: "#E91E63",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  matchBadgeText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontFamily: "DM_Sans_700Bold",
  },
  cardInfo: {
    padding: 10,
  },
  cardName: {
    fontFamily: "DM_Sans_700Bold",
    fontSize: 14,
    fontWeight: "700",
    color: "#111827",
  },
  cardSubtitle: {
    fontFamily: "DM_Sans_400Regular",
    fontSize: 11,
    color: "#6B7280",
    marginTop: 2,
  },
});
