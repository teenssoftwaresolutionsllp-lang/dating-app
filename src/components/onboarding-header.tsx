import React from 'react';
import { Platform, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/hooks/use-theme';
import { useOptionalOnboardingExit } from '@/context/OnboardingExitContext';

interface OnboardingHeaderProps {
  progress: number; // e.g. 0.25 for 25%, 0.50 for 50%, etc.
  showExitButton?: boolean;
}

export function OnboardingHeader({
  progress,
  showExitButton = true,
}: OnboardingHeaderProps) {
  const { t } = useTranslation();
  const { isDark } = useTheme();
  const onboardingExit = useOptionalOnboardingExit();
  const percentage = Math.min(Math.max(progress, 0), 1) * 100;

  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <View style={[styles.progressBarBackground, { backgroundColor: isDark ? '#262A32' : '#E5E7EB' }]}>
          <View style={[styles.progressBarFill, { width: `${percentage}%` }]} />
        </View>
        {showExitButton && onboardingExit ? (
          <TouchableOpacity
            onPress={onboardingExit.openExitModal}
            style={[
              styles.exitButton,
              {
                backgroundColor: isDark
                  ? 'rgba(255, 255, 255, 0.12)'
                  : '#F3F4F6',
              },
              Platform.OS === 'web' && ({ cursor: 'pointer' } as any),
            ]}
            activeOpacity={0.75}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            accessibilityRole="button"
            accessibilityLabel={t('onboarding.exitModal.exitButtonLabel', {
              defaultValue: 'Exit onboarding',
            })}
          >
            <Ionicons
              name="close"
              size={18}
              color={isDark ? '#FFFFFF' : '#374151'}
            />
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 16,
    width: '100%',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    width: '100%',
  },
  progressBarBackground: {
    flex: 1,
    height: 4,
    backgroundColor: '#E5E7EB',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#00E4E8',
    borderRadius: 2,
  },
  exitButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
