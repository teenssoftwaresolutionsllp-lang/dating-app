import React, { useEffect, useRef } from 'react';
import {
  ActivityIndicator,
  Animated,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/hooks/use-theme';

interface OnboardingExitModalProps {
  visible: boolean;
  isLeaving: boolean;
  errorMessage?: string | null;
  onStay: () => void;
  onLeave: () => void;
}

export function OnboardingExitModal({
  visible,
  isLeaving,
  errorMessage,
  onStay,
  onLeave,
}: OnboardingExitModalProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const isDark = Boolean(theme.isDark);
  const scaleAnim = useRef(new Animated.Value(0.92)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!visible) {
      scaleAnim.setValue(0.92);
      opacityAnim.setValue(0);
      return;
    }

    Animated.parallel([
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 180,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 7,
        tension: 90,
        useNativeDriver: true,
      }),
    ]).start();
  }, [opacityAnim, scaleAnim, visible]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={() => {
        if (!isLeaving) onStay();
      }}
    >
      <Animated.View
        style={[
          styles.backdrop,
          isDark && { backgroundColor: 'rgba(0, 0, 0, 0.72)' },
          { opacity: opacityAnim },
        ]}
      >
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={() => {
            if (!isLeaving) onStay();
          }}
        />
        <Animated.View
          style={[
            styles.card,
            isDark && {
              backgroundColor: theme.modalBackground,
              borderWidth: 1,
              borderColor: theme.cardBorder,
            },
            {
              opacity: opacityAnim,
              transform: [{ scale: scaleAnim }],
            },
          ]}
        >
          <View style={styles.badgeWrapper}>
            <View
              style={[
                styles.heartBadge,
                isDark && {
                  backgroundColor: '#2B141D',
                  borderColor: 'rgba(255, 59, 107, 0.35)',
                },
              ]}
            >
              <Ionicons name="heart" size={30} color="#FF3B6B" />
            </View>
            <View
              style={[
                styles.sparkleBadge,
                isDark && {
                  backgroundColor: '#0F292B',
                  borderColor: theme.modalBackground,
                },
              ]}
            >
              <Ionicons
                name="sparkles"
                size={14}
                color={isDark ? '#2DD4BF' : '#00B8BE'}
              />
            </View>
          </View>

          <Text style={[styles.title, isDark && { color: theme.text }]}>
            {t('onboarding.exitModal.title', {
              defaultValue: 'Breaking up before the first date? 🥺',
            })}
          </Text>

          <Text
            style={[styles.message, isDark && { color: theme.textSecondary }]}
          >
            {t('onboarding.exitModal.message', {
              defaultValue:
                "We haven't even introduced you to anyone yet! Walking out now wipes your profile completely. Give love one more minute?",
            })}
          </Text>

          {errorMessage ? (
            <View
              style={[
                styles.errorBanner,
                isDark && {
                  backgroundColor: '#2D1515',
                  borderWidth: 1,
                  borderColor: '#7F1D1D',
                },
              ]}
            >
              <Ionicons
                name="alert-circle-outline"
                size={16}
                color={isDark ? '#F87171' : '#DC2626'}
              />
              <Text
                style={[styles.errorText, isDark && { color: '#FCA5A5' }]}
              >
                {errorMessage}
              </Text>
            </View>
          ) : null}

          <View style={styles.buttonRow}>
            <TouchableOpacity
              style={[
                styles.leaveButton,
                isDark && {
                  backgroundColor: theme.cardSecondary,
                  borderColor: theme.cardBorder,
                },
                isLeaving && styles.buttonDisabled,
              ]}
              onPress={onLeave}
              disabled={isLeaving}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel={t('onboarding.exitModal.leave', {
                defaultValue: 'Leave',
              })}
            >
              {isLeaving ? (
                <ActivityIndicator
                  size="small"
                  color={isDark ? theme.textSecondary : '#6B7280'}
                />
              ) : (
                <Text
                  style={[
                    styles.leaveButtonText,
                    isDark && { color: theme.text },
                  ]}
                >
                  {t('onboarding.exitModal.leave', {
                    defaultValue: 'Leave',
                  })}
                </Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.stayButton,
                isDark && { backgroundColor: theme.primaryButton },
                isLeaving && styles.buttonDisabled,
              ]}
              onPress={onStay}
              disabled={isLeaving}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel={t('onboarding.exitModal.stay', {
                defaultValue: 'Stay',
              })}
            >
              <Text style={styles.stayButtonText}>
                {t('onboarding.exitModal.stay', {
                  defaultValue: 'Stay',
                })}
              </Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.56)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#FFFFFF',
    borderRadius: 28,
    paddingHorizontal: 24,
    paddingTop: 28,
    paddingBottom: 24,
    alignItems: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 14 },
        shadowOpacity: 0.18,
        shadowRadius: 24,
      },
      android: {
        elevation: 14,
      },
      web: {
        boxShadow: '0 16px 36px rgba(15, 23, 42, 0.2)',
      } as any,
    }),
  },
  badgeWrapper: {
    position: 'relative',
    marginBottom: 16,
  },
  heartBadge: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#FFF0F5',
    borderWidth: 2,
    borderColor: '#FFD6E2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sparkleBadge: {
    position: 'absolute',
    top: -2,
    right: -4,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#E0FDFD',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    textAlign: 'center',
    marginBottom: 10,
    lineHeight: 27,
  },
  message: {
    fontSize: 14.5,
    color: '#4B5563',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 22,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FEF2F2',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 16,
    width: '100%',
  },
  errorText: {
    flex: 1,
    fontSize: 12.5,
    color: '#DC2626',
    fontWeight: '500',
  },
  buttonRow: {
    flexDirection: 'row',
    width: '100%',
    gap: 12,
  },
  leaveButton: {
    flex: 1,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  leaveButtonText: {
    color: '#4B5563',
    fontSize: 15.5,
    fontWeight: '600',
  },
  stayButton: {
    flex: 1.25,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#00E4E8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stayButtonText: {
    color: '#000000',
    fontSize: 15.5,
    fontWeight: '700',
  },
  buttonDisabled: {
    opacity: 0.65,
  },
});
