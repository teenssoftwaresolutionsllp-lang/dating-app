import { router } from "expo-router";
import React, { useState } from "react";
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
import { useTranslation } from "react-i18next";
import { useTheme } from "@/hooks/use-theme";
import { OnboardingHeader } from "@/components/onboarding-header";
import { OnboardingFooter } from "@/components/onboarding-footer";
import {
  getOnboardingProfileDraft,
  updateOnboardingProfileDraft,
} from "@/constants/userProfile";
import { updateCurrentProfile } from "@/services/profileApi";
import { useNavigationSubmitLock } from "@/utils/navigationGuard";

const DRINKING_OPTIONS = [
  "Never",
  "Socially",
  "Regularly",
  "Planning to quit",
  "Non-drinker",
];

const SMOKING_OPTIONS = [
  "Never",
  "Occasionally",
  "Regularly",
  "Planning to quit",
  "Non-smoker",
];

const OPTION_KEYS: Record<string, string> = {
  Never: "onboarding.steps.lifestyle.never",
  Socially: "onboarding.steps.lifestyle.socially",
  Regularly: "onboarding.steps.lifestyle.regularly",
  Occasionally: "onboarding.steps.lifestyle.occasionally",
  "Planning to quit": "onboarding.steps.lifestyle.planningToQuit",
  "Non-drinker": "onboarding.steps.lifestyle.nonDrinker",
  "Non-smoker": "onboarding.steps.lifestyle.nonSmoker",
};

export default function LifestyleHabitsScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const isDark = Boolean(theme.isDark);
  const initialDraft = getOnboardingProfileDraft();
  const [selectedDrinking, setSelectedDrinking] = useState<string | null>(
    initialDraft.drinking || null,
  );
  const [selectedSmoking, setSelectedSmoking] = useState<string | null>(
    initialDraft.smoking || null,
  );
  const [error, setError] = useState<'drinking' | 'smoking' | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navLock = useNavigationSubmitLock();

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

  const handleNext = async () => {
    if (!selectedDrinking) {
      setError('drinking');
      triggerShake();
      return;
    }
    if (!selectedSmoking) {
      setError('smoking');
      triggerShake();
      return;
    }
    if (isSubmitting || !navLock.tryAcquire()) return;
    setIsSubmitting(true);
    let didNavigate = false;
    try {
      updateOnboardingProfileDraft({
        drinking: selectedDrinking,
        smoking: selectedSmoking,
      });
      await updateCurrentProfile({
        drinking: selectedDrinking,
        smoking: selectedSmoking,
      }).catch((e: unknown) => {
        console.warn("Backend sync warning on lifestyle update:", e);
      });
      router.push("/(onboarding)/nature" as any);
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
      router.replace("/(onboarding)/food-preference" as any);
    }
  };

  const isFormComplete = Boolean(selectedDrinking && selectedSmoking);

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.background }]}
      edges={["top", "bottom", "left", "right"]}
    >
      <View style={styles.responsiveContainer}>
        {/* Onboarding Progress Header */}
        <OnboardingHeader progress={0.76} />

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Header Title & Subtitle */}
          <Text style={[styles.title, { color: theme.text }]}>
            {t("onboarding.steps.lifestyle.title")}
          </Text>
          <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
            {t("onboarding.steps.lifestyle.subtitle")}
          </Text>

          {/* Section 1: Drinking Habits */}
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              {t("onboarding.steps.lifestyle.drinkingHeader")}
            </Text>
            {error === 'drinking' && (
              <Animated.Text
                style={[
                  styles.errorMessage,
                  {
                    transform: [{ translateX: shakeAnim }],
                  },
                ]}
              >
                {t("onboarding.steps.lifestyle.drinkingError")}
              </Animated.Text>
            )}
          </View>

          <View style={styles.optionsList}>
            {DRINKING_OPTIONS.map((option) => {
              const isSelected = selectedDrinking === option;
              return (
                <Pressable
                  key={option}
                  onPress={() => {
                    setSelectedDrinking(option);
                    updateOnboardingProfileDraft({ drinking: option });
                    if (error === 'drinking') setError(null);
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
                          : isDark
                            ? "#4B5563"
                            : "#D1D5DB",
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
                  <Text
                    style={[
                      styles.optionText,
                      {
                        color: theme.text,
                        fontFamily: isSelected
                          ? "DM_Sans_700Bold"
                          : "DM_Sans_500Medium",
                      },
                    ]}
                  >
                    {OPTION_KEYS[option] ? t(OPTION_KEYS[option] as any) : option}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Section 2: Smoking Habits */}
          <View style={[styles.sectionHeader, { marginTop: 32 }]}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              {t("onboarding.steps.lifestyle.smokingHeader")}
            </Text>
            {error === 'smoking' && (
              <Animated.Text
                style={[
                  styles.errorMessage,
                  {
                    transform: [{ translateX: shakeAnim }],
                  },
                ]}
              >
                {t("onboarding.steps.lifestyle.smokingError")}
              </Animated.Text>
            )}
          </View>

          <View style={styles.optionsList}>
            {SMOKING_OPTIONS.map((option) => {
              const isSelected = selectedSmoking === option;
              return (
                <Pressable
                  key={option}
                  onPress={() => {
                    setSelectedSmoking(option);
                    updateOnboardingProfileDraft({ smoking: option });
                    if (error === 'smoking') setError(null);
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
                          : isDark
                            ? "#4B5563"
                            : "#D1D5DB",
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
                  <Text
                    style={[
                      styles.optionText,
                      {
                        color: theme.text,
                        fontFamily: isSelected
                          ? "DM_Sans_700Bold"
                          : "DM_Sans_500Medium",
                      },
                    ]}
                  >
                    {OPTION_KEYS[option] ? t(OPTION_KEYS[option] as any) : option}
                  </Text>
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
            backgroundColor: isFormComplete ? theme.primaryButton : "#BDFFF9",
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
    paddingBottom: 32,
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
    marginTop: 28,
    marginBottom: 18,
  },
  sectionTitle: {
    fontFamily: "DM_Sans_700Bold",
    fontSize: 16,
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
  optionsList: {
    width: "100%",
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
    fontSize: 15,
  },
});
