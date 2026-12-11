import React, { useState, useEffect } from "react";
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
import {
  getInterestsCatalog,
  updateInterests,
  type CatalogItem,
} from "@/services/profileApi";

const ALL_AVAILABLE_INTERESTS = [
  "Music",
  "Movies",
  "Travel",
  "Concerts",
  "Nature",
  "Gaming",
  "Photography",
  "Fitness",
  "Cooking",
  "Art & Design",
  "Dance",
  "Food",
  "Books",
  "Sports",
  "Pets",
  "Coding",
  "Fashion",
  "Coffee",
  "Anime",
  "Yoga",
  "Volunteering",
  "Hiking",
  "Board Games",
  "Astronomy",
];

export default function EditInterestsScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const theme = useTheme();
  const isDark = theme.isDark;
  const brandIconColor = isDark ? "#2DD4BF" : "#0D7A74";
  const profile = getStoredUserProfile();

  const getInterestLabel = (item: string) => {
    const key = 'common.interests.' + item.toLowerCase().trim();
    const tr = t(key);
    return tr !== key ? tr : item;
  };
  const [catalog, setCatalog] = useState<CatalogItem[]>([]);
  const [selectedInterests, setSelectedInterests] = useState<string[]>(
    profile.interests && profile.interests.length > 0 ? profile.interests : [],
  );
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    getInterestsCatalog().then((items) => {
      if (items && items.length > 0) {
        setCatalog(items);
        // Drop any stale locally-stored interest names that no longer exist in the catalog.
        setSelectedInterests((prev) =>
          prev.filter((name) =>
            items.some((c) => c.name.toLowerCase() === name.toLowerCase()),
          ),
        );
      }
    });
  }, []);

  const availableInterests =
    catalog.length > 0 ? catalog.map((c) => c.name) : ALL_AVAILABLE_INTERESTS;

  const toggleInterest = (interest: string) => {
    if (selectedInterests.includes(interest)) {
      if (selectedInterests.length > 1) {
        setSelectedInterests(
          selectedInterests.filter((item) => item !== interest),
        );
      }
    } else {
      setSelectedInterests([...selectedInterests, interest]);
    }
  };

  const handleSave = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      updateStoredUserProfile({ interests: selectedInterests });
      const interestIds = selectedInterests
        .map(
          (name) =>
            catalog.find((c) => c.name.toLowerCase() === name.toLowerCase())
              ?.id,
        )
        .filter((id): id is number => typeof id === "number");

      if (interestIds.length > 0) {
        await updateInterests(interestIds).catch((e) => {
          console.warn("Backend sync warning on interests update:", e);
        });
      }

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
        <View style={[styles.header, { backgroundColor: theme.background, borderBottomColor: isDark ? '#262A32' : '#F1F5F9' }]}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => router.back()}
            activeOpacity={0.7}
          >
            <Ionicons name="chevron-back" size={24} color={brandIconColor} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.text }]}>{t('editScreens.interests.title')}</Text>
          <TouchableOpacity
            style={[styles.saveHeaderBtn, { backgroundColor: isDark ? '#112926' : '#E6FFFA' }]}
            onPress={handleSave}
            activeOpacity={0.8}
          >
            <Text style={[styles.saveHeaderBtnText, { color: brandIconColor }]}>{t('common.save')}</Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Text style={[styles.sectionHeading, { color: theme.text }]}>
            {t('editScreens.interests.heading')}
          </Text>
          <Text style={[styles.sectionSubtitle, { color: isDark ? '#94A3B8' : '#64748B' }]}>
            {t('editScreens.interests.desc')}
          </Text>

          {/* Chips Grid */}
          <View style={styles.interestsWrap}>
            {availableInterests.map((interest) => {
              const isSelected = selectedInterests.includes(interest);
              return (
                <TouchableOpacity
                  key={interest}
                  style={[
                    styles.interestChip,
                    {
                      backgroundColor: isDark ? '#16191E' : '#FFFFFF',
                      borderColor: isDark ? '#262A32' : '#E2E8F0',
                    },
                    isSelected && [styles.interestChipSelected, {
                      backgroundColor: isDark ? '#112926' : '#E6FFFA',
                      borderColor: brandIconColor,
                    }],
                  ]}
                  onPress={() => toggleInterest(interest)}
                  activeOpacity={0.8}
                >
                  <Text
                    style={[
                      styles.interestChipText,
                      { color: isDark ? '#CBD5E1' : '#334155' },
                      isSelected && [styles.interestChipTextSelected, { color: brandIconColor }],
                    ]}
                  >
                    {getInterestLabel(interest)}
                  </Text>
                  {isSelected && (
                    <Ionicons
                      name="checkmark-circle"
                      size={18}
                      color={brandIconColor}
                      style={{ marginLeft: 6 }}
                    />
                  )}
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Bottom Save Button */}
          <TouchableOpacity
            style={styles.bottomSaveBtn}
            onPress={handleSave}
            activeOpacity={0.85}
          >
            <Text style={styles.bottomSaveBtnText}>
              {t('editScreens.interests.saveSelected')} ({selectedInterests.length})
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    paddingTop: 0,
  },
  container: {
    flex: 1,
    backgroundColor: "#FAFCFC",
    maxWidth: 500,
    width: "100%",
    alignSelf: "center",
  },
  header: {
    height: 56,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  backBtn: {
    padding: 6,
    marginLeft: -6,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "700",
    fontFamily: "DM_Sans_700Bold",
    color: "#0F172A",
  },
  saveHeaderBtn: {
    backgroundColor: "#E6FFFA",
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 12,
  },
  saveHeaderBtnText: {
    fontSize: 14,
    fontWeight: "700",
    fontFamily: "DM_Sans_700Bold",
    color: "#0D7A74",
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 40,
  },
  sectionHeading: {
    fontSize: 18,
    fontWeight: "700",
    fontFamily: "DM_Sans_700Bold",
    color: "#0F172A",
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: 13,
    fontFamily: "DM_Sans_400Regular",
    color: "#64748B",
    lineHeight: 19,
    marginBottom: 20,
  },
  interestsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 32,
  },
  interestChip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: "#E2E8F0",
    shadowColor: "#64748B",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  interestChipSelected: {
    backgroundColor: "#E6FFFA",
    borderColor: "#0D7A74",
  },
  interestChipText: {
    fontSize: 13.5,
    fontFamily: "DM_Sans_500Medium",
    color: "#334155",
  },
  interestChipTextSelected: {
    color: "#0D7A74",
    fontWeight: "700",
    fontFamily: "DM_Sans_700Bold",
  },
  bottomSaveBtn: {
    backgroundColor: "#0D7A74",
    paddingVertical: 15,
    borderRadius: 16,
    alignItems: "center",
    shadowColor: "#0D7A74",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  bottomSaveBtnText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
    fontFamily: "DM_Sans_700Bold",
  },
});
