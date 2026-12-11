import { router } from "expo-router";
import React, { useState, useEffect } from "react";
import {
  Animated,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  ScrollView,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/hooks/use-theme";
import { useTranslation } from "react-i18next";
import { OnboardingHeader } from "@/components/onboarding-header";
import { OnboardingFooter } from "@/components/onboarding-footer";
import { useNavigationSubmitLock } from "@/utils/navigationGuard";
import {
  getOnboardingProfileDraft,
  updateOnboardingProfileDraft,
} from "@/constants/userProfile";
import {
  getInterestsCatalog,
  updateInterests,
  type CatalogItem,
} from "@/services/profileApi";
import { getInterestLabel as getLocalizedInterest } from "@/utils/localizationHelpers";

const DEFAULT_INTERESTS = [
  "Music",
  "Movies",
  "Travel",
  "Concerts",
  "Nature",
  "Dance",
  "Food",
  "Fitness",
  "Gaming",
  "Books",
  "Sports",
  "Cooking",
  "Photography",
  "Art",
  "Pets",
];

export default function InterestsScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const isDark = Boolean(theme.isDark);

  const initialDraft = getOnboardingProfileDraft();
  const [catalog, setCatalog] = useState<CatalogItem[]>([]);
  const [selectedInterests, setSelectedInterests] = useState<string[]>(
    Array.isArray(initialDraft.interests) ? initialDraft.interests : [],
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navLock = useNavigationSubmitLock();
  const [error, setError] = useState(false);

  const getInterestLabel = (item: string) => {
    return getLocalizedInterest(item, t);
  };

  const [shakeAnim] = useState(() => new Animated.Value(0));

  useEffect(() => {
    getInterestsCatalog().then((items) => {
      if (items && items.length > 0) {
        setCatalog(items);
      }
    });
  }, []);

  const availableInterests =
    catalog.length > 0 ? catalog.map((c) => c.name) : DEFAULT_INTERESTS;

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
    if (selectedInterests.includes(interest)) {
      const updated = selectedInterests.filter((item) => item !== interest);
      setSelectedInterests(updated);
      updateOnboardingProfileDraft({ interests: updated });
    } else {
      const updated = [...selectedInterests, interest];
      setSelectedInterests(updated);
      updateOnboardingProfileDraft({ interests: updated });
      if (error && updated.length >= 3) {
        setError(false);
      }
    }
  };

  const handleNext = async () => {
    if (selectedInterests.length < 3) {
      setError(true);
      triggerShake();
      return;
    }
    if (isSubmitting || !navLock.tryAcquire()) return;
    setIsSubmitting(true);
    let didNavigate = false;
    try {
      updateOnboardingProfileDraft({ interests: selectedInterests });
      const interestIds = selectedInterests
        .map(
          (name) =>
            catalog.find((c) => c.name.toLowerCase() === name.toLowerCase())
              ?.id,
        )
        .filter((id): id is number => typeof id === "number");

      if (interestIds.length > 0) {
        await updateInterests(interestIds).catch((e) => {
          console.warn("Backend sync warning on interests update:", e);
        });
      }

      router.push({
        pathname: "/(onboarding)/food-preference" as any,
        params: { interests: JSON.stringify(selectedInterests) },
      });
      didNavigate = true;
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
      router.replace("/photos");
    }
  };

  const isNextEnabled = selectedInterests.length >= 1;

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.background }]}
      edges={["top", "bottom", "left", "right"]}
    >
      <View style={styles.responsiveContainer}>
        {/* Progress Bar */}
        <OnboardingHeader progress={0.7} />

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <Text style={[styles.title, { color: theme.text }]}>
            {t('onboarding.steps.interests.title')}
          </Text>
          <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
            {t('onboarding.steps.interests.subtitle')}
          </Text>

          {/* Section Header */}
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              {t('onboarding.steps.interests.sectionTitle')}
            </Text>
            {error && (
              <Animated.Text
                style={[
                  styles.errorMessage,
                  {
                    transform: [{ translateX: shakeAnim }],
                  },
                ]}
              >
                {t('onboarding.steps.interests.errorMin')}
              </Animated.Text>
            )}
          </View>

          {/* Interests Chips Grid */}
          <View style={styles.chipsContainer}>
            {availableInterests.map((interest: string) => {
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
                    {getInterestLabel(interest)}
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
        </ScrollView>

        {/* Footer Navigation */}
        <OnboardingFooter
          showBack
          onBack={handleBack}
          onNext={handleNext}
          nextButtonStyle={{
            backgroundColor: isNextEnabled ? theme.primaryButton : "#BDFFF9",
          }}
        />
      </View>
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
    paddingBottom: 24,
  },
  title: {
    fontFamily: "DM_Sans_700Bold",
    fontSize: 24,
    textAlign: "center",
    marginTop: 10,
  },
  subtitle: {
    fontFamily: "DM_Sans_400Regular",
    fontSize: 14,
    textAlign: "center",
    marginTop: 8,
    lineHeight: 20,
    alignSelf: "center",
    maxWidth: 290,
  },
  sectionHeader: {
    position: "relative",
    marginTop: 32,
    marginBottom: 18,
  },
  sectionTitle: {
    fontFamily: "DM_Sans_700Bold",
    fontSize: 16,
  },
  sectionSubtitle: {
    fontFamily: "DM_Sans_400Regular",
    fontSize: 13,
    marginTop: 4,
  },
  chipsContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 14,
  },
  chipIcon: {
    marginLeft: 6,
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    paddingHorizontal: 24,
    paddingTop: 16,
  },
  backButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  nextButton: {
    flex: 1,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  nextButtonText: {
    fontFamily: "DM_Sans_700Bold",
    fontSize: 16,
    color: "#000000",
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
