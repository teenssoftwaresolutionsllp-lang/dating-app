import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  StatusBar,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { useTheme } from "@/hooks/use-theme";
import {
  getStoredUserProfile,
  updateStoredUserProfile,
} from "@/constants/userProfile";
import { updateCurrentProfile } from "@/services/profileApi";

interface NatureOption {
  id: string;
  label: string;
  iconName: keyof typeof Ionicons.glyphMap;
}

export const NATURE_OPTIONS: NatureOption[] = [
  { id: "Caring", label: "Caring", iconName: "heart" },
  { id: "Fun & Funny", label: "Fun & Funny", iconName: "happy" },
  { id: "Peaceful", label: "Peaceful", iconName: "leaf" },
  { id: "Deep Talks", label: "Deep Talks", iconName: "chatbubbles" },
  { id: "Romantic", label: "Romantic", iconName: "rose" },
  { id: "Adventurous", label: "Adventurous", iconName: "compass" },
  { id: "Classy", label: "Classy", iconName: "sparkles" },
  { id: "Chill", label: "Chill", iconName: "cafe" },
  { id: "Positive", label: "Positive", iconName: "sunny" },
  { id: "Creative", label: "Creative", iconName: "color-palette" },
];

const NATURE_KEY_MAP: Record<string, string> = {
  Caring: "onboarding.steps.nature.caring",
  "Fun & Funny": "onboarding.steps.nature.funFunny",
  Peaceful: "onboarding.steps.nature.peaceful",
  "Deep Talks": "onboarding.steps.nature.deepTalks",
  Romantic: "onboarding.steps.nature.romantic",
  Adventurous: "onboarding.steps.nature.adventurous",
  Classy: "onboarding.steps.nature.classy",
  Chill: "onboarding.steps.nature.chill",
  Positive: "onboarding.steps.nature.positive",
  Creative: "onboarding.steps.nature.creative",
};

export default function EditNatureScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const theme = useTheme();
  const isDark = theme.isDark;
  const brandIconColor = isDark ? "#2DD4BF" : "#0D7A74";
  const profile = getStoredUserProfile();

  const getNatureLabel = (trait: string) => {
    const key = NATURE_KEY_MAP[trait];
    return key ? t(key) : trait;
  };
  const initialSelected =
    profile.nature && profile.nature.length > 0
      ? profile.nature
      : profile.vibes && profile.vibes.length > 0
        ? profile.vibes
        : [];

  const [selectedTraits, setSelectedTraits] =
    useState<string[]>(initialSelected);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const toggleTrait = (id: string) => {
    if (selectedTraits.includes(id)) {
      setSelectedTraits(selectedTraits.filter((v) => v !== id));
    } else {
      if (selectedTraits.length < 5) {
        setSelectedTraits([...selectedTraits, id]);
      }
    }
  };

  const handleSave = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      updateStoredUserProfile({
        nature: selectedTraits,
        vibes: selectedTraits,
      });
      await updateCurrentProfile({
        vibes: selectedTraits,
        nature: selectedTraits,
      } as any).catch((e: unknown) => {
        console.warn("Backend sync warning on nature update:", e);
      });
      router.back();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} backgroundColor={theme.background} />
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        {/* Header */}
        <View style={[styles.header, { backgroundColor: theme.background, borderBottomColor: isDark ? '#262A32' : '#F3F4F6' }]}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => router.back()}
            activeOpacity={0.7}
          >
            <Ionicons name="chevron-back" size={24} color={brandIconColor} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.text }]}>{t('editScreens.nature.title')}</Text>
          <TouchableOpacity
            style={styles.saveHeaderBtn}
            onPress={handleSave}
            activeOpacity={0.8}
          >
            <Text style={styles.saveHeaderBtnText}>
              {isSubmitting ? t('common.saving') : t('common.save')}
            </Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.titleCountRow}>
            <Text style={[styles.sectionHeading, { color: theme.text }]}>{t('editScreens.nature.heading')}</Text>
            <Text style={[styles.counterText, { backgroundColor: isDark ? '#112926' : '#E6FFFA', color: brandIconColor }]}>
              {selectedTraits.length} / 5
            </Text>
          </View>
          <Text style={[styles.sectionSubtitle, { color: isDark ? '#94A3B8' : '#6B7280' }]}>
            {t('editScreens.nature.desc')}
          </Text>

          {/* Nature Grid */}
          <View style={styles.gridContainer}>
            {NATURE_OPTIONS.map((item) => {
              const isSelected = selectedTraits.includes(item.id);
              return (
                <TouchableOpacity
                  key={item.id}
                  style={[
                    styles.traitCard,
                    {
                      backgroundColor: isDark ? '#16191E' : '#F9FAFB',
                      borderColor: isDark ? '#262A32' : '#E5E7EB',
                    },
                    isSelected && [styles.traitCardSelected, {
                      backgroundColor: isDark ? '#112926' : '#F0FDFA',
                      borderColor: brandIconColor,
                    }],
                  ]}
                  onPress={() => toggleTrait(item.id)}
                  activeOpacity={0.8}
                >
                  <View
                    style={[
                      styles.iconCircle,
                      { backgroundColor: isDark ? '#1E232B' : '#F3F4F6' },
                      isSelected && [styles.iconCircleSelected, { backgroundColor: isDark ? '#163833' : '#CCFBF1' }],
                    ]}
                  >
                    <Ionicons
                      name={item.iconName}
                      size={20}
                      color={isSelected ? brandIconColor : (isDark ? '#94A3B8' : '#6B7280')}
                    />
                  </View>
                  <Text
                    style={[
                      styles.traitLabel,
                      { color: isDark ? '#CBD5E1' : '#374151' },
                      isSelected && [styles.traitLabelSelected, { color: brandIconColor }],
                    ]}
                  >
                    {getNatureLabel(item.id)}
                  </Text>
                  {isSelected && (
                    <View style={[styles.checkBadge, { backgroundColor: brandIconColor }]}>
                      <Ionicons name="checkmark" size={12} color="#FFFFFF" />
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    maxWidth: 480,
    width: "100%",
    alignSelf: "center",
  },
  header: {
    height: 56,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  backBtn: {
    padding: 6,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#111827",
  },
  saveHeaderBtn: {
    backgroundColor: "#0D7A74",
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 16,
  },
  saveHeaderBtnText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 14,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 32,
  },
  titleCountRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  sectionHeading: {
    fontSize: 18,
    fontWeight: "700",
    color: "#111827",
  },
  counterText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#0D7A74",
    backgroundColor: "#E6FFFA",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: "#6B7280",
    lineHeight: 20,
    marginBottom: 20,
  },
  gridContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  traitCard: {
    width: "48%",
    backgroundColor: "#F9FAFB",
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 12,
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: "#E5E7EB",
    position: "relative",
    gap: 8,
  },
  traitCardSelected: {
    backgroundColor: "#F0FDFA",
    borderColor: "#0D7A74",
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#F3F4F6",
    justifyContent: "center",
    alignItems: "center",
  },
  iconCircleSelected: {
    backgroundColor: "#CCFBF1",
  },
  traitLabel: {
    fontSize: 13.5,
    fontWeight: "600",
    color: "#374151",
  },
  traitLabelSelected: {
    color: "#0F766E",
    fontWeight: "700",
  },
  checkBadge: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: "#0D7A74",
    justifyContent: "center",
    alignItems: "center",
  },
});
