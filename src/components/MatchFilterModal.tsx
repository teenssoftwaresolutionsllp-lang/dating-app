import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import {
  SmoothDualRangeSlider,
  SmoothSingleSlider,
} from '@/components/PreferenceSliders';
import {
  DISTANCE_SLIDER_MAX,
  DISTANCE_SLIDER_MIN,
  PARTNER_AGE_MAX,
  PARTNER_AGE_MIN,
  RELIGION_OPTIONS,
  clampPartnerAgeRange,
  formatDistanceSliderLabel,
  fromDistanceSliderValue,
  toDistanceSliderValue,
} from '@/constants/matchFilters';
import { useTheme } from '@/hooks/use-theme';
import { getMyProfile, updateDatingPreferences } from '@/services/profileApi';
import { getReligionLabel } from '@/utils/localizationHelpers';

interface MatchFilterModalProps {
  visible: boolean;
  onClose: () => void;
  onApplied: () => void;
}

export function MatchFilterModal({
  visible,
  onClose,
  onApplied,
}: MatchFilterModalProps) {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const [minAge, setMinAge] = useState(PARTNER_AGE_MIN);
  const [maxAge, setMaxAge] = useState(35);
  const [distanceSliderVal, setDistanceSliderVal] = useState(50);
  const [scrollEnabled, setScrollEnabled] = useState(true);
  const [selectedReligion, setSelectedReligion] = useState<string>('Open to all');
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const ageRangeRef = useRef({ minAge: PARTNER_AGE_MIN, maxAge: 35 });
  const distanceKmRef = useRef(50);

  useEffect(() => {
    if (!visible) {
      setScrollEnabled(true);
      return;
    }
    let isMounted = true;
    setScrollEnabled(true);
    setIsLoading(true);
    setErrorMessage(null);

    getMyProfile()
      .then((res) => {
        if (!isMounted) return;
        const prefs = res?.datingPreferences;
        if (prefs) {
          const clampedAge = clampPartnerAgeRange(prefs.minAge, prefs.maxAge);
          const nextDistanceSlider = toDistanceSliderValue(prefs.maxDistanceKm, 50);
          const nextDistanceKm = fromDistanceSliderValue(nextDistanceSlider);

          ageRangeRef.current = clampedAge;
          distanceKmRef.current = nextDistanceKm;

          setMinAge(clampedAge.minAge);
          setMaxAge(clampedAge.maxAge);
          setDistanceSliderVal(nextDistanceSlider);
          const firstReligion =
            Array.isArray(prefs.religionPreferences) && prefs.religionPreferences[0]
              ? prefs.religionPreferences[0]
              : 'Open to all';
          setSelectedReligion(firstReligion);
        }
      })
      .catch(() => {
        // Keep current values if profile fetch fails
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [visible]);

  const handleSliderDragStart = useCallback(() => {
    setScrollEnabled(false);
  }, []);

  const handleSliderDragEnd = useCallback(() => {
    setScrollEnabled(true);
  }, []);

  const handleAgeLiveChange = useCallback((nextMin: number, nextMax: number) => {
    ageRangeRef.current = { minAge: nextMin, maxAge: nextMax };
  }, []);

  const handleAgeCommit = useCallback((nextMin: number, nextMax: number) => {
    ageRangeRef.current = { minAge: nextMin, maxAge: nextMax };
    setMinAge(nextMin);
    setMaxAge(nextMax);
  }, []);

  const handleDistanceLiveChange = useCallback((sliderVal: number) => {
    distanceKmRef.current = fromDistanceSliderValue(sliderVal);
  }, []);

  const handleDistanceCommit = useCallback((sliderVal: number) => {
    distanceKmRef.current = fromDistanceSliderValue(sliderVal);
    setDistanceSliderVal(sliderVal);
  }, []);

  const handleApply = async () => {
    if (isSaving) return;
    setIsSaving(true);
    setErrorMessage(null);

    const { minAge: safeMinAge, maxAge: safeMaxAge } = clampPartnerAgeRange(
      ageRangeRef.current.minAge,
      ageRangeRef.current.maxAge,
    );
    const safeDistanceKm = fromDistanceSliderValue(
      toDistanceSliderValue(distanceKmRef.current, 50),
    );

    try {
      await updateDatingPreferences({
        minAge: safeMinAge,
        maxAge: safeMaxAge,
        maxDistanceKm: safeDistanceKm,
        religionPreferences: [selectedReligion],
      });
      onApplied();
      onClose();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : t('profile.matchFilter.saveError'),
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>{t('profile.matchFilter.title')}</Text>
            <TouchableOpacity
              onPress={onClose}
              style={styles.closeBtn}
              accessibilityRole="button"
              accessibilityLabel={t('profile.matchFilter.closeAccessibility')}
            >
              <Ionicons name="close" size={20} color="#4B5563" />
            </TouchableOpacity>
          </View>

          {isLoading ? (
            <View style={styles.loadingWrap}>
              <ActivityIndicator size="small" color="#0D7A74" />
            </View>
          ) : (
            <ScrollView
              scrollEnabled={scrollEnabled}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.content}
            >
              <Text style={styles.sectionLabel}>{t('profile.ageRange')}</Text>
              <SmoothDualRangeSlider
                min={PARTNER_AGE_MIN}
                max={PARTNER_AGE_MAX}
                minValue={minAge}
                maxValue={maxAge}
                trackBgColor="#E0E0E0"
                trackFillColor="#0D7A74"
                thumbColor="#0D7A74"
                thumbBorderColor="#FFFFFF"
                thumbSize={22}
                thumbBorderWidth={2.5}
                onDragStart={handleSliderDragStart}
                onDragEnd={handleSliderDragEnd}
                onLiveChange={handleAgeLiveChange}
                onChangeComplete={handleAgeCommit}
                renderLeftLabel={(val) => (
                  <Text style={styles.sliderValueText}>{val}</Text>
                )}
                renderRightLabel={(val) => (
                  <Text style={styles.sliderRightValueText}>
                    {`${val} ${t('profile.yrs')}`}
                  </Text>
                )}
              />

              <View style={styles.distanceSliderSection}>
                <SmoothSingleSlider
                  min={DISTANCE_SLIDER_MIN}
                  max={DISTANCE_SLIDER_MAX}
                  value={distanceSliderVal}
                  trackBgColor="#E5E7EB"
                  trackFillColor="#0D7A74"
                  thumbColor="#0D7A74"
                  thumbSize={18}
                  trackWrapperStyle={{ height: 40}}
                  onDragStart={handleSliderDragStart}
                  onDragEnd={handleSliderDragEnd}
                  onLiveChange={handleDistanceLiveChange}
                  onChangeComplete={handleDistanceCommit}
                  renderHeader={(val) => (
                    <View style={styles.sliderLabelRow}>
                      <Text style={[styles.sectionLabel, { marginTop: 0, marginBottom: 0 }]}>
                        {t('profile.maxDistance')}
                      </Text>
                      {val >= DISTANCE_SLIDER_MAX && (
                        <Text style={styles.sliderAnywhereHint}>
                          {t('profile.distanceAnywhere')}
                        </Text>
                      )}
                    </View>
                  )}
                  renderLeftLabel={(val) => (
                    <Text style={styles.sliderDistanceText}>
                      {formatDistanceSliderLabel(val, false, t)}
                    </Text>
                  )}
                />
              </View>

              <Text style={styles.sectionLabel}>{t('profile.religionPreference')}</Text>
              <View style={styles.chipGrid}>
                {RELIGION_OPTIONS.map((religion) => {
                  const active =
                    selectedReligion.toLowerCase() === religion.toLowerCase();
                  return (
                    <TouchableOpacity
                      key={religion}
                      style={[styles.chip, active && styles.chipActive]}
                      onPress={() => setSelectedReligion(religion)}
                    >
                      <Text
                        style={[styles.chipText, active && styles.chipTextActive]}
                      >
                        {getReligionLabel(religion, t)}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {errorMessage && (
                <Text style={styles.errorText}>{errorMessage}</Text>
              )}
            </ScrollView>
          )}

          <TouchableOpacity
            style={[styles.applyBtn, isSaving && styles.applyBtnDisabled]}
            onPress={handleApply}
            disabled={isSaving || isLoading}
            activeOpacity={0.85}
          >
            <Text style={styles.applyBtnText}>
              {isSaving ? t('profile.matchFilter.updatingBtn') : t('profile.matchFilter.applyBtn')}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  sheet: {
    width: '100%',
    maxWidth: 480,
    maxHeight: '82%',
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 30,
    paddingTop: 18,
    paddingBottom: 24,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    color: '#111827',
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingWrap: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  content: {
    paddingBottom: 16,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#374151',
    marginTop: 12,
    marginBottom: 8,
  },
  distanceSliderSection: {
    marginTop: 12,
  },
  sliderLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  sliderAnywhereHint: {
    fontSize: 12,
    fontFamily: 'DM_Sans_500Medium',
    color: '#6B7280',
  },
  sliderValueText: {
    fontSize: 14,
    fontWeight: '500',
    fontFamily: 'DM_Sans_500Medium',
    color: '#111827',
    minWidth: 24,
  },
  sliderRightValueText: {
    fontSize: 14,
    fontWeight: '500',
    fontFamily: 'DM_Sans_500Medium',
    color: '#111827',
    minWidth: 52,
    textAlign: 'right',
  },
  sliderDistanceText: {
    fontSize: 14,
    fontWeight: '500',
    fontFamily: 'DM_Sans_500Medium',
    color: '#111827',
    minWidth: 56,
  },
  chipGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 18,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  chipActive: {
    backgroundColor: '#E6F4F1',
    borderColor: '#0D7A74',
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#374151',
  },
  chipTextActive: {
    color: '#0D7A74',
  },
  errorText: {
    color: '#DC2626',
    fontSize: 13,
    marginTop: 12,
    textAlign: 'center',
  },
  applyBtn: {
    backgroundColor: '#0D7A74',
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
  },
  applyBtnDisabled: {
    opacity: 0.7,
  },
  applyBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});
