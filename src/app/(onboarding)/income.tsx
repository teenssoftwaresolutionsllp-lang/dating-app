import React, { useState } from 'react';
import {
  Animated,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { OnboardingHeader } from '@/components/onboarding-header';
import { OnboardingFooter } from '@/components/onboarding-footer';
import {
  getOnboardingProfileDraft,
  getStoredUserProfile,
  updateOnboardingProfileDraft,
} from '@/constants/userProfile';
import { updateEducation } from '@/services/profileApi';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from 'react-i18next';
import { useNavigationSubmitLock } from '@/utils/navigationGuard';

const INCOME_OPTIONS = [
  'Below ₹2 Lakh',
  '₹2–5 Lakh',
  '₹5–10 Lakh',
  '₹10–20 Lakh',
  '₹20 Lakh+',
  'Prefer not to say',
];

const INCOME_KEY_MAP: Record<string, string> = {
  'Below ₹2 Lakh': 'common.income.below2Lakh',
  '₹2–5 Lakh': 'common.income.twoToFive',
  '₹5–10 Lakh': 'common.income.fiveToTen',
  '₹10–20 Lakh': 'common.income.tenToTwenty',
  '₹20 Lakh+': 'common.income.twentyPlus',
  'Prefer not to say': 'common.income.preferNotToSay',
};

export default function IncomeScreen() {
  const router = useRouter();
  const theme = useTheme();
  const isDark = Boolean(theme.isDark);
  const { t } = useTranslation();
  const initialDraft = getOnboardingProfileDraft();
  const [selectedIncome, setSelectedIncome] = useState<string | null>(
    initialDraft.incomeRange || null,
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navLock = useNavigationSubmitLock();
  const [error, setError] = useState(false);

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
    if (!selectedIncome) {
      setError(true);
      triggerShake();
      return;
    }
    if (isSubmitting || !navLock.tryAcquire()) return;
    setIsSubmitting(true);
    let didNavigate = false;
    try {
      updateOnboardingProfileDraft({ incomeRange: selectedIncome });
      const profile = getStoredUserProfile();
      const eduParts = (profile.education || 'Bachelors').split('-');
      const eduLevel = eduParts[0]?.trim() || 'Bachelors';
      const qual = eduParts[1]?.trim() || eduLevel;

      await updateEducation({
        educationLevel: eduLevel,
        qualification: qual,
        profession: profile.profession || 'Professional',
        incomeRange: selectedIncome,
      }).catch((e) => {
        console.warn('Backend sync warning on education update:', e);
      });

      router.push('/(onboarding)/verification' as any);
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
      router.replace('/company');
    }
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <View style={styles.centerContainer}>
        <OnboardingHeader progress={0.55} />

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Header Title & Subtitle */}
          <Text style={[styles.title, { color: theme.text }]}>{t('onboarding.steps.career.mainTitle')}</Text>
          <Text style={[styles.subtitle, { color: isDark ? '#94A3B8' : '#6B7280' }]}>
            {t('onboarding.steps.career.mainSubtitle')}
          </Text>

          {/* Question Heading */}
          <View style={styles.sectionHeaderContainer}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>{t('onboarding.steps.career.incomeTitle')}</Text>

            {error && (
              <Animated.Text
                style={[
                  styles.errorMessage,
                  {
                    transform: [{ translateX: shakeAnim }],
                  },
                ]}
              >
                {t('onboarding.steps.career.incomeError')}
              </Animated.Text>
            )}
          </View>

          {/* Radio Options List */}
          <View style={styles.optionsList}>
            {INCOME_OPTIONS.map((option) => {
              const isSelected = selectedIncome === option;
              return (
                <TouchableOpacity
                  key={option}
                  style={styles.radioOptionRow}
                  onPress={() => {
                    setSelectedIncome(option);
                    updateOnboardingProfileDraft({ incomeRange: option });
                    if (error) {
                      setError(false);
                    }
                  }}
                  activeOpacity={0.7}
                >
                  <View
                    style={[
                      styles.radioCircle,
                      { backgroundColor: isDark ? '#16191E' : '#FFFFFF', borderColor: isDark ? '#262A32' : '#93EAE6' },
                      isSelected && styles.radioCircleSelected,
                    ]}
                  >
                    {isSelected && <View style={styles.radioDot} />}
                  </View>
                  <Text style={[styles.optionText, { color: isDark ? '#CBD5E1' : '#374151' }]}>{INCOME_KEY_MAP[option] ? t(INCOME_KEY_MAP[option]) : option}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </ScrollView>

        {/* Footer */}
        <OnboardingFooter
          showBack
          onBack={handleBack}
          onNext={handleNext}
          nextButtonStyle={{
            backgroundColor: selectedIncome
              ? theme.primaryButton
              : '#BDFFF9',
          }}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
  },
  centerContainer: {
    flex: 1,
    width: '100%',
    maxWidth: 480,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: 20,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 6,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 13,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 28,
    lineHeight: 18,
  },
  sectionHeaderContainer: {
    width: '100%',
    position: 'relative',
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
  },
  optionsList: {
    width: '100%',
    gap: 18,
  },
  radioOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
  },
  radioCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#93EAE6',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  radioCircleSelected: {
    borderColor: '#00F5D4',
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#00F5D4',
  },
  optionText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
    marginLeft: 14,
  },
  errorMessage: {
    position: 'absolute',
    bottom: -18,
    left: 0,
    fontSize: 12,
    fontWeight: '500',
    color: '#FF3B30',
    fontFamily: 'DM_Sans_500Medium',
  },
});
