import { router } from "expo-router";
import { useEffect, useState } from "react";
import {
  Animated,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from 'react-i18next';
import { OnboardingHeader } from '@/components/onboarding-header';
import { OnboardingFooter } from '@/components/onboarding-footer';
import {
  getOnboardingPartnerDraft,
  updateOnboardingPartnerDraft,
} from '@/constants/userProfile';
import { updateDatingPreferences, getCurrentProfile, CatalogItem, getInterestsCatalog } from '@/services/profileApi';
import { useNavigationSubmitLock } from '@/utils/navigationGuard';
import {
  getInterestLabel,
  getReligionLabel as getLocalizedReligion,
} from '@/utils/localizationHelpers';

const DEFAULT_PARTNER_INTERESTS = [
  "Photography",
  "Hiking & Outdoors",
  "Coffee & Cafes",
  "Cooking & Foodie",
  "Live Music & Concerts",
  "Fitness & Gym",
  "Reading & Books",
  "Tech & Coding",
  "Travel & Backpacking",
  "Gaming & Esports",
  "Yoga & Meditation",
  "Art & Museums",
  "Movies & Cinema",
];

export default function IdealMatchScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const isDark = Boolean(theme.isDark);
  const insets = useSafeAreaInsets();

  const initialPartnerDraft = getOnboardingPartnerDraft();
  const initialDistance = initialPartnerDraft.maxDistanceLabel
    ? initialPartnerDraft.maxDistanceLabel
    : typeof initialPartnerDraft.maxDistanceKm === 'number'
      ? `${initialPartnerDraft.maxDistanceKm} km`
      : null;
  const initialReligion =
    Array.isArray(initialPartnerDraft.religionPreferences) &&
      initialPartnerDraft.religionPreferences[0]
      ? initialPartnerDraft.religionPreferences[0]
      : "";
  const initialInterests = Array.isArray(
    initialPartnerDraft.preferredInterests,
  )
    ? initialPartnerDraft.preferredInterests
    : [];

  // Age state (18 to 55)
  const [maxAge, setMaxAge] = useState(
    typeof initialPartnerDraft.maxAge === 'number'
      ? initialPartnerDraft.maxAge
      : 35,
  );
  const [trackWidth, setTrackWidth] = useState(240);

  // Distance state
  const distanceOptions = ["5 km", "10 km", "25 km", "50 km", "Any Where"];
  const [selectedDistance, setSelectedDistance] = useState<string | null>(
    initialDistance,
  );

  // Partner Religion state
  const religionOptions = [
    "Open to all",
    "Hindu",
    "Muslim",
    "Christian",
    "Sikh",
    "Jain",
    "Buddhist",
    "Spiritual - not religious",
    "Agnostic",
    "Atheist",
    "Other",
  ];
  const [selectedReligion, setSelectedReligion] = useState<string>(
    initialReligion,
  );
  const [religionModalVisible, setReligionModalVisible] = useState(false);

  const getReligionLabel = (rel: string) => {
    return getLocalizedReligion(rel, t);
  };

  const getDistanceLabel = (dist: string) => {
    if (dist && dist.toLowerCase().replace(/\s+/g, '') === 'anywhere') {
      return t('onboarding.steps.idealMatch.anywhere');
    }
    return dist;
  };

  const [interestsCatalog, setInterestsCatalog] = useState<CatalogItem[]>([]);
  const [selectedInterests, setSelectedInterests] = useState<string[]>(
    initialInterests,
  );

  useEffect(() => {
    getInterestsCatalog().then(setInterestsCatalog);
  }, []);

  const interestsList =
    interestsCatalog.length > 0
      ? interestsCatalog.map((interest) => interest.name)
      : DEFAULT_PARTNER_INTERESTS;

  const [error, setError] = useState<'distance' | 'religion' | 'interests' | null>(null);
  const [shakeAnim] = useState(() => new Animated.Value(0));

  const triggerShake = () => {
    shakeAnim.setValue(0);
    Animated.sequence([
      Animated.timing(shakeAnim, {
        toValue: -8,
        duration: 50,
        useNativeDriver: true,
      }),
      Animated.timing(shakeAnim, {
        toValue: 8,
        duration: 50,
        useNativeDriver: true,
      }),
      Animated.timing(shakeAnim, {
        toValue: -6,
        duration: 50,
        useNativeDriver: true,
      }),
      Animated.timing(shakeAnim, {
        toValue: 6,
        duration: 50,
        useNativeDriver: true,
      }),
      Animated.timing(shakeAnim, {
        toValue: -3,
        duration: 40,
        useNativeDriver: true,
      }),
      Animated.timing(shakeAnim, {
        toValue: 3,
        duration: 40,
        useNativeDriver: true,
      }),
      Animated.timing(shakeAnim, {
        toValue: 0,
        duration: 40,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const toggleInterest = (interest: string) => {
    const updated = selectedInterests.includes(interest)
      ? selectedInterests.filter((item) => item !== interest)
      : [...selectedInterests, interest];
    setSelectedInterests(updated);
    updateOnboardingPartnerDraft({ preferredInterests: updated });
    if (error === 'interests') {
      setError(null);
    }
  };

  const handleSliderTouch = (touchX: number) => {
    if (trackWidth <= 0) return;
    const clampedX = Math.max(0, Math.min(touchX, trackWidth));
    const ratio = clampedX / trackWidth;
    const calculatedAge = Math.round(18 + ratio * (55 - 18));
    const finalAge = Math.max(18, Math.min(55, calculatedAge));
    setMaxAge(finalAge);
    updateOnboardingPartnerDraft({ maxAge: finalAge });
  };

  // Slider pan responder for age
  const [panResponder] = useState(() =>
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (evt) => {
        handleSliderTouch(evt.nativeEvent.locationX);
      },
      onPanResponderMove: (evt) => {
        handleSliderTouch(evt.nativeEvent.locationX);
      },
    }),
  );

  const isComplete = Boolean(
    selectedDistance && selectedReligion && selectedInterests.length > 0,
  );

  const [isSubmitting, setIsSubmitting] = useState(false);
  const navLock = useNavigationSubmitLock();

  const handleNext = async () => {
    if (!selectedDistance) {
      setError('distance');
      triggerShake();
      return;
    }
    if (!selectedReligion) {
      setError('religion');
      triggerShake();
      return;
    }
    if (selectedInterests.length === 0) {
      setError('interests');
      triggerShake();
      return;
    }
    if (isSubmitting || !navLock.tryAcquire()) return;

    setIsSubmitting(true);
    let didNavigate = false;

    try {
      const distanceNum = selectedDistance
        ? parseInt(selectedDistance.replace(/\D/g, ''), 10) || 50
        : 50;

      updateOnboardingPartnerDraft({
        minAge: 18,
        maxAge: maxAge || 35,
        maxDistanceKm: distanceNum,
        maxDistanceLabel: selectedDistance,
        religionPreferences: selectedReligion
          ? [selectedReligion]
          : ['Open to all'],
        preferredInterests: selectedInterests,
      });

    const preferredInterestIds = selectedInterests
      .map(
        (name) =>
          interestsCatalog.find(
            (c) => c.name.toLowerCase() === name.toLowerCase(),
          )?.id,
      )
      .filter((id): id is number => typeof id === 'number');

    await updateDatingPreferences({
      maxAge: maxAge || 35,
      minAge: 18,
      maxDistanceKm: distanceNum,
      religionPreferences: selectedReligion
        ? [selectedReligion]
        : undefined,
      ...(preferredInterestIds.length > 0 ? { preferredInterestIds } : {}),
    });

      // Get gender from database
      const profile = await getCurrentProfile();

      if (profile?.gender?.toLowerCase() === 'male') {
        router.push('/(onboarding)/subscription' as any);
      } else {
        router.push('/(onboarding)/ready' as any);
      }
      didNavigate = true;

    } catch (error) {
      console.error('Error completing ideal match:', error);
    } finally {
      setIsSubmitting(false);
      if (didNavigate) {
        navLock.releaseAfterTransition();
      } else {
        navLock.releaseImmediately();
      }
    }
  };

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/looking-for");
    }
  };

  // Slider progress ratio
  const sliderProgress = (maxAge - 18) / (55 - 18);

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.background }]}
      edges={["top", "bottom", "left", "right"]}
    >
      <View style={styles.responsiveContainer}>
        <OnboardingHeader progress={0.85} />

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <Text style={[styles.title, { color: theme.text }]}>
            {t('onboarding.steps.idealMatch.title')}
          </Text>
          <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
            {t('onboarding.steps.idealMatch.subtitle')}
          </Text>

          {/* 1. Age Section */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              {t('onboarding.steps.idealMatch.ageTitle')}
            </Text>
            <Text
              style={[styles.preferredAgeLabel, { color: theme.textSecondary }]}
            >
              {t('onboarding.steps.idealMatch.preferredAge', { age: maxAge })}
            </Text>

            <View style={styles.sliderRow}>
              <Text style={[styles.sliderLimitText, { color: theme.text }]}>
                18
              </Text>
              <View
                style={[
                  styles.sliderTrackWrapper,
                  Platform.OS === "web" && ({ cursor: "pointer" } as any),
                ]}
                onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}
                {...panResponder.panHandlers}
              >
                <View
                  style={[
                    styles.sliderTrackBg,
                    { backgroundColor: isDark ? "#333333" : "#E0E0E0" },
                  ]}
                >
                  <View
                    style={[
                      styles.sliderTrackFill,
                      {
                        width: `${sliderProgress * 100}%`,
                        backgroundColor: theme.primaryButton,
                      },
                    ]}
                  />
                </View>
                {/* Slider Thumb Handle */}
                <View
                  style={[
                    styles.sliderThumb,
                    {
                      left: `${sliderProgress * 100}%`,
                      backgroundColor: theme.primaryButton,
                      borderColor: isDark ? "#000000" : "#FFFFFF",
                    },
                  ]}
                />
              </View>
              <Text style={[styles.sliderLimitText, { color: theme.text }]}>
                55
              </Text>
            </View>
          </View>

          {/* 2. Distance Section */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>
                {t('onboarding.steps.idealMatch.distanceTitle')}
              </Text>
              {error === 'distance' && (
                <Animated.Text
                  style={[
                    styles.errorMessage,
                    {
                      transform: [{ translateX: shakeAnim }],
                    },
                  ]}
                >
                  {t('onboarding.steps.idealMatch.distanceError')}
                </Animated.Text>
              )}
            </View>
            <View style={styles.distanceList}>
              {distanceOptions.map((dist) => {
                const isSelected = selectedDistance === dist;
                return (
                  <Pressable
                    key={dist}
                    onPress={() => {
                      setSelectedDistance(dist);
                      const distanceNum = dist ? parseInt(dist.replace(/\D/g, ''), 10) || 50 : 50;
                      updateOnboardingPartnerDraft({
                        maxDistanceKm: distanceNum,
                        maxDistanceLabel: dist,
                      });
                      if (error === 'distance') setError(null);
                    }}
                    style={[
                      styles.radioContainer,
                      Platform.OS === "web" && ({ cursor: "pointer" } as any),
                    ]}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: isSelected }}
                  >
                    <View
                      style={[
                        styles.radioCircle,
                        {
                          borderColor: isSelected
                            ? theme.primaryButton
                            : theme.border,
                        },
                      ]}
                    >
                      {isSelected && (
                        <View
                          style={[
                            styles.radioInnerCircle,
                            { backgroundColor: theme.primaryButton },
                          ]}
                        />
                      )}
                    </View>
                    <Text style={[styles.optionText, { color: theme.text }]}>
                      {getDistanceLabel(dist)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* 3. Partner Religion / Community Section */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>
                {t('onboarding.steps.idealMatch.religionTitle')}
              </Text>
              {error === 'religion' && (
                <Animated.Text
                  style={[
                    styles.errorMessage,
                    {
                      transform: [{ translateX: shakeAnim }],
                    },
                  ]}
                >
                  {t('onboarding.steps.idealMatch.religionError')}
                </Animated.Text>
              )}
            </View>
            <Pressable
              onPress={() => setReligionModalVisible(true)}
              style={[
                styles.selectBox,
                {
                  borderColor:
                    error === 'religion'
                      ? '#FF3B30'
                      : selectedReligion
                        ? theme.primaryButton
                        : isDark
                          ? "#3E4044"
                          : "#B9B9B9",
                  backgroundColor: isDark ? theme.backgroundElement : "#FFFFFF",
                },
                Platform.OS === "web" && ({ cursor: "pointer" } as any),
              ]}
              accessibilityRole="button"
            >
              <Text
                style={[
                  styles.selectBoxText,
                  {
                    color: selectedReligion ? theme.text : theme.textSecondary,
                    fontFamily: selectedReligion
                      ? "DM_Sans_500Medium"
                      : "DM_Sans_400Regular",
                  },
                ]}
              >
                {selectedReligion ? getReligionLabel(selectedReligion) : t('onboarding.steps.idealMatch.religionPlaceholder')}
              </Text>
              <Ionicons
                name="chevron-down"
                size={20}
                color={
                  error === 'religion'
                    ? '#FF3B30'
                    : selectedReligion
                      ? theme.primaryButton
                      : theme.textSecondary
                }
              />
            </Pressable>
          </View>

          {/* 4. Partner Interests Section */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>
                {t('onboarding.steps.idealMatch.interestsTitle')}
              </Text>
              {error === 'interests' && (
                <Animated.Text
                  style={[
                    styles.errorMessage,
                    {
                      transform: [{ translateX: shakeAnim }],
                    },
                  ]}
                >
                  {t('onboarding.steps.idealMatch.interestsError')}
                </Animated.Text>
              )}
            </View>
            <View style={styles.chipsContainer}>
              {interestsList.map((interest) => {
                const isSelected = selectedInterests.includes(interest);
                return (
                  <Pressable
                    key={interest}
                    onPress={() => toggleInterest(interest)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: isSelected
                          ? theme.primaryButton
                          : isDark
                            ? theme.backgroundElement
                            : "#FFFFFF",
                        borderColor: isSelected
                          ? theme.primaryButton
                          : isDark
                            ? "#333333"
                            : "#B9B9B9",
                      },
                      Platform.OS === "web" && ({ cursor: "pointer" } as any),
                    ]}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isSelected }}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        {
                          color: isSelected ? "#000000" : theme.text,
                          fontFamily: isSelected
                            ? "DM_Sans_700Bold"
                            : "DM_Sans_500Medium",
                        },
                      ]}
                    >
                      {getInterestLabel(interest, t)}
                    </Text>
                    <Ionicons
                      name={isSelected ? "checkmark" : "add"}
                      size={16}
                      color={isSelected ? "#000000" : theme.textSecondary}
                      style={styles.chipIcon}
                    />
                  </Pressable>
                );
              })}
            </View>
          </View>
        </ScrollView>

        {/* Footer Navigation */}
        <OnboardingFooter
          showBack
          onBack={handleBack}
          onNext={handleNext}
          nextButtonStyle={{
            backgroundColor: isComplete ? theme.primaryButton : "#BDFFF9",
          }}
        />
      </View>

      {/* Religion Selection Modal Sheet */}
      <Modal
        visible={religionModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setReligionModalVisible(false)}
      >
        <TouchableWithoutFeedback
          onPress={() => setReligionModalVisible(false)}
        >
          <View style={styles.modalOverlay}>
            <TouchableWithoutFeedback>
              <View
                style={[
                  styles.modalContent,
                  {
                    backgroundColor: isDark ? "#1F2022" : "#FFFFFF",
                    paddingBottom: Math.max(insets.bottom, 20),
                  },
                ]}
              >
                <View style={styles.modalHeader}>
                  <Text style={[styles.modalTitle, { color: theme.text }]}>
                    {t('onboarding.steps.idealMatch.selectReligionTitle')}
                  </Text>
                  <Pressable
                    onPress={() => setReligionModalVisible(false)}
                    hitSlop={10}
                    style={
                      Platform.OS === "web"
                        ? ({ cursor: "pointer" } as any)
                        : {}
                    }
                  >
                    <Ionicons name="close" size={24} color={theme.text} />
                  </Pressable>
                </View>

                <ScrollView
                  style={styles.modalList}
                  showsVerticalScrollIndicator={false}
                >
                  {religionOptions.map((item) => {
                    const isSelected = selectedReligion === item;
                    return (
                      <Pressable
                        key={item}
                        onPress={() => {
                          setSelectedReligion(item);
                          updateOnboardingPartnerDraft({ religionPreferences: [item] });
                          if (error === 'religion') setError(null);
                          setReligionModalVisible(false);
                        }}
                        style={[
                          styles.modalOption,
                          isSelected && {
                            backgroundColor: isDark ? "#2B2D31" : "#E0F7FA",
                          },
                          Platform.OS === "web" &&
                          ({ cursor: "pointer" } as any),
                        ]}
                      >
                        <Text
                          style={[
                            styles.modalOptionText,
                            {
                              color: isSelected
                                ? isDark
                                  ? theme.primaryButton
                                  : "#007A80"
                                : theme.text,
                              fontFamily: isSelected
                                ? "DM_Sans_700Bold"
                                : "DM_Sans_400Regular",
                            },
                          ]}
                        >
                          {getReligionLabel(item)}
                        </Text>
                        {isSelected && (
                          <Ionicons
                            name="checkmark-circle"
                            size={20}
                            color={theme.primaryButton}
                          />
                        )}
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    alignItems: "center",
  },
  responsiveContainer: {
    flex: 1,
    width: "100%",
    maxWidth: 480,
    justifyContent: "space-between",
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingBottom: 30,
  },
  title: {
    fontFamily: "DM_Sans_700Bold",
    fontSize: 24,
    textAlign: "center",
    marginTop: 6,
  },
  subtitle: {
    fontFamily: "DM_Sans_400Regular",
    fontSize: 14,
    textAlign: "center",
    marginTop: 6,
    lineHeight: 20,
    alignSelf: "center",
    maxWidth: 290,
  },
  section: {
    marginTop: 26,
  },
  sectionTitle: {
    fontFamily: "DM_Sans_700Bold",
    fontSize: 16,
  },
  preferredAgeLabel: {
    fontFamily: "DM_Sans_500Medium",
    fontSize: 13,
    marginTop: 4,
    marginBottom: 14,
  },
  sliderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginTop: 6,
  },
  sliderLimitText: {
    fontFamily: "DM_Sans_500Medium",
    fontSize: 14,
    width: 20,
    textAlign: "center",
  },
  sliderTrackWrapper: {
    flex: 1,
    height: 36,
    justifyContent: "center",
    position: "relative",
  },
  sliderTrackBg: {
    height: 6,
    borderRadius: 3,
    width: "100%",
    overflow: "hidden",
  },
  sliderTrackFill: {
    height: "100%",
    borderRadius: 3,
  },
  sliderThumb: {
    position: "absolute",
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2.5,
    marginLeft: -11,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3,
    elevation: 4,
  },
  distanceList: {
    gap: 18,
  },
  radioContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  radioCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  radioInnerCircle: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  optionText: {
    fontFamily: "DM_Sans_500Medium",
    fontSize: 15,
  },
  selectBox: {
    height: 50,
    borderRadius: 25,
    borderWidth: 1,
    paddingHorizontal: 20,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 4,
  },
  selectBoxText: {
    fontSize: 15,
  },
  chipsContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginTop: 4,
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 14,
  },
  chipIcon: {
    marginLeft: 6,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.55)",
    justifyContent: "flex-end",
    alignItems: "center",
  },
  modalContent: {
    width: "100%",
    maxWidth: 500,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 20,
    paddingHorizontal: 24,
    maxHeight: "70%",
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingBottom: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#888888",
  },
  modalTitle: {
    fontFamily: "DM_Sans_700Bold",
    fontSize: 18,
  },
  modalList: {
    marginTop: 8,
  },
  modalOption: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: 12,
    marginVertical: 2,
  },
  modalOptionText: {
    fontSize: 15,
  },
  sectionHeader: {
    position: "relative",
    marginBottom: 18,
  },
  errorMessage: {
    position: "absolute",
    bottom: -18,
    left: 0,
    fontSize: 12,
    fontWeight: "500",
    color: "#FF3B30",
    fontFamily: "DM_Sans_500Medium",
  },
});
