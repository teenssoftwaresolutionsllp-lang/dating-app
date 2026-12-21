import React from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  StatusBar,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { useTheme } from "@/hooks/use-theme";
import { DeactivateShieldIcon } from "@/components/SettingsIcons";

export default function DeactivateOrDeleteScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const { theme, isDark } = useTheme();

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/settings");
    }
  };

  const brandIconColor = isDark ? '#2DD4BF' : '#0D7A74';

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} backgroundColor={theme.background} />
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        {/* Header */}
        <View style={[styles.header, { backgroundColor: theme.background }]}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={handleBack}
            activeOpacity={0.7}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="chevron-back" size={24} color={brandIconColor} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.text }]}>{t('deactivateOrDelete.title')}</Text>
          <View style={styles.headerRightSpacer} />
        </View>

        {/* Content */}
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Top Pink Banner */}
          <View style={[styles.bannerContainer, { backgroundColor: isDark ? '#3E1818' : '#FFE4E6' }]}>
            <Text style={[styles.bannerText, { color: isDark ? '#FCA5A5' : '#1F2937' }]}>
              {t('deactivateOrDelete.banner')}
            </Text>
          </View>

          {/* Cards */}
          <View style={styles.cardsContainer}>
            {/* 1. Deactivate Account */}
            <TouchableOpacity
              style={[styles.card, { backgroundColor: isDark ? '#16191E' : '#FFFFFF', borderColor: isDark ? '#262A32' : '#F1F5F9' }]}
              activeOpacity={0.75}
              onPress={() => router.push("/deactivate-account")}
            >
              <View style={styles.cardLeft}>
                <View style={styles.iconContainer}>
                  <DeactivateShieldIcon size={24} color={isDark ? '#2DD4BF' : '#14B8A6'} />
                </View>
                <View style={styles.cardTextWrapper}>
                  <Text style={[styles.cardTitle, { color: theme.text }]}>{t('deactivateOrDelete.deactivateTitle')}</Text>
                  <Text style={[styles.cardDesc, { color: isDark ? '#94A3B8' : '#64748B' }]}>
                    {t('deactivateOrDelete.deactivateDesc')}
                  </Text>
                </View>
              </View>
              <Ionicons
                name="chevron-forward"
                size={18}
                color={brandIconColor}
                style={styles.chevron}
              />
            </TouchableOpacity>

            {/* 2. Delete Account */}
            <TouchableOpacity
              style={[styles.card, styles.deleteCard, { backgroundColor: isDark ? '#201216' : '#FFF7F7', borderColor: isDark ? '#3D1C22' : '#FEE2E2' }]}
              activeOpacity={0.75}
              onPress={() => router.push("/delete-account")}
            >
              <View style={styles.cardLeft}>
                <View
                  style={[styles.iconContainer, styles.deleteIconContainer]}
                >
                  <Ionicons name="trash-outline" size={22} color="#EF4444" />
                </View>
                <View style={styles.cardTextWrapper}>
                  <Text style={[styles.cardTitle, { color: theme.text }]}>{t('deactivateOrDelete.deleteTitle')}</Text>
                  <Text style={[styles.cardDesc, { color: isDark ? '#94A3B8' : '#64748B' }]}>
                    {t('deactivateOrDelete.deleteDesc')}
                  </Text>
                </View>
              </View>
              <Ionicons
                name="chevron-forward"
                size={18}
                color="#EF4444"
                style={styles.chevron}
              />
            </TouchableOpacity>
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
    paddingTop: 0,
  },
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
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
  },
  backButton: {
    padding: 6,
    marginLeft: -6,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "700",
    fontFamily: "DM_Sans_700Bold",
    color: "#0F172A",
    textAlign: "center",
  },
  headerRightSpacer: {
    width: 32,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 40,
  },
  bannerContainer: {
    backgroundColor: "#FFE4E6",
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 16,
    marginBottom: 24,
  },
  bannerText: {
    fontSize: 12.5,
    fontFamily: "DM_Sans_400Regular",
    color: "#1F2937",
    lineHeight: 18,
    textAlign: "left",
  },
  cardsContainer: {
    gap: 16,
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    paddingVertical: 16,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: "#F1F5F9",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  deleteCard: {
    backgroundColor: "#FFF7F7",
    borderColor: "#FEE2E2",
  },
  cardLeft: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    paddingRight: 10,
  },
  iconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
  },
  deleteIconContainer: {
    // Red icon
  },
  cardTextWrapper: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: "700",
    fontFamily: "DM_Sans_700Bold",
    color: "#0F172A",
  },
  cardDesc: {
    fontSize: 12,
    fontFamily: "DM_Sans_400Regular",
    color: "#64748B",
    lineHeight: 17,
    marginTop: 4,
  },
  chevron: {
    marginLeft: 6,
  },
});
