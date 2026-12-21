import React, { useState } from 'react';
import {
  Animated,
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  Platform,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { OnboardingHeader } from '@/components/onboarding-header';
import { OnboardingFooter } from '@/components/onboarding-footer';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from 'react-i18next';
import {
  getOnboardingProfileDraft,
  updateOnboardingProfileDraft,
} from '@/constants/userProfile';
import { updateEducation } from '@/services/profileApi';
import { useNavigationSubmitLock } from '@/utils/navigationGuard';

export default function CompanyScreen() {
  const router = useRouter();
  const theme = useTheme();
  const isDark = Boolean(theme.isDark);
  const { t } = useTranslation();
  const initialDraft = getOnboardingProfileDraft();
  const [companyName, setCompanyName] = useState(initialDraft.company ?? '');
  const [isFocused, setIsFocused] = useState(false);
  const [error, setError] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navLock = useNavigationSubmitLock();
  const isCompanyValid = Boolean(companyName.trim().length > 0);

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
    if (!companyName.trim()) {
      setError(true);
      triggerShake();
      return;
    }
    if (isSubmitting || !navLock.tryAcquire()) return;
    setIsSubmitting(true);
    let didNavigate = false;
    try {
      const cleanCompany = companyName.trim();
      updateOnboardingProfileDraft({ company: cleanCompany });
      await updateEducation({
        companyName: cleanCompany,
      }).catch((e) => {
        console.warn('Backend sync warning on company update:', e);
      });
      router.push('/(onboarding)/income' as any);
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
      router.replace('/profession');
    }
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <View style={styles.centerContainer}>
        <OnboardingHeader progress={0.5} />

        <View style={styles.keyboardView}>
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {/* Header Title & Subtitle */}
            <Text style={[styles.title, { color: theme.text }]}>{t('onboarding.steps.career.mainTitle')}</Text>
            <Text style={[styles.subtitle, { color: isDark ? '#94A3B8' : '#6B7280' }]}>
              {t('onboarding.steps.career.mainSubtitle')}
            </Text>

            {/* Section Label */}
            <View style={styles.labelContainer}>
              <Text style={[styles.label, { color: theme.text }]}>{t('onboarding.steps.career.companyTitle')}</Text>
            </View>

            {/* Capsule Input Container */}
            <View style={styles.inputSection}>
              <View
                style={[
                  styles.inputContainer,
                  { backgroundColor: isDark ? '#16191E' : '#FFFFFF', borderColor: isDark ? '#262A32' : '#D1D5DB' },
                  isFocused && styles.inputContainerFocused,
                  error && styles.inputContainerError,
                ]}
              >
                <TextInput
                  style={[
                    styles.textInput,
                    { color: theme.text, backgroundColor: isDark ? '#16191E' : '#FFFFFF' },
                    error && styles.textInputError,
                  ]}
                  value={companyName}
                  onChangeText={(text) => {
                    setCompanyName(text);
                    updateOnboardingProfileDraft({ company: text });
                    if (error && text.trim().length > 0) {
                      setError(false);
                    }
                  }}
                  onFocus={() => setIsFocused(true)}
                  onBlur={() => setIsFocused(false)}
                  placeholder={t('onboarding.steps.career.companyPlaceholder')}
                  placeholderTextColor={isDark ? '#64748B' : '#9CA3AF'}
                  selectionColor="#00E4E8"
                  autoCapitalize="words"
                  returnKeyType="done"
                  onSubmitEditing={handleNext}
                />
              </View>

              {error && (
                <Animated.Text
                  style={[
                    styles.errorMessage,
                    {
                      transform: [{ translateX: shakeAnim }],
                    },
                  ]}
                >
                  {t('onboarding.steps.career.companyError')}
                </Animated.Text>
              )}
            </View>
          </ScrollView>
        </View>

        {/* Footer */}
        <OnboardingFooter
          showBack
          onBack={handleBack}
          onNext={handleNext}
          nextButtonStyle={{
            backgroundColor: isCompanyValid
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
  keyboardView: {
    flex: 1,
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
  labelContainer: {
    width: '100%',
    marginBottom: 16,
  },
  label: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
  },
  inputSection: {
    width: '100%',
    position: 'relative',
  },
  inputContainer: {
    width: '100%',
    height: 48,
    borderWidth: 1.5,
    borderColor: '#D1D5DB',
    borderRadius: 24,
    paddingHorizontal: 20,
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  inputContainerFocused: {
    borderColor: '#00E4E8',
  },
  inputContainerError: {
    borderColor: '#FF3B30',
  },
  textInput: {
    fontSize: 14,
    color: '#111827',
    backgroundColor: '#FFFFFF',
    height: '100%',
    width: '100%',
    paddingVertical: 0,
    outlineStyle: 'none' as any,
  },
  textInputError: {
    color: '#FF3B30',
  },
  errorMessage: {
    position: 'absolute',
    bottom: -20,
    left: 16,
    fontSize: 12,
    fontWeight: '500',
    color: '#FF3B30',
    fontFamily: 'DM_Sans_500Medium',
  },
});
