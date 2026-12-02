import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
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
  getLanguagesCatalog,
  updateCurrentProfile,
  updateEducation,
  updateLanguages,
  type CatalogItem,
} from "@/services/profileApi";

const EDUCATION_OPTIONS = [
  "Graduation / B.Tech",
  "Master / M.Tech / MBA",
  "Doctorate / Ph.D",
  "Diploma / Vocational",
  "High School",
];

const RELIGION_OPTIONS = [
  "Hindu",
  "Muslim",
  "Christian",
  "Sikh",
  "Jain",
  "Buddhist",
  "Spiritual",
  "Atheist / Agnostic",
];

const RELATIONSHIP_OPTIONS = [
  "Single",
  "Never Married",
  "Divorced",
  "Separated",
  "Widowed",
];

const FOOD_OPTIONS = [
  "Vegetarian",
  "Non-Vegetarian",
  "Eggetarian",
  "Vegan",
  "Jain",
  "Foodie / Veg",
];

const DRINK_OPTIONS = ["Never", "Socially", "Frequently", "Planning to quit"];

const SMOKE_OPTIONS = ["No", "Socially", "Regularly", "Trying to quit"];

export default function EditDetailsScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const { theme, isDark } = useTheme();
  const profile = getStoredUserProfile();

  const [education, setEducation] = useState(
    profile.education || "Graduation / B.Tech",
  );
  const [languages, setLanguages] = useState(
    profile.languages || "English, Telugu",
  );
  const [religion, setReligion] = useState(profile.religion || "Hindu");
  const [profession, setProfession] = useState(
    profile.profession || "Software Engineer",
  );
  const [relationshipStatus, setRelationshipStatus] = useState(
    profile.relationshipStatus || "Single",
  );
  const [foodPreference, setFoodPreference] = useState(
    profile.foodPreference || "",
  );
  const [drinking, setDrinking] = useState(profile.drinking || "");
  const [smoking, setSmoking] = useState(profile.smoking || "");
  const [height, setHeight] = useState(profile.height || `5'10" (178 cm)`);
  const [languagesCatalog, setLanguagesCatalog] = useState<CatalogItem[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    getLanguagesCatalog().then((items) => {
      if (Array.isArray(items) && items.length > 0) {
        setLanguagesCatalog(items);
      }
    });
  }, []);

  const handleSave = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      updateStoredUserProfile({
        education: education.trim(),
        languages: languages.trim(),
        religion: religion.trim(),
        profession: profession.trim(),
        relationshipStatus: relationshipStatus.trim(),
        foodPreference: foodPreference.trim(),
        drinking: drinking.trim(),
        smoking: smoking.trim(),
        height: height.trim(),
      });

      const cmMatch = height.match(/(\d+)\s*cm/i);
      const heightCm = cmMatch ? parseInt(cmMatch[1], 10) : 178;

      const selectedLangNames = languages
        .split(",")
        .map((l) => l.trim().toLowerCase())
        .filter(Boolean);
      const languageIds = selectedLangNames
        .map(
          (name) =>
            languagesCatalog.find((c) => c.name.toLowerCase() === name)?.id,
        )
        .filter((id): id is number => typeof id === "number");

      await Promise.allSettled([
        updateCurrentProfile({
          religion: religion.trim(),
          relationshipStatus: relationshipStatus.trim(),
          foodPreference: foodPreference.trim(),
          drinking: drinking.trim(),
          smoking: smoking.trim(),
          heightCm,
        }),
        updateEducation({
          educationLevel: education.trim(),
          profession: profession.trim(),
        }),
        ...(languageIds.length > 0 ? [updateLanguages(languageIds)] : []),
      ]);

      router.back();
    } finally {
      setIsSubmitting(false);
    }
  };

  const brandIconColor = isDark ? '#2DD4BF' : '#0D7A74';

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} backgroundColor={theme.background} />
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
        <View style={[styles.container, { backgroundColor: theme.background }]}>
          {/* Header */}
          <View style={[styles.header, { backgroundColor: theme.background, borderBottomColor: isDark ? '#1F2228' : '#F1F5F9' }]}>
            <TouchableOpacity
              style={styles.backBtn}
              onPress={() => router.back()}
              activeOpacity={0.7}
            >
              <Ionicons name="chevron-back" size={24} color={brandIconColor} />
            </TouchableOpacity>
            <Text style={[styles.headerTitle, { color: theme.text }]}>{t('editScreens.details.title')}</Text>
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
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <Text style={[styles.sectionHeading, { color: theme.text }]}>{t('editScreens.details.keyDetails')}</Text>
            <Text style={[styles.sectionSubtitle, { color: isDark ? '#94A3B8' : '#64748B' }]}>
              {t('editScreens.details.desc')}
            </Text>

            {/* Profession Input */}
            <View style={styles.formGroup}>
              <Text style={[styles.fieldLabel, { color: isDark ? '#E2E8F0' : '#334155' }]}>{t('editScreens.details.professionOccupation')}</Text>
              <View style={[styles.inputWrap, { backgroundColor: isDark ? '#16191E' : '#FFFFFF', borderColor: isDark ? '#262A32' : '#E2E8F0' }]}>
                <Ionicons
                  name="briefcase-outline"
                  size={20}
                  color={brandIconColor}
                  style={styles.inputIcon}
                />
                <TextInput
                  style={[styles.textInput, { color: theme.text }]}
                  value={profession}
                  onChangeText={setProfession}
                  placeholder={t('editScreens.details.softwareEngineerPlaceholder')}
                  placeholderTextColor="#94A3B8"
                />
              </View>
            </View>

            {/* Education Selection */}
            <View style={styles.formGroup}>
              <Text style={[styles.fieldLabel, { color: isDark ? '#E2E8F0' : '#334155' }]}>{t('profile.education')}</Text>
              <View style={styles.chipsWrap}>
                {EDUCATION_OPTIONS.map((item) => (
                  <TouchableOpacity
                    key={item}
                    style={[
                      styles.choiceChip,
                      { backgroundColor: isDark ? '#16191E' : '#FFFFFF', borderColor: isDark ? '#262A32' : '#CBD5E1' },
                      education === item && [styles.choiceChipSelected, { backgroundColor: isDark ? '#112926' : '#E6FFFA', borderColor: brandIconColor }],
                    ]}
                    onPress={() => setEducation(item)}
                    activeOpacity={0.75}
                  >
                    <Text
                      style={[
                        styles.choiceChipText,
                        { color: isDark ? '#CBD5E1' : '#475569' },
                        education === item && [styles.choiceChipTextSelected, { color: brandIconColor }],
                      ]}
                    >
                      {item}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Languages Input */}
            <View style={styles.formGroup}>
              <Text style={[styles.fieldLabel, { color: isDark ? '#E2E8F0' : '#334155' }]}>{t('editScreens.details.languagesSpoken')}</Text>
              <View style={[styles.inputWrap, { backgroundColor: isDark ? '#16191E' : '#FFFFFF', borderColor: isDark ? '#262A32' : '#E2E8F0' }]}>
                <Ionicons
                  name="language-outline"
                  size={20}
                  color={brandIconColor}
                  style={styles.inputIcon}
                />
                <TextInput
                  style={[styles.textInput, { color: theme.text }]}
                  value={languages}
                  onChangeText={setLanguages}
                  placeholder={t('editScreens.details.languagesPlaceholder')}
                  placeholderTextColor="#94A3B8"
                />
              </View>
            </View>

            {/* Height & Religion Row */}
            <View style={styles.twoColumnRow}>
              <View style={[styles.formGroup, { flex: 1 }]}>
                <Text style={[styles.fieldLabel, { color: isDark ? '#E2E8F0' : '#334155' }]}>{t('profile.height')}</Text>
                <View style={[styles.inputWrap, { backgroundColor: isDark ? '#16191E' : '#FFFFFF', borderColor: isDark ? '#262A32' : '#E2E8F0' }]}>
                  <Ionicons
                    name="body-outline"
                    size={18}
                    color={brandIconColor}
                    style={styles.inputIcon}
                  />
                  <TextInput
                    style={[styles.textInput, { color: theme.text }]}
                    value={height}
                    onChangeText={setHeight}
                    placeholder={"e.g. 5'10\" (178 cm)"}
                    placeholderTextColor="#94A3B8"
                  />
                </View>
              </View>

              <View style={[styles.formGroup, { flex: 1 }]}>
                <Text style={[styles.fieldLabel, { color: isDark ? '#E2E8F0' : '#334155' }]}>{t('profile.religion')}</Text>
                <View style={[styles.inputWrap, { backgroundColor: isDark ? '#16191E' : '#FFFFFF', borderColor: isDark ? '#262A32' : '#E2E8F0' }]}>
                  <Ionicons
                    name="sparkles-outline"
                    size={18}
                    color={brandIconColor}
                    style={styles.inputIcon}
                  />
                  <TextInput
                    style={[styles.textInput, { color: theme.text }]}
                    value={religion}
                    onChangeText={setReligion}
                    placeholder={t('editScreens.details.religionPlaceholder')}
                    placeholderTextColor="#94A3B8"
                  />
                </View>
              </View>
            </View>

            {/* Relationship Status */}
            <View style={styles.formGroup}>
              <Text style={[styles.fieldLabel, { color: isDark ? '#E2E8F0' : '#334155' }]}>{t('profile.relationshipStatus')}</Text>
              <View style={styles.chipsWrap}>
                {RELATIONSHIP_OPTIONS.map((item) => (
                  <TouchableOpacity
                    key={item}
                    style={[
                      styles.choiceChip,
                      { backgroundColor: isDark ? '#16191E' : '#FFFFFF', borderColor: isDark ? '#262A32' : '#CBD5E1' },
                      relationshipStatus === item && [styles.choiceChipSelected, { backgroundColor: isDark ? '#112926' : '#E6FFFA', borderColor: brandIconColor }],
                    ]}
                    onPress={() => setRelationshipStatus(item)}
                    activeOpacity={0.75}
                  >
                    <Text
                      style={[
                        styles.choiceChipText,
                        { color: isDark ? '#CBD5E1' : '#475569' },
                        relationshipStatus === item && [
                          styles.choiceChipTextSelected,
                          { color: brandIconColor },
                        ],
                      ]}
                    >
                      {item}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Food Preference */}
            <View style={styles.formGroup}>
              <Text style={[styles.fieldLabel, { color: isDark ? '#E2E8F0' : '#334155' }]}>{t('editScreens.details.foodPreference')}</Text>
              <View style={styles.chipsWrap}>
                {FOOD_OPTIONS.map((item) => (
                  <TouchableOpacity
                    key={item}
                    style={[
                      styles.choiceChip,
                      { backgroundColor: isDark ? '#16191E' : '#FFFFFF', borderColor: isDark ? '#262A32' : '#CBD5E1' },
                      foodPreference === item && [styles.choiceChipSelected, { backgroundColor: isDark ? '#112926' : '#E6FFFA', borderColor: brandIconColor }],
                    ]}
                    onPress={() => setFoodPreference(item)}
                    activeOpacity={0.75}
                  >
                    <Text
                      style={[
                        styles.choiceChipText,
                        { color: isDark ? '#CBD5E1' : '#475569' },
                        foodPreference === item && [
                          styles.choiceChipTextSelected,
                          { color: brandIconColor },
                        ],
                      ]}
                    >
                      {item}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Drinking Habits */}
            <View style={styles.formGroup}>
              <Text style={[styles.fieldLabel, { color: isDark ? '#E2E8F0' : '#334155' }]}>{t('editScreens.details.drinkingHabits')}</Text>
              <View style={styles.chipsWrap}>
                {DRINK_OPTIONS.map((item) => (
                  <TouchableOpacity
                    key={item}
                    style={[
                      styles.choiceChip,
                      { backgroundColor: isDark ? '#16191E' : '#FFFFFF', borderColor: isDark ? '#262A32' : '#CBD5E1' },
                      drinking === item && [styles.choiceChipSelected, { backgroundColor: isDark ? '#112926' : '#E6FFFA', borderColor: brandIconColor }],
                    ]}
                    onPress={() => setDrinking(item)}
                    activeOpacity={0.75}
                  >
                    <Text
                      style={[
                        styles.choiceChipText,
                        { color: isDark ? '#CBD5E1' : '#475569' },
                        drinking === item && [styles.choiceChipTextSelected, { color: brandIconColor }],
                      ]}
                    >
                      {item}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Smoking Habits */}
            <View style={styles.formGroup}>
              <Text style={[styles.fieldLabel, { color: isDark ? '#E2E8F0' : '#334155' }]}>{t('editScreens.details.smokingHabits')}</Text>
              <View style={styles.chipsWrap}>
                {SMOKE_OPTIONS.map((item) => (
                  <TouchableOpacity
                    key={item}
                    style={[
                      styles.choiceChip,
                      { backgroundColor: isDark ? '#16191E' : '#FFFFFF', borderColor: isDark ? '#262A32' : '#CBD5E1' },
                      smoking === item && [styles.choiceChipSelected, { backgroundColor: isDark ? '#112926' : '#E6FFFA', borderColor: brandIconColor }],
                    ]}
                    onPress={() => setSmoking(item)}
                    activeOpacity={0.75}
                  >
                    <Text
                      style={[
                        styles.choiceChipText,
                        { color: isDark ? '#CBD5E1' : '#475569' },
                        smoking === item && [styles.choiceChipTextSelected, { color: brandIconColor }],
                      ]}
                    >
                      {item}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Bottom Save Button */}
            <TouchableOpacity
              style={styles.bottomSaveBtn}
              onPress={handleSave}
              activeOpacity={0.85}
            >
              <Text style={styles.bottomSaveBtnText}>{t('editScreens.details.saveDetails')}</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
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
  formGroup: {
    marginBottom: 18,
  },
  twoColumnRow: {
    flexDirection: "row",
    gap: 12,
  },
  fieldLabel: {
    fontSize: 13.5,
    fontWeight: "600",
    fontFamily: "DM_Sans_500Medium",
    color: "#334155",
    marginBottom: 8,
  },
  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    paddingHorizontal: 14,
    paddingVertical: 12,
    shadowColor: "#64748B",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  inputIcon: {
    marginRight: 10,
  },
  textInput: {
    flex: 1,
    fontSize: 14.5,
    fontFamily: "DM_Sans_400Regular",
    color: "#0F172A",
  },
  chipsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  choiceChip: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  choiceChipSelected: {
    backgroundColor: "#E6FFFA",
    borderColor: "#0D7A74",
  },
  choiceChipText: {
    fontSize: 13,
    fontFamily: "DM_Sans_400Regular",
    color: "#475569",
  },
  choiceChipTextSelected: {
    color: "#0D7A74",
    fontWeight: "700",
    fontFamily: "DM_Sans_700Bold",
  },
  bottomSaveBtn: {
    backgroundColor: "#0D7A74",
    paddingVertical: 15,
    borderRadius: 16,
    alignItems: "center",
    marginTop: 12,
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
