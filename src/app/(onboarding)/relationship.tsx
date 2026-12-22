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
import { useTranslation } from 'react-i18next';

import { OnboardingHeader } from '@/components/onboarding-header';
import { OnboardingFooter } from '@/components/onboarding-footer';
import {
  getOnboardingProfileDraft,
  updateOnboardingProfileDraft,
} from '@/constants/userProfile';
import { updateCurrentProfile } from '@/services/profileApi';
import { useTheme } from '@/hooks/use-theme';
import { useNavigationSubmitLock } from '@/utils/navigationGuard';

const STATUS_OPTIONS = [
  'Single',
  'In a Relationship',
  'Married',
  'Separated',
  'Divorced',
  'Widowed',
  'Prefer not to say',
];

const OPTION_KEYS: Record<string, string> = {
  Single: 'onboarding.steps.relationship.single',
  'In a Relationship': 'onboarding.steps.relationship.inRelationship',
  Married: 'onboarding.steps.relationship.married',
  Separated: 'onboarding.steps.relationship.separated',
  Divorced: 'onboarding.steps.relationship.divorced',
  Widowed: 'onboarding.steps.relationship.widowed',
  'Prefer not to say': 'onboarding.steps.relationship.preferNotToSay',
};

export default function RelationshipScreen() {
  const router = useRouter();
  const theme = useTheme();
  const isDark = Boolean(theme.isDark);
  const { t } = useTranslation();
  const initialDraft = getOnboardingProfileDraft();
  const [selectedStatus, setSelectedStatus] = useState<string | null>(
    initialDraft.relationshipStatus || null,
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
    if (!selectedStatus) {
      setError(true);
      triggerShake();
      return;
    }
    if (isSubmitting || !navLock.tryAcquire()) return;
    setIsSubmitting(true);
    let didNavigate = false;
    try {
      updateOnboardingProfileDraft({ relationshipStatus: selectedStatus });
      await updateCurrentProfile({ relationshipStatus: selectedStatus }).catch((e) => {
        console.warn('Backend sync warning on relationship status update:', e);
      });
      router.push('/(onboarding)/languages' as any);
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
      router.replace('/location');
    }
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <View style={styles.centerContainer}>
        <OnboardingHeader progress={0.25} />

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Header Title & Subtitle */}
          <Text style={[styles.title, { color: theme.text }]}>{t('onboarding.steps.relationship.title')}</Text>
          <Text style={[styles.subtitle, { color: isDark ? '#94A3B8' : '#6B7280' }]}>
            {t('onboarding.steps.relationship.subtitle')}
          </Text>

          {/* Section Heading */}
          <View style={styles.sectionHeaderContainer}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>{t('onboarding.steps.relationship.sectionTitle')}</Text>
            {error && (
              <Animated.Text
                style={[
                  styles.errorMessage,
                  {
                    transform: [{ translateX: shakeAnim }],
                  },
                ]}
              >
                {t('onboarding.steps.relationship.errorSelect')}
              </Animated.Text>
            )}
          </View>

          {/* Radio Options List */}
          <View style={styles.optionsList}>
            {STATUS_OPTIONS.map((option) => {
              const isSelected = selectedStatus === option;
              return (
                <TouchableOpacity
                  key={option}
                  style={styles.radioOptionRow}
                  onPress={() => {
                    setSelectedStatus(option);
                    updateOnboardingProfileDraft({ relationshipStatus: option });
                    if (error) setError(false);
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
                  <Text style={[styles.optionText, { color: isDark ? '#CBD5E1' : '#374151' }]}>
                    {OPTION_KEYS[option] ? t(OPTION_KEYS[option] as any) : option}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </ScrollView>

        {/* Action Footer */}
        <OnboardingFooter
          showBack
          onBack={handleBack}
          onNext={handleNext}
          nextButtonStyle={{
            backgroundColor: selectedStatus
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
  },
  centerContainer: {
    flex: 1,
    width: '100%',
    maxWidth: 480,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: 16,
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
    marginBottom: 16,
    position: 'relative',
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#111827',
  },
  errorMessage: {
    marginTop: 4,
    fontSize: 12,
    fontWeight: '500',
    color: '#FF3B30',
    fontFamily: 'DM_Sans_500Medium',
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
    borderColor: '#00E4E8',
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#00E4E8',
  },
  optionText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
    marginLeft: 12,
  },
});
