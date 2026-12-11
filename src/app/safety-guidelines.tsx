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

interface GuidelineItem {
  title: string;
  description: string;
}

const SAFETY_GUIDELINES: GuidelineItem[] = [
  {
    title: 'Be Yourself',
    description: 'Use genuine information and be honest while creating your profile.',
  },
  {
    title: 'Protect Your Privacy',
    description:
      "Don't share personal information such as your address, phone number, or financial details too soon.",
  },
  {
    title: 'Report & Block',
    description:
      'If you notice suspicious, abusive, or inappropriate behavior, report or block the user.',
  },
  {
    title: 'Meet safety',
    description:
      'For your first meeting, choose a public place and let someone you trust know about your plans.',
  },
];

export default function SafetyGuidelinesScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const { theme, isDark } = useTheme();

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
          <Text style={[styles.headerTitle, { color: theme.text }]}>{t('safety.title')}</Text>
          <View style={styles.headerRightSpacer} />
        </View>

        {/* Scroll Content */}
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Top Graphic */}
          <View style={styles.topGraphicWrapper}>
            <View style={styles.iconCircleWrapper}>
              <LargeDocShieldIcon size={56} color="#4FD1C5" />
            </View>
            <Text style={[styles.mainHeading, { color: theme.text }]}>{t('safety.heading')}</Text>
            <Text style={[styles.subHeading, { color: isDark ? '#94A3B8' : '#64748B' }]}>
              {t('safety.subheading')}
            </Text>
          </View>

          {/* Guidelines List */}
          <View style={styles.guidelinesContainer}>
            {SAFETY_GUIDELINES.map((item, index) => {
              const itemKeys = [
                { titleKey: 'safety.beYourselfTitle', descKey: 'safety.beYourselfDesc' },
                { titleKey: 'safety.protectPrivacyTitle', descKey: 'safety.protectPrivacyDesc' },
                { titleKey: 'safety.reportBlockTitle', descKey: 'safety.reportBlockDesc' },
                { titleKey: 'safety.meetSafelyTitle', descKey: 'safety.meetSafelyDesc' },
              ];
              const title = itemKeys[index] ? t(itemKeys[index].titleKey) : item.title;
              const description = itemKeys[index] ? t(itemKeys[index].descKey) : item.description;
              return (
                <View key={index} style={styles.guidelineItem}>
                  <Text style={[styles.guidelineTitle, { color: theme.text }]}>{title}</Text>
                  <Text style={[styles.guidelineDescription, { color: isDark ? '#94A3B8' : '#64748B' }]}>{description}</Text>
                </View>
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
    marginTop: 18,
    marginBottom: 28,
  },
  iconCircleWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  mainHeading: {
    fontSize: 19,
    fontWeight: '700',
    fontFamily: 'DM_Sans_700Bold',
    color: '#0F172A',
    textAlign: 'center',
    marginBottom: 8,
  },
  subHeading: {
    fontSize: 13,
    fontFamily: 'DM_Sans_400Regular',
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: 20,
  },
  guidelinesContainer: {
    gap: 24,
  },
  guidelineItem: {
    gap: 6,
  },
  guidelineTitle: {
    fontSize: 15.5,
    fontWeight: '700',
    fontFamily: 'DM_Sans_700Bold',
    color: '#0F172A',
  },
  guidelineDescription: {
    fontSize: 13,
    fontFamily: 'DM_Sans_400Regular',
    color: '#64748B',
    lineHeight: 20,
  },
});
