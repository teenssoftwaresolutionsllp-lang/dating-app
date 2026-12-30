import React from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Linking,
  PanResponder,
} from "react-native";
import * as Location from "expo-location";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { HeaderStatusBar } from "@/components/HeaderStatusBar";
import { useTranslation } from "react-i18next";
import { CustomTabBar } from "@/components/CustomTabBar";
import { formatApiImageUrl } from "@/services/api";
import { socketService } from "@/services/socketService";
import {
  getPeopleCategories,
  type PeopleCategoriesResponse,
} from "@/services/matchApi";
import {
  PeopleProfileModal,
  type PeopleProfilePreview,
} from "@/components/PeopleProfileModal";
import { useTheme } from "@/hooks/use-theme";
import {
  getProfessionLabel,
  getReligionLabel,
  formatInterestsListLabel,
  formatTimeAgoLabel,
  formatDistanceBadgeLabel,
} from "@/utils/localizationHelpers";
import {
  getNearbyUsers,
  updateCurrentLocation,
  updateDatingPreferences,
  type NearbyUser,
} from "@/services/profileApi";
import {
  getStoredPartnerPreferences,
  updateStoredPartnerPreferences,
} from "@/constants/userProfile";

interface PeopleScreenProps {
  showTabBar?: boolean;
  showHeaderBar?: boolean;
}

export default function PeopleScreen({
  showTabBar = true,
  showHeaderBar = true,
}: PeopleScreenProps = {}) {
  const theme = useTheme();
  const isDark = theme.isDark;
  const { t } = useTranslation();
  const [categories, setCategories] =
    React.useState<PeopleCategoriesResponse | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [selectedProfile, setSelectedProfile] =
    React.useState<PeopleProfilePreview | null>(null);
  const [liveNearbyUsers, setLiveNearbyUsers] =
    React.useState<NearbyUser[] | null>(null);
  const [locationStatus, setLocationStatus] =
    React.useState<{
      type: "loading" | "active" | "permission" | "error";
      message: string;
    } | null>({ type: "loading", message: t("people.updatingLocation") });
  const storedPartnerPreferences = getStoredPartnerPreferences();
  const [minDistanceKm, setMinDistanceKm] = React.useState(1);
  const [maxDistanceKm, setMaxDistanceKm] = React.useState(
    [1, 5, 10, 25, 50].includes(storedPartnerPreferences.maxDistanceKm)
      ? storedPartnerPreferences.maxDistanceKm
      : 50,
  );
  const [isRadiusLoading, setIsRadiusLoading] = React.useState(false);
  const [rangeTrackWidth, setRangeTrackWidth] = React.useState(0);
  const rangeTrackRef = React.useRef<View>(null);
  const rangeTrackPageX = React.useRef(0);

  const openProfile = (
    user: {
      id: string;
      name: string;
      age: number | null;
      image?: { uri: string };
    },
    subtitle?: string,
  ) => {
    setSelectedProfile({
      id: user.id,
      name: user.name,
      age: user.age,
      image: user.image?.uri ?? null,
      subtitle,
    });
  };

  const refreshLiveLocation = React.useCallback(async () => {
    setLocationStatus({
      type: "loading",
      message: t("people.updatingLocation"),
    });
    try {
      let permission = await Location.getForegroundPermissionsAsync();
      if (permission.status !== "granted") {
        permission = await Location.requestForegroundPermissionsAsync();
      }
      const { status } = permission;
      if (status !== "granted") {
        setLiveNearbyUsers([]);
        setLocationStatus({
          type: "permission",
          message: "Allow location access to see nearby people",
        });
        return;
      }

      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
        mayShowUserSettingsDialog: true,
      });
      await updateCurrentLocation(
        position.coords.latitude,
        position.coords.longitude,
        position.coords.accuracy ?? undefined,
      );

      const nearby = await getNearbyUsers(
        maxDistanceKm,
        1,
        30,
        minDistanceKm,
        maxDistanceKm,
      );
      setLiveNearbyUsers(nearby);
      setLocationStatus({
        type: "active",
        message: t("people.locationActive"),
      });
    } catch (error: any) {
      setLiveNearbyUsers([]);
      const permission = await Location.getForegroundPermissionsAsync().catch(
        () => null,
      );
      if (permission && permission.status !== "granted") {
        setLocationStatus({
          type: "permission",
          message: "Allow location access to see nearby people",
        });
        return;
      }
      setLocationStatus({
        type: "error",
        message:
          error?.status === 404
            ? t("people.locationServiceUnavailable")
            : t("people.locationUnavailable"),
      });
    }
  }, [t, minDistanceKm, maxDistanceKm]);

  const changeDistanceRange = async (
    nextMin: number,
    nextMax: number,
  ) => {
    if (isRadiusLoading) return;
    setMinDistanceKm(nextMin);
    setMaxDistanceKm(nextMax);
    setIsRadiusLoading(true);
    updateStoredPartnerPreferences({ maxDistanceKm: nextMax });
    try {
      await updateDatingPreferences({ maxDistanceKm: nextMax });
      const nearby = await getNearbyUsers(
        nextMax,
        1,
        30,
        nextMin,
        nextMax,
      );
      setLiveNearbyUsers(nearby);
    } catch {
      setLiveNearbyUsers([]);
    } finally {
      setIsRadiusLoading(false);
    }
  };

  const persistDistanceRange = React.useCallback(async (
    nextMin: number,
    nextMax: number,
  ) => {
    await changeDistanceRange(nextMin, nextMax);
  }, [changeDistanceRange]);

  const createRangeResponder = (handle: "min" | "max") =>
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (event) => {
        rangeTrackRef.current?.measure((_x, _y, _width, _height, pageX) => {
          rangeTrackPageX.current = pageX;
        });
        const relativeX =
          event.nativeEvent.pageX - rangeTrackPageX.current;
        if (rangeTrackWidth > 0) {
          const nextValue = Math.round(
            1 + (relativeX / rangeTrackWidth) * 49,
          );
          if (handle === "min") {
            setMinDistanceKm(Math.min(maxDistanceKm, Math.max(1, nextValue)));
          } else {
            setMaxDistanceKm(Math.max(minDistanceKm, Math.min(50, nextValue)));
          }
        }
      },
      onPanResponderMove: (event) => {
        if (rangeTrackWidth <= 0) return;
        const relativeX =
          event.nativeEvent.pageX - rangeTrackPageX.current;
        const nextValue = Math.round(
          1 + (relativeX / rangeTrackWidth) * 49,
        );
        if (handle === "min") {
          setMinDistanceKm(Math.min(maxDistanceKm, Math.max(1, nextValue)));
        } else {
          setMaxDistanceKm(Math.max(minDistanceKm, Math.min(50, nextValue)));
        }
      },
      onPanResponderRelease: async () => {
        await persistDistanceRange(
          handle === "min" ? minDistanceKm : Math.min(minDistanceKm, maxDistanceKm),
          handle === "max" ? maxDistanceKm : Math.max(minDistanceKm, maxDistanceKm),
        );
      },
    });

  const minRangeResponder = React.useMemo(
    () => createRangeResponder("min"),
    [rangeTrackWidth, minDistanceKm, maxDistanceKm, persistDistanceRange],
  );
  const maxRangeResponder = React.useMemo(
    () => createRangeResponder("max"),
    [rangeTrackWidth, minDistanceKm, maxDistanceKm, persistDistanceRange],
  );

  React.useEffect(() => {
    let isMounted = true;

    getPeopleCategories()
      .then((res) => {
        if (isMounted) setCategories(res);
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    const initialLocationTimer = setTimeout(() => {
      void refreshLiveLocation();
    }, 0);

    return () => {
      isMounted = false;
      clearTimeout(initialLocationTimer);
    };
  }, [refreshLiveLocation]);

  const navigateToViewAll = (sectionId: string, title: string) => {
    router.push({
      pathname: "/view-all",
      params: { sectionId, title },
    });
  };

  const emptyMessage = isLoading
    ? t('people.loadingPeople')
    : categories
      ? t('people.noMatchingPeople')
      : t('people.noMatchingPeople');
  const renderEmptyMessage = (users: unknown[]) =>
    users.length === 0 ? (
      <Text style={[styles.emptyListText, { color: theme.subtext }]}>{emptyMessage}</Text>
    ) : null;

  const activeUsers = (categories?.active ?? []).map((u) => ({
    id: u.id,
    name: u.name,
    age: u.age,
    image: u.image ? { uri: formatApiImageUrl(u.image) } : undefined,
    isOnline: u.isOnline,
  }));

  const nearYouUsers = (liveNearbyUsers ?? []).map((u) => ({
    id: u.userId,
    name: u.name,
    age: u.age,
    location: u.city || u.distanceLabel,
    distance: u.distanceLabel,
    image: u.image ? { uri: formatApiImageUrl(u.image) } : undefined,
    isOnline: u.isOnline,
  }));

  const youMayLikeUsers = (categories?.youMayLike ?? []).map((u) => ({
    id: u.id,
    name: u.name,
    age: u.age,
    profession: u.profession,
    matchPercentage: u.matchPercentage,
    image: u.image ? { uri: formatApiImageUrl(u.image) } : undefined,
  }));

  const similarInterestUsers = (categories?.similarInterest ?? []).map((u) => ({
    id: u.id,
    name: u.name,
    age: u.age,
    interest: u.interest,
    image: u.image ? { uri: formatApiImageUrl(u.image) } : undefined,
  }));

  const sameReligionUsers = (categories?.sameReligion ?? []).map((u) => ({
    id: u.id,
    name: u.name,
    age: u.age,
    religion: u.religion,
    image: u.image ? { uri: formatApiImageUrl(u.image) } : undefined,
  }));

  const recentlyActiveUsers = (categories?.recentlyActive ?? []).map((u) => ({
    id: u.id,
    name: u.name,
    age: u.age,
    timeAgo: u.timeAgo,
    image: u.image ? { uri: formatApiImageUrl(u.image) } : undefined,
  }));

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <View style={[styles.mainContainer, { backgroundColor: theme.background }]}>
        {showHeaderBar && <HeaderStatusBar title={t('people.title')} />}

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {/* Section 1: Active */}
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>{t('people.active')}</Text>
            <TouchableOpacity
              onPress={() => navigateToViewAll("active", t('people.active'))}
              activeOpacity={0.7}
            >
              <Text style={styles.viewAllText}>{t('people.viewAll')}</Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizontalList}
          >
            {renderEmptyMessage(activeUsers)}
            {activeUsers.map((user) => (
              <TouchableOpacity
                key={user.id}
                style={styles.activeUserItem}
                activeOpacity={0.8}
                onPress={() => openProfile(user, t('people.activeNow'))}
              >
                <View style={styles.avatarBorderRing}>
                  <Image source={user.image} style={styles.activeAvatarImage} />
                </View>
                <Text style={[styles.userNameText, { color: theme.text }]}>
                  {user.name}, {user.age}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Section 2: People Near You */}
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>{t('people.peopleNearYou')}</Text>
            <TouchableOpacity
              onPress={() => navigateToViewAll("near_you", t('people.peopleNearYou'))}
              activeOpacity={0.7}
            >
              <Text style={styles.viewAllText}>{t('people.viewAll')}</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.radiusRow}>
            <Text style={[styles.radiusLabel, { color: theme.subtext }]}>Distance range</Text>
            <Text style={[styles.rangeValueText, { color: theme.text }]}>
              {minDistanceKm} km - {maxDistanceKm} km
            </Text>
            <View
              ref={rangeTrackRef}
              style={styles.rangeTrack}
              onLayout={(event) => setRangeTrackWidth(event.nativeEvent.layout.width)}
            >
              <View style={styles.rangeTrackBase} />
              <View
                style={[
                  styles.rangeTrackFill,
                  {
                    left: `${((minDistanceKm - 1) / 49) * 100}%`,
                    width: `${((maxDistanceKm - minDistanceKm) / 49) * 100}%`,
                  },
                ]}
              />
              <View
                {...minRangeResponder.panHandlers}
                style={[
                  styles.rangeThumb,
                  {
                    left: `${((minDistanceKm - 1) / 49) * 100}%`,
                    backgroundColor: isDark ? "#67E8F9" : "#00BCD4",
                  },
                ]}
              />
              <View
                {...maxRangeResponder.panHandlers}
                style={[
                  styles.rangeThumb,
                  {
                    left: `${((maxDistanceKm - 1) / 49) * 100}%`,
                    backgroundColor: isDark ? "#67E8F9" : "#00BCD4",
                  },
                ]}
              />
            </View>
          </View>

          {locationStatus && locationStatus.type !== "active" ? (
            <View
              style={[
                styles.locationBanner,
                {
                  backgroundColor:
                    locationStatus.type === "permission"
                      ? isDark ? "#3A2A12" : "#FFF7ED"
                      : isDark ? "#3A1F25" : "#FFF1F2",
                  borderColor:
                    locationStatus.type === "permission"
                      ? "#F59E0B"
                      : "#FB7185",
                },
              ]}
            >
              <View
                style={[
                  styles.locationBannerIcon,
                  {
                    backgroundColor:
                      locationStatus.type === "permission"
                        ? "#FFEDD5"
                        : "#E2E8F0",
                  },
                ]}
              >
                <Ionicons
                  name={
                    locationStatus.type === "loading"
                      ? "locate"
                      : "location-outline"
                  }
                  size={18}
                  color={
                    locationStatus.type === "permission"
                      ? "#EA580C"
                      : "#64748B"
                  }
                />
              </View>
              <Text numberOfLines={2} style={[styles.locationBannerText, { color: theme.text }]}>
                {locationStatus.type === "permission"
                  ? "Allow location access to see nearby people"
                  : locationStatus.message}
              </Text>
              {locationStatus.type === "permission" ? (
                <TouchableOpacity
                  style={styles.locationBannerAction}
                  activeOpacity={0.75}
                  onPress={() => void Linking.openSettings()}
                >
                  <Text style={styles.locationBannerActionText}>Open Settings</Text>
                </TouchableOpacity>
              ) : locationStatus.type === "error" ? (
                <TouchableOpacity
                  style={styles.locationBannerAction}
                  activeOpacity={0.75}
                  onPress={() => void refreshLiveLocation()}
                >
                  <Text style={styles.locationBannerActionText}>{t("people.retry")}</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          ) : null}

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizontalList}
          >
            {renderEmptyMessage(nearYouUsers)}
            {nearYouUsers.map((user) => (
              <TouchableOpacity
                key={user.id}
                style={styles.cardItem}
                activeOpacity={0.85}
                onPress={() =>
                  openProfile(user, user.location || undefined)
                }
              >
                <View style={[styles.cardImageContainer, isDark && { backgroundColor: '#1E2024' }]}>
                  <Image source={user.image} style={styles.cardImage} />
                  {user.isOnline && (
                    <View style={styles.onlineStatusDot} />
                  )}
                  <View style={styles.distanceBadge}>
                    <Text style={styles.distanceBadgeText}>
                      {formatDistanceBadgeLabel(user.distance)}
                    </Text>
                  </View>
                </View>
                <Text style={[styles.cardNameText, { color: theme.text }]}>
                  {user.name}{typeof user.age === "number" && user.age > 0 ? `, ${user.age}` : ""}
                </Text>
                {user.location ? (
                  <Text style={[styles.cardSubtitleText, { color: theme.subtext }]}>{user.location}</Text>
                ) : null}
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Section 3: You May Like */}
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>{t('people.youMayLike')}</Text>
            <TouchableOpacity
              onPress={() => navigateToViewAll("you_may_like", t('people.youMayLike'))}
              activeOpacity={0.7}
            >
              <Text style={styles.viewAllText}>{t('people.viewAll')}</Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizontalList}
          >
            {renderEmptyMessage(youMayLikeUsers)}
            {youMayLikeUsers.map((user) => (
              <TouchableOpacity
                key={user.id}
                style={styles.cardItem}
                activeOpacity={0.85}
                onPress={() =>
                  openProfile(
                    user,
                    user.profession ? getProfessionLabel(user.profession, t) : undefined,
                  )
                }
              >
                <View style={[styles.cardImageContainer, isDark && { backgroundColor: '#1E2024' }]}>
                  <Image source={user.image} style={styles.cardImage} />
                  <View style={styles.matchBadge}>
                    <Text style={styles.matchPercentageText}>
                      {user.matchPercentage}%
                    </Text>
                    <Text style={styles.matchLabelText}>{t('common.match')}</Text>
                  </View>
                </View>
                <Text style={[styles.cardNameText, { color: theme.text }]}>
                  {user.name}, {user.age}
                </Text>
                {user.profession ? (
                  <Text style={[styles.cardSubtitleText, { color: theme.subtext }]}>
                    {getProfessionLabel(user.profession, t)}
                  </Text>
                ) : null}
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Section 4: Similar Interest */}
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>{t('people.similarInterests')}</Text>
            <TouchableOpacity
              onPress={() =>
                navigateToViewAll("similar_interest", t('people.similarInterests'))
              }
              activeOpacity={0.7}
            >
              <Text style={styles.viewAllText}>{t('people.viewAll')}</Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizontalList}
          >
            {renderEmptyMessage(similarInterestUsers)}
            {similarInterestUsers.map((user) => (
              <TouchableOpacity
                key={user.id}
                style={styles.circleUserItem}
                activeOpacity={0.85}
                onPress={() =>
                  openProfile(
                    user,
                    user.interest ? formatInterestsListLabel(user.interest, t) : undefined,
                  )
                }
              >
                <View style={[styles.circleAvatarWrapper, isDark && { backgroundColor: '#1E2024' }]}>
                  <Image source={user.image} style={styles.circleAvatarImage} />
                </View>
                <Text style={[styles.userNameText, { color: theme.text }]}>
                  {user.name}, {user.age}
                </Text>
                {user.interest ? (
                  <Text style={[styles.circleSubtitleText, { color: theme.subtext }]}>
                    {formatInterestsListLabel(user.interest, t)}
                  </Text>
                ) : null}
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Section 5: Same Religion */}
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>{t('people.sameReligion')}</Text>
            <TouchableOpacity
              onPress={() =>
                navigateToViewAll("same_religion", t('people.sameReligion'))
              }
              activeOpacity={0.7}
            >
              <Text style={styles.viewAllText}>{t('people.viewAll')}</Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizontalList}
          >
            {renderEmptyMessage(sameReligionUsers)}
            {sameReligionUsers.map((user) => (
              <TouchableOpacity
                key={user.id}
                style={styles.circleUserItem}
                activeOpacity={0.85}
                onPress={() =>
                  openProfile(
                    user,
                    user.religion ? getReligionLabel(user.religion, t) : undefined,
                  )
                }
              >
                <View style={[styles.circleAvatarWrapper, isDark && { backgroundColor: '#1E2024' }]}>
                  <Image source={user.image} style={styles.circleAvatarImage} />
                </View>
                <Text style={[styles.userNameText, { color: theme.text }]}>
                  {user.name}, {user.age}
                </Text>
                {user.religion ? (
                  <Text style={[styles.circleSubtitleText, { color: theme.subtext }]}>
                    {getReligionLabel(user.religion, t)}
                  </Text>
                ) : null}
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Section 6: Recently Active */}
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>{t('people.recentlyActive')}</Text>
            <TouchableOpacity
              onPress={() =>
                navigateToViewAll("recently_active", t('people.recentlyActive'))
              }
              activeOpacity={0.7}
            >
              <Text style={styles.viewAllText}>{t('people.viewAll')}</Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizontalList}
          >
            {renderEmptyMessage(recentlyActiveUsers)}
            {recentlyActiveUsers.map((user) => (
              <TouchableOpacity
                key={user.id}
                style={styles.circleUserItem}
                activeOpacity={0.85}
                onPress={() =>
                  openProfile(
                    user,
                    user.timeAgo ? formatTimeAgoLabel(user.timeAgo, t) : undefined,
                  )
                }
              >
                <View style={[styles.circleAvatarWrapper, isDark && { backgroundColor: '#1E2024' }]}>
                  <Image source={user.image} style={styles.circleAvatarImage} />
                </View>
                <Text style={[styles.userNameText, { color: theme.text }]}>
                  {user.name}, {user.age}
                </Text>
                <Text style={[styles.circleSubtitleText, { color: theme.subtext }]}>
                  {formatTimeAgoLabel(user.timeAgo, t)}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </ScrollView>

        <PeopleProfileModal
          profile={selectedProfile}
          onClose={() => setSelectedProfile(null)}
        />

        {showTabBar && <CustomTabBar />}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  mainContainer: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  scrollContent: {
    paddingBottom: 24,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    marginTop: 20,
    marginBottom: 12,
  },
  sectionTitle: {
    fontFamily: "DM_Sans_700Bold",
    fontSize: 18,
    fontWeight: "700",
    color: "#111827",
  },
  viewAllText: {
    fontFamily: "DM_Sans_500Medium",
    fontSize: 13,
    fontWeight: "600",
    color: "#00BCD4",
  },
  horizontalList: {
    paddingHorizontal: 16,
    paddingBottom: 6,
  },
  emptyListText: {
    fontFamily: "DM_Sans_400Regular",
    fontSize: 13,
    color: "#8E8E93",
    paddingHorizontal: 4,
    paddingVertical: 12,
  },
  locationBanner: {
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 2,
    minHeight: 58,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 9,
    flexDirection: "row",
    alignItems: "center",
  },
  locationBannerIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  locationBannerText: {
    flex: 1,
    fontFamily: "DM_Sans_500Medium",
    fontSize: 13,
    lineHeight: 18,
  },
  locationBannerAction: {
    marginLeft: 8,
    borderRadius: 10,
    backgroundColor: "#00BCD4",
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  locationBannerActionText: {
    fontFamily: "DM_Sans_700Bold",
    fontSize: 12,
    color: "#FFFFFF",
  },
  radiusRow: {
    flexDirection: "column",
    paddingHorizontal: 20,
    marginBottom: 4,
  },
  radiusLabel: {
    fontFamily: "DM_Sans_600SemiBold",
    fontSize: 12,
    marginRight: 8,
    marginBottom: 6,
  },
  rangeRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 6,
  },
  rangeLabel: {
    fontFamily: "DM_Sans_500Medium",
    fontSize: 11,
    width: 34,
  },
  rangeChipDisabled: {
    opacity: 0.35,
  },
  rangeValueText: {
    fontFamily: "DM_Sans_700Bold",
    fontSize: 13,
    marginBottom: 8,
  },
  rangeTrack: {
    width: "100%",
    height: 44,
    justifyContent: "center",
  },
  rangeTrackBase: {
    position: "absolute",
    left: 0,
    right: 0,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#CBD5E1",
  },
  rangeTrackFill: {
    position: "absolute",
    height: 4,
    borderRadius: 2,
    backgroundColor: "#00BCD4",
  },
  rangeThumb: {
    position: "absolute",
    width: 18,
    height: 18,
    marginLeft: -9,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: "#FFFFFF",
    elevation: 3,
  },
  radiusChip: {
    height: 32,
    minWidth: 54,
    paddingHorizontal: 10,
    marginRight: 6,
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
  /* Active Users Section Styles */
  activeUserItem: {
    alignItems: "center",
    marginHorizontal: 8,
    width: 72,
  },
  avatarBorderRing: {
    width: 66,
    height: 66,
    borderRadius: 33,
    borderWidth: 2.5,
    borderColor: "#00E676",
    padding: 2,
    justifyContent: "center",
    alignItems: "center",
  },
  activeAvatarImage: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#E2E8F0",
  },
  userNameText: {
    fontFamily: "DM_Sans_700Bold",
    fontSize: 13,
    fontWeight: "700",
    color: "#111827",
    marginTop: 6,
    textAlign: "center",
  },
  /* Circle User Items (Similar Interest, Same Religion, Recently Active) */
  circleUserItem: {
    alignItems: "center",
    marginHorizontal: 8,
    width: 72,
  },
  circleAvatarWrapper: {
    width: 64,
    height: 64,
    borderRadius: 32,
    overflow: "hidden",
    backgroundColor: "#F1F5F9",
    justifyContent: "center",
    alignItems: "center",
  },
  circleAvatarImage: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  circleSubtitleText: {
    fontFamily: "DM_Sans_400Regular",
    fontSize: 11,
    color: "#8E8E93",
    marginTop: 2,
    textAlign: "center",
  },
  /* Cards Styles for Near You / You May Like */
  cardItem: {
    width: 115,
    marginHorizontal: 6,
  },
  cardImageContainer: {
    width: 115,
    height: 140,
    borderRadius: 16,
    overflow: "hidden",
    position: "relative",
    backgroundColor: "#F1F5F9",
  },
  cardImage: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  distanceBadge: {
    position: "absolute",
    bottom: 8,
    alignSelf: "center",
    backgroundColor: "rgba(15, 23, 42, 0.75)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  distanceBadgeText: {
    fontFamily: "DM_Sans_500Medium",
    fontSize: 10,
    color: "#FFFFFF",
    fontWeight: "600",
  },
  onlineStatusDot: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#00E676",
    borderWidth: 2,
    borderColor: "#FFFFFF",
  },
  matchBadge: {
    position: "absolute",
    bottom: 8,
    right: 8,
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#E91E63",
    justifyContent: "center",
    alignItems: "center",
    padding: 2,
    elevation: 3,
    shadowColor: "#E91E63",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.4,
    shadowRadius: 3,
  },
  matchPercentageText: {
    fontFamily: "DM_Sans_700Bold",
    fontSize: 10,
    fontWeight: "700",
    color: "#FFFFFF",
    lineHeight: 12,
  },
  matchLabelText: {
    fontFamily: "DM_Sans_400Regular",
    fontSize: 8,
    color: "#FFFFFF",
    lineHeight: 10,
  },
  cardNameText: {
    fontFamily: "DM_Sans_700Bold",
    fontSize: 13,
    fontWeight: "700",
    color: "#111827",
    marginTop: 6,
  },
  cardSubtitleText: {
    fontFamily: "DM_Sans_400Regular",
    fontSize: 11,
    color: "#8E8E93",
    marginTop: 2,
  },
});
