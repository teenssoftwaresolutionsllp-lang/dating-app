import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/hooks/use-theme';
import { LargeDocShieldIcon } from '@/components/SettingsIcons';

interface TermsSection {
  title: string;
  content: string;
}

export default function TermsOfUseScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const { theme, isDark } = useTheme();

  const termsData: TermsSection[] = [
    {
      title: t('editScreens.termsOfUse.section1Title'),
      content: t('editScreens.termsOfUse.section1Content'),
    },
    {
      title: t('editScreens.termsOfUse.section2Title'),
      content: t('editScreens.termsOfUse.section2Content'),
    },
    {
      title: t('editScreens.termsOfUse.section3Title'),
      content: t('editScreens.termsOfUse.section3Content'),
    },
    {
      title: t('editScreens.termsOfUse.section4Title'),
      content: t('editScreens.termsOfUse.section4Content'),
    },
    {
      title: t('editScreens.termsOfUse.section5Title'),
      content: t('editScreens.termsOfUse.section5Content'),
    },
  ];

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/settings');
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
          <Text style={[styles.headerTitle, { color: theme.text }]}>{t('editScreens.termsOfUse.title')}</Text>
          <View style={styles.headerRightSpacer} />
        </View>

        {/* Scroll Content */}
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Top Badge Icon & Last Updated Date */}
          <View style={styles.topGraphicWrapper}>
            <View style={styles.iconCircleWrapper}>
              <LargeDocShieldIcon size={56} color="#4FD1C5" />
            </View>
            <Text style={[styles.lastUpdatedText, { color: isDark ? '#94A3B8' : '#64748B' }]}>{t('editScreens.termsOfUse.lastUpdated')}</Text>
          </View>

          {/* Terms Sections */}
          <View style={styles.sectionsContainer}>
            {termsData.map((section, index) => (
              <View key={index} style={styles.sectionItem}>
                <Text style={[styles.sectionTitle, { color: theme.text }]}>{section.title}</Text>
                <Text style={[styles.sectionContent, { color: isDark ? '#94A3B8' : '#64748B' }]}>{section.content}</Text>
              </View>
            ))}
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    paddingTop: 0,
  },
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    maxWidth: 500,
    width: '100%',
    alignSelf: 'center',
  },
  header: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    backgroundColor: '#FFFFFF',
  },
  backButton: {
    padding: 6,
    marginLeft: -6,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    fontFamily: 'DM_Sans_700Bold',
    color: '#0F172A',
    textAlign: 'center',
  },
  headerRightSpacer: {
    width: 32,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 40,
  },
  topGraphicWrapper: {
    alignItems: 'center',
    marginVertical: 18,
  },
  iconCircleWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  lastUpdatedText: {
    fontSize: 12.5,
    fontFamily: 'DM_Sans_400Regular',
    color: '#64748B',
  },
  sectionsContainer: {
    marginTop: 12,
    gap: 22,
  },
  sectionItem: {
    gap: 6,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    fontFamily: 'DM_Sans_700Bold',
    color: '#0F172A',
    lineHeight: 22,
  },
  sectionContent: {
    fontSize: 13,
    fontFamily: 'DM_Sans_400Regular',
    color: '#64748B',
    lineHeight: 20,
  },
});
