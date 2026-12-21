import { router } from 'expo-router';
import React, { useState } from 'react';
import { Animated, Modal, Platform, Pressable, StyleSheet, Text, View, ScrollView, TouchableWithoutFeedback } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/hooks/use-theme';
import { OnboardingHeader } from '@/components/onboarding-header';
import { OnboardingFooter } from '@/components/onboarding-footer';
import {
  getOnboardingProfileDraft,
  updateOnboardingProfileDraft,
} from '@/constants/userProfile';
import { updateCurrentProfile } from '@/services/profileApi';
import { useNavigationSubmitLock } from '@/utils/navigationGuard';

export default function ReligionScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const isDark = Boolean(theme.isDark);
  const insets = useSafeAreaInsets();

  const religionOptions = [
    'Hindu',
    'Muslim',
    'Christian',
    'Sikh',
    'Jain',
    'Buddhist',
    'Parsi / Zoroastrian',
    'Jewish',
    'Spiritual - not religious',
    'Agnostic',
    'Atheist',
    'Other',
    'Open to all',
  ];

  const initialDraft = getOnboardingProfileDraft();
  const [selectedReligion, setSelectedReligion] = useState<string | null>(
    initialDraft.religion || null,
  );
  const [error, setError] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navLock = useNavigationSubmitLock();

  const getReligionLabel = (rel: string) => {
    if (!rel) return '';
    const key = 'common.religions.' + rel.toLowerCase().replace(/[\s\/-]+/g, '_');
    const tr = t(key);
    return tr !== key ? tr : rel;
  };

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

  const handleSelect = (religion: string) => {
    setSelectedReligion(religion);
    updateOnboardingProfileDraft({ religion });
    if (error) {
      setError(false);
    }
    setModalVisible(false);
  };

  const handleNext = async () => {
    if (!selectedReligion) {
      setError(true);
      triggerShake();
      return;
    }
    if (isSubmitting || !navLock.tryAcquire()) return;
    setIsSubmitting(true);
    let didNavigate = false;
    try {
      updateOnboardingProfileDraft({ religion: selectedReligion });
      await updateCurrentProfile({ religion: selectedReligion }).catch((e) => {
        console.warn('Backend sync warning on religion update:', e);
      });
      router.push({
        pathname: '/(onboarding)/looking-for',
        params: { religion: selectedReligion },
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
      router.replace('/(onboarding)/nature' as any);
    }
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]} edges={['top', 'bottom', 'left', 'right']}>
      <View style={styles.responsiveContainer}>
        <OnboardingHeader progress={0.84} />

        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {/* Header */}
          <Text style={[styles.title, { color: theme.text }]}>{t('onboarding.steps.religion.title')}</Text>
          <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
            {t('onboarding.steps.religion.subtitle')}
          </Text>

          {/* Section Header */}
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>{t('onboarding.steps.religion.sectionHeader')}</Text>
          </View>

          {/* Religion Select Box */}
          <Pressable
            onPress={() => setModalVisible(true)}
            style={[
              styles.selectBox,
              {
                borderColor: selectedReligion ? theme.primaryButton : error ? '#FF3B30' : isDark ? '#3E4044' : '#B9B9B9',
                backgroundColor: isDark ? theme.backgroundElement : '#FFFFFF',
              },
              Platform.OS === 'web' && ({ cursor: 'pointer' } as any),
            ]}
            accessibilityRole="button"
          >
            <Text
              style={[
                styles.selectBoxText,
                {
                  color: selectedReligion ? theme.text : theme.textSecondary,
                  fontFamily: selectedReligion ? 'DM_Sans_500Medium' : 'DM_Sans_400Regular',
                },
              ]}
            >
              {selectedReligion ? getReligionLabel(selectedReligion) : t('onboarding.steps.religion.placeholder')}
            </Text>
            <Ionicons
              name="chevron-down"
              size={20}
              color={selectedReligion ? theme.primaryButton : theme.textSecondary}
            />
          </Pressable>

          {error && (
            <Animated.Text
              style={[
                styles.errorMessage,
                {
                  transform: [{ translateX: shakeAnim }],
                },
              ]}
            >
              {t('onboarding.steps.religion.errorMessage')}
            </Animated.Text>
          )}
        </ScrollView>

        {/* Footer Navigation */}
        <OnboardingFooter
          showBack
          onBack={handleBack}
          onNext={handleNext}
          nextButtonStyle={{
            backgroundColor: selectedReligion
              ? theme.primaryButton
              : '#BDFFF9',
          }}
        />
      </View>

      {/* Selection Modal Sheet */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <TouchableWithoutFeedback onPress={() => setModalVisible(false)}>
          <View style={styles.modalOverlay}>
            <TouchableWithoutFeedback>
              <View
                style={[
                  styles.modalContent,
                  {
                    backgroundColor: isDark ? '#1F2022' : '#FFFFFF',
                    paddingBottom: Math.max(insets.bottom, 20),
                  },
                ]}
              >
                {/* Modal Header */}
                <View style={styles.modalHeader}>
                  <Text style={[styles.modalTitle, { color: theme.text }]}>{t('onboarding.steps.religion.modalTitle')}</Text>
                  <Pressable
                    onPress={() => setModalVisible(false)}
                    hitSlop={10}
                    style={Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}}
                  >
                    <Ionicons name="close" size={24} color={theme.text} />
                  </Pressable>
                </View>

                {/* Options List */}
                <ScrollView style={styles.modalList} showsVerticalScrollIndicator={false}>
                  {religionOptions.map((item) => {
                    const isSelected = selectedReligion === item;
                    return (
                      <Pressable
                        key={item}
                        onPress={() => handleSelect(item)}
                        style={[
                          styles.modalOption,
                          isSelected && { backgroundColor: isDark ? '#2B2D31' : '#E0F7FA' },
                          Platform.OS === 'web' && ({ cursor: 'pointer' } as any),
                        ]}
                      >
                        <Text
                          style={[
                            styles.modalOptionText,
                            {
                              color: isSelected ? (isDark ? theme.primaryButton : '#007A80') : theme.text,
                              fontFamily: isSelected ? 'DM_Sans_700Bold' : 'DM_Sans_400Regular',
                            },
                          ]}
                        >
                          {getReligionLabel(item)}
                        </Text>
                        {isSelected && (
                          <Ionicons name="checkmark-circle" size={20} color={theme.primaryButton} />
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
    alignItems: 'center',
  },
  responsiveContainer: {
    flex: 1,
    width: '100%',
    maxWidth: 480,
    justifyContent: 'space-between',
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingBottom: 24,
  },
  title: {
    fontFamily: 'DM_Sans_700Bold',
    fontSize: 24,
    textAlign: 'center',
    marginTop: 10,
  },
  subtitle: {
    fontFamily: 'DM_Sans_400Regular',
    fontSize: 14,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 20,
    alignSelf: 'center',
    maxWidth: 290,
  },
  sectionHeader: {
    marginTop: 36,
    marginBottom: 16,
  },
  sectionTitle: {
    fontFamily: 'DM_Sans_700Bold',
    fontSize: 16,
  },
  selectBox: {
    height: 52,
    borderRadius: 26,
    borderWidth: 1,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  selectBoxText: {
    fontSize: 15,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  modalContent: {
    width: '100%',
    maxWidth: 480,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 20,
    paddingHorizontal: 24,
    maxHeight: '70%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#888888',
  },
  modalTitle: {
    fontFamily: 'DM_Sans_700Bold',
    fontSize: 18,
  },
  modalList: {
    marginTop: 8,
  },
  modalOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: 12,
    marginVertical: 2,
  },
  modalOptionText: {
    fontSize: 15,
  },
  errorMessage: {
    marginTop: 8,
    marginLeft: 16,
    fontSize: 12,
    fontWeight: '500',
    color: '#FF3B30',
    fontFamily: 'DM_Sans_500Medium',
  },
});
