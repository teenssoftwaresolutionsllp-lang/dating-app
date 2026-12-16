import React, { useEffect, useState } from 'react';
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
import {
  DISTANCE_OPTIONS,
  RELIGION_OPTIONS,
  formatDistanceOptionLabel,
  parseDistanceOptionKm,
} from '@/constants/matchFilters';
import { getMyProfile, updateDatingPreferences } from '@/services/profileApi';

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
  const [minAge, setMinAge] = useState(18);
  const [maxAge, setMaxAge] = useState(35);
  const [selectedDistance, setSelectedDistance] = useState<string>('50 km');
  const [selectedReligion, setSelectedReligion] = useState<string>('Open to all');
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    let isMounted = true;
    setIsLoading(true);
    setErrorMessage(null);

    getMyProfile()
      .then((res) => {
        if (!isMounted) return;
        const prefs = res?.datingPreferences;
        if (prefs) {
          setMinAge(typeof prefs.minAge === 'number' ? prefs.minAge : 18);
          setMaxAge(typeof prefs.maxAge === 'number' ? prefs.maxAge : 35);
          setSelectedDistance(formatDistanceOptionLabel(prefs.maxDistanceKm));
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

  const adjustMinAge = (delta: number) => {
    setMinAge((prev) => {
      const next = Math.max(18, Math.min(60, prev + delta));
      if (next > maxAge) {
        setMaxAge(next);
      }
      return next;
    });
  };

  const adjustMaxAge = (delta: number) => {
    setMaxAge((prev) => {
      const next = Math.max(18, Math.min(60, prev + delta));
      if (next < minAge) {
        setMinAge(next);
      }
      return next;
    });
  };

  const handleApply = async () => {
    if (isSaving) return;
    setIsSaving(true);
    setErrorMessage(null);

    try {
      await updateDatingPreferences({
        minAge,
        maxAge,
        maxDistanceKm: parseDistanceOptionKm(selectedDistance),
        religionPreferences: [selectedReligion],
      });
      onApplied();
      onClose();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to save filters. Please try again.',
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
            <Text style={styles.title}>Set Your Match Vibe ✨</Text>
            <TouchableOpacity
              onPress={onClose}
              style={styles.closeBtn}
              accessibilityRole="button"
              accessibilityLabel="Close match preferences"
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
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.content}
            >
              <Text style={styles.sectionLabel}>Age Range</Text>
              <View style={styles.ageRow}>
                <View style={styles.ageBox}>
                  <Text style={styles.ageBoxLabel}>Min Age</Text>
                  <View style={styles.stepper}>
                    <TouchableOpacity
                      style={styles.stepperBtn}
                      onPress={() => adjustMinAge(-1)}
                    >
                      <Ionicons name="remove" size={16} color="#111827" />
                    </TouchableOpacity>
                    <Text style={styles.ageValue}>{minAge}</Text>
                    <TouchableOpacity
                      style={styles.stepperBtn}
                      onPress={() => adjustMinAge(1)}
                    >
                      <Ionicons name="add" size={16} color="#111827" />
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.ageBox}>
                  <Text style={styles.ageBoxLabel}>Max Age</Text>
                  <View style={styles.stepper}>
                    <TouchableOpacity
                      style={styles.stepperBtn}
                      onPress={() => adjustMaxAge(-1)}
                    >
                      <Ionicons name="remove" size={16} color="#111827" />
                    </TouchableOpacity>
                    <Text style={styles.ageValue}>{maxAge}</Text>
                    <TouchableOpacity
                      style={styles.stepperBtn}
                      onPress={() => adjustMaxAge(1)}
                    >
                      <Ionicons name="add" size={16} color="#111827" />
                    </TouchableOpacity>
                  </View>
                </View>
              </View>

              <Text style={styles.sectionLabel}>Maximum Distance</Text>
              <View style={styles.chipGrid}>
                {DISTANCE_OPTIONS.map((option) => {
                  const active = selectedDistance === option;
                  return (
                    <TouchableOpacity
                      key={option}
                      style={[styles.chip, active && styles.chipActive]}
                      onPress={() => setSelectedDistance(option)}
                    >
                      <Text
                        style={[styles.chipText, active && styles.chipTextActive]}
                      >
                        {option}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.sectionLabel}>Religion Preference</Text>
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
                        {religion}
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
              {isSaving ? 'Updating Your Vibe…' : 'Find My Vibe ✨'}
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
    paddingHorizontal: 20,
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
  ageRow: {
    flexDirection: 'row',
    gap: 12,
  },
  ageBox: {
    flex: 1,
    backgroundColor: '#F9FAFB',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  ageBoxLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 8,
    textAlign: 'center',
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stepperBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    justifyContent: 'center',
    alignItems: 'center',
  },
  ageValue: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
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
