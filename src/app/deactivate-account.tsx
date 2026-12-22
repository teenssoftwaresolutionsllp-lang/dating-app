import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { useTheme } from "@/hooks/use-theme";
import { DeactivatePauseGraphic } from "@/components/SettingsIcons";
import { deactivateAccount } from "@/services/accountApi";
import { completeSignOutAndResetToLogin } from "@/utils/sessionNavigation";
import { getLocalizedErrorMessage } from "@/utils/localizationHelpers";

export default function DeactivateAccountScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const { theme, isDark } = useTheme();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const benefits = [
    t("deactivateAccount.benefit1"),
    t("deactivateAccount.benefit2"),
    t("deactivateAccount.benefit3"),
    t("deactivateAccount.benefit4"),
  ];

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/deactivate-or-delete");
    }
  };

  const handleDeactivate = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      await deactivateAccount();
      await completeSignOutAndResetToLogin();
    } catch (error) {
      Alert.alert(
        t("deactivateAccount.alertTitle"),
        getLocalizedErrorMessage(error, t),
      );
    } finally {
      setIsSubmitting(false);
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
          <Text style={[styles.headerTitle, { color: theme.text }]}>{t("deactivateAccount.title")}</Text>
          <View style={styles.headerRightSpacer} />
        </View>

        {/* Main Content */}
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Top Graphic */}
          <View style={styles.topGraphicWrapper}>
            <View style={styles.iconWrapper}>
              <DeactivatePauseGraphic size={76} color={brandIconColor} />
            </View>
            <Text style={[styles.mainHeading, { color: theme.text }]}>{t("deactivateAccount.mainHeading")}</Text>
            <Text style={[styles.subHeading, { color: isDark ? '#FFFFFF' : '#64748B' }]}>
              {t("deactivateAccount.subHeading")}
            </Text>
          </View>

          {/* Checklist */}
          <View style={styles.checklistContainer}>
            {benefits.map((item, index) => (
              <View key={index} style={styles.checkItem}>
                <View style={[styles.checkCircle, { backgroundColor: isDark ? '#112926' : '#CCFBF1' }]}>
                  <Ionicons name="checkmark" size={14} color={brandIconColor} />
                </View>
                <Text style={[styles.checkText, { color: theme.text }]}>{item}</Text>
              </View>
            ))}
          </View>
        </ScrollView>

        {/* Bottom Button */}
        <View style={[styles.bottomBar, { backgroundColor: theme.background }]}>
          <TouchableOpacity
            style={styles.deactivateBtn}
            activeOpacity={0.8}
            onPress={handleDeactivate}
            disabled={isSubmitting}
          >
            <Text style={styles.deactivateBtnText}>
              {isSubmitting ? t("deactivateAccount.deactivatingBtn") : t("deactivateAccount.deactivateBtn")}
            </Text>
          </TouchableOpacity>
        </View>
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
    justifyContent: "space-between",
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
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 24,
  },
  topGraphicWrapper: {
    alignItems: "center",
    marginBottom: 36,
  },
  iconWrapper: {
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },
  mainHeading: {
    fontSize: 18,
    fontWeight: "700",
    fontFamily: "DM_Sans_700Bold",
    color: "#0F172A",
    textAlign: "center",
    marginBottom: 8,
  },
  subHeading: {
    fontSize: 12.5,
    fontFamily: "DM_Sans_400Regular",
    color: "#64748B",
    textAlign: "center",
    lineHeight: 18,
    paddingHorizontal: 12,
  },
  checklistContainer: {
    gap: 18,
    paddingHorizontal: 4,
  },
  checkItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  checkCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "#A7F3D0",
    alignItems: "center",
    justifyContent: "center",
  },
  checkText: {
    fontSize: 13.5,
    fontFamily: "DM_Sans_500Medium",
    color: "#1F2937",
    flex: 1,
  },
  bottomBar: {
    paddingHorizontal: 24,
    paddingBottom: 54,
    paddingTop: 12,
    backgroundColor: "#FFFFFF",
  },
  deactivateBtn: {
    backgroundColor: "#00F5D4",
    height: 50,
    borderRadius: 25,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#00F5D4",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 3,
  },
  deactivateBtnText: {
    fontSize: 16,
    fontFamily: "DM_Sans_700Bold",
    fontWeight: "700",
    color: "#000000",
  },
});
