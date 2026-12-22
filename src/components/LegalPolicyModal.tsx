import React, { useEffect, useRef } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/hooks/use-theme';

export type LegalPolicyTab = 'terms' | 'privacy';

interface LegalPolicyModalProps {
  visible: boolean;
  activeTab: LegalPolicyTab;
  onSelectTab: (tab: LegalPolicyTab) => void;
  onClose: () => void;
}

interface PolicySection {
  title: string;
  content: string;
}

const TERMS_SECTIONS: PolicySection[] = [
  {
    title: '1. Acceptance of Terms',
    content:
      'By creating an account or using our dating platform, you agree to be bound by these Terms & Conditions. If you do not agree with any part of these terms, please do not proceed or use the app.',
  },
  {
    title: '2. Eligibility (18+ Only)',
    content:
      'You must be at least 18 years of age to register, verify your identity, and interact with other members. By verifying your mobile number via OTP, you confirm that you meet the legal age requirement.',
  },
  {
    title: '3. Profile Accuracy & Verification',
    content:
      'You agree to provide truthful profile information and genuine photos of yourself. We use live selfie and government ID verification checks to help keep our community safe and authentic.',
  },
  {
    title: '4. Respectful Conduct & Safety',
    content:
      'Treat fellow members with kindness and respect. Harassment, impersonation, hate speech, spam, unsolicited explicit material, solicitation, or abusive behavior are strictly prohibited.',
  },
  {
    title: '5. User Content & Responsibility',
    content:
      'You are solely responsible for the photos, bios, messages, and other content you share on the platform. Do not upload content that violates third-party rights or applicable laws.',
  },
  {
    title: '6. Account Suspension & Termination',
    content:
      'We reserve the right to suspend or permanently terminate accounts that violate these Terms & Conditions, fail safety checks, or misuse the platform in any way.',
  },
];

const PRIVACY_SECTIONS: PolicySection[] = [
  {
    title: '1. Information We Collect',
    content:
      'To create and protect your account, we collect your mobile number for OTP authentication, basic profile details (name, date of birth, gender, location, interests, preferences), and photos or KYC verification documents you choose to submit.',
  },
  {
    title: '2. How We Use Your Information',
    content:
      'We use your information to authenticate your account, personalize compatibility matches, enable real-time chat and calling features, verify authenticity, and enforce community safety.',
  },
  {
    title: '3. Data Security & Encryption',
    content:
      'All network communications are encrypted using standard TLS/SSL protocols. Sensitive profile media and verification assets are stored using encrypted cloud infrastructure with strict access controls.',
  },
  {
    title: '4. Privacy & Data Sharing',
    content:
      'We respect your privacy and never sell your personal data or mobile number to third parties. Only the profile details you choose to publish are visible to potential matches, and sensitive verification documents remain strictly confidential.',
  },
  {
    title: '5. Your Controls & Account Rights',
    content:
      'You can update your profile details, block or report users, deactivate your account temporarily, or permanently delete your account and associated data at any time from Settings.',
  },
  {
    title: '6. Support & Inquiries',
    content:
      'If you have questions about your privacy or want to report a safety concern, you can reach our moderation and support team through Settings -> Terms & Security -> Report a Problem.',
  },
];

export function LegalPolicyModal({
  visible,
  activeTab,
  onSelectTab,
  onClose,
}: LegalPolicyModalProps) {
  const theme = useTheme();
  const isDark = Boolean(theme.isDark);
  const scrollRef = useRef<ScrollView>(null);

  useEffect(() => {
    if (visible) {
      scrollRef.current?.scrollTo({ y: 0, animated: false });
    }
  }, [visible, activeTab]);

  const handleSelectTab = (tab: LegalPolicyTab) => {
    onSelectTab(tab);
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  };

  const sections = activeTab === 'terms' ? TERMS_SECTIONS : PRIVACY_SECTIONS;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Close legal popup"
        />

        <View
          style={[
            styles.card,
            {
              backgroundColor: theme.modalBackground,
              borderColor: theme.cardBorder,
            },
          ]}
        >
          {/* Modal Header */}
          <View style={[styles.header, { borderBottomColor: theme.divider }]}>
            <View style={styles.headerTitleWrap}>
              <View
                style={[
                  styles.headerBadge,
                  {
                    backgroundColor: isDark
                      ? 'rgba(0, 213, 217, 0.14)'
                      : '#E6FFFA',
                  },
                ]}
              >
                <Ionicons
                  name={
                    activeTab === 'terms'
                      ? 'document-text-outline'
                      : 'shield-checkmark-outline'
                  }
                  size={18}
                  color={isDark ? '#2DD4BF' : '#0D7A74'}
                />
              </View>
              <Text style={[styles.headerTitle, { color: theme.text }]}>
                {activeTab === 'terms'
                  ? 'Terms & Conditions'
                  : 'Privacy Policy'}
              </Text>
            </View>

            <TouchableOpacity
              onPress={onClose}
              activeOpacity={0.7}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              accessibilityRole="button"
              accessibilityLabel="Close"
              style={[
                styles.closeButton,
                { backgroundColor: theme.cardSecondary },
                Platform.OS === 'web' && ({ cursor: 'pointer' } as any),
              ]}
            >
              <Ionicons name="close" size={18} color={theme.text} />
            </TouchableOpacity>
          </View>

          {/* Switchable Tabs */}
          <View
            style={[
              styles.tabsContainer,
              {
                backgroundColor: theme.cardSecondary,
                borderColor: theme.cardBorder,
              },
            ]}
          >
            <Pressable
              onPress={() => handleSelectTab('terms')}
              accessibilityRole="tab"
              accessibilityState={{ selected: activeTab === 'terms' }}
              style={[
                styles.tabButton,
                activeTab === 'terms' && {
                  backgroundColor: theme.primaryButton,
                },
                Platform.OS === 'web' && ({ cursor: 'pointer' } as any),
              ]}
            >
              <Text
                style={[
                  styles.tabText,
                  {
                    color:
                      activeTab === 'terms'
                        ? '#000000'
                        : theme.textSecondary,
                    fontFamily:
                      activeTab === 'terms'
                        ? 'DM_Sans_700Bold'
                        : 'DM_Sans_500Medium',
                  },
                ]}
              >
                Terms & Conditions
              </Text>
            </Pressable>

            <Pressable
              onPress={() => handleSelectTab('privacy')}
              accessibilityRole="tab"
              accessibilityState={{ selected: activeTab === 'privacy' }}
              style={[
                styles.tabButton,
                activeTab === 'privacy' && {
                  backgroundColor: theme.primaryButton,
                },
                Platform.OS === 'web' && ({ cursor: 'pointer' } as any),
              ]}
            >
              <Text
                style={[
                  styles.tabText,
                  {
                    color:
                      activeTab === 'privacy'
                        ? '#000000'
                        : theme.textSecondary,
                    fontFamily:
                      activeTab === 'privacy'
                        ? 'DM_Sans_700Bold'
                        : 'DM_Sans_500Medium',
                  },
                ]}
              >
                Privacy Policy
              </Text>
            </Pressable>
          </View>

          {/* Scrollable Policy Body */}
          <ScrollView
            ref={scrollRef}
            style={styles.scrollView}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator
          >
            <Text style={[styles.lastUpdated, { color: theme.subtext }]}>
              Last Updated: May 20, 2024
            </Text>

            {sections.map((section) => (
              <View key={section.title} style={styles.section}>
                <Text style={[styles.sectionTitle, { color: theme.text }]}>
                  {section.title}
                </Text>
                <Text
                  style={[
                    styles.sectionContent,
                    { color: theme.textSecondary },
                  ]}
                >
                  {section.content}
                </Text>
              </View>
            ))}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.58)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 32,
  },
  card: {
    width: '100%',
    maxWidth: 440,
    maxHeight: '80%',
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 18,
    elevation: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  headerTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    paddingRight: 8,
  },
  headerBadge: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontFamily: 'DM_Sans_700Bold',
    fontSize: 16,
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabsContainer: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginTop: 14,
    marginBottom: 4,
    padding: 4,
    borderRadius: 12,
    borderWidth: 1,
    gap: 4,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 9,
    paddingHorizontal: 8,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabText: {
    fontSize: 12.5,
    textAlign: 'center',
  },
  scrollView: {
    flexGrow: 0,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 22,
    gap: 16,
  },
  lastUpdated: {
    fontFamily: 'DM_Sans_400Regular',
    fontSize: 12,
  },
  section: {
    gap: 5,
  },
  sectionTitle: {
    fontFamily: 'DM_Sans_700Bold',
    fontSize: 14,
    lineHeight: 20,
  },
  sectionContent: {
    fontFamily: 'DM_Sans_400Regular',
    fontSize: 13,
    lineHeight: 19,
  },
});
