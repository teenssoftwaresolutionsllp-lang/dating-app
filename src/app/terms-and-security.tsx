import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Modal,
  Alert,
  StatusBar,
  TextInput,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { SubscriptionIcon } from '@/components/SettingsIcons';
import { ASSET_IMAGES } from '@/constants/datingData';
import { formatApiImageUrl } from '@/services/api';
import {
  getBlockedUsers,
  unblockUser,
  type BlockedUserItem,
} from '@/services/matchApi';
import { submitProblemReport } from '@/services/accountApi';

const PROBLEM_CATEGORIES = [
  { id: 'bug', label: 'App Bug' },
  { id: 'safety', label: 'Safety / Abuse' },
  { id: 'account', label: 'Account Issue' },
  { id: 'payment', label: 'Payments' },
  { id: 'other', label: 'Other' },
];

interface SecurityItem {
  id: string;
  title: string;
  subtitle: string;
  details: string;
}

const SECURITY_ITEMS: SecurityItem[] = [
  {
    id: 'privacy',
    title: 'Privacy Policy',
    subtitle: 'How we collect, use and protect your data',
    details:
      'We respect your privacy. We collect essential information such as your name, date of birth, preferences, and verified photos to provide personalized matchmaking services. We never sell your personal data to third parties.',
  },
  {
    id: 'dataSecurity',
    title: 'Data Security',
    subtitle: 'Our Security practices and measures',
    details:
      'All data transmitted is encrypted using standard TLS/SSL protocols. Photos and sensitive profile data are securely stored in encrypted cloud storage with multi-layered access controls.',
  },
  {
    id: 'accountSecurity',
    title: 'Account Security',
    subtitle: 'Tips to keep your account safe',
    details:
      'Enable two-factor authentication via SMS OTP. Never share your OTP codes or passwords with anyone. Beware of phishing links or requests for monetary transfers.',
  },
  {
    id: 'blockedUsers',
    title: 'Blocked Users',
    subtitle: 'Manage users you have blocked',
    details:
      'You currently have 0 blocked users. When you block a user, they will no longer be able to see your profile, send messages, or appear in your matches.',
  },
  {
    id: 'reportProblem',
    title: 'Report a Problem',
    subtitle: 'Report issues or inappropriate behavior',
    details:
      'If you experience technical issues, fake profiles, harassment, or inappropriate behavior, you can report them directly to our 24/7 moderation team.',
  },
];

export default function TermsAndSecurityScreen() {
  const router = useRouter();
  const [activeItem, setActiveItem] = useState<SecurityItem | null>(null);
  const [showBlockedModal, setShowBlockedModal] = useState(false);
  const [blockedUsers, setBlockedUsers] = useState<BlockedUserItem[]>([]);
  const [isLoadingBlocked, setIsLoadingBlocked] = useState(false);
  const [blockedError, setBlockedError] = useState<string | null>(null);
  const [unblockingUserId, setUnblockingUserId] = useState<string | null>(null);

  const [showReportModal, setShowReportModal] = useState(false);
  const [problemCategory, setProblemCategory] = useState('bug');
  const [problemSubject, setProblemSubject] = useState('');
  const [problemDescription, setProblemDescription] = useState('');
  const [isSubmittingProblem, setIsSubmittingProblem] = useState(false);
  const [problemError, setProblemError] = useState<string | null>(null);

  const loadBlockedUsers = useCallback(async () => {
    setIsLoadingBlocked(true);
    setBlockedError(null);
    try {
      const list = await getBlockedUsers();
      setBlockedUsers(list);
    } catch (error) {
      setBlockedError(
        error instanceof Error ? error.message : 'Unable to load blocked users.',
      );
    } finally {
      setIsLoadingBlocked(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadBlockedUsers();
    }, [loadBlockedUsers]),
  );

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/settings');
    }
  };

  const handleAction = (item: SecurityItem) => {
    if (item.id === 'blockedUsers') {
      setShowBlockedModal(true);
      void loadBlockedUsers();
    } else if (item.id === 'reportProblem') {
      setProblemError(null);
      setShowReportModal(true);
    } else if (item.id === 'dataDownload') {
      Alert.alert(
        'Request Data Archive',
        'Would you like us to generate and email your personal data archive?',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Request',
            onPress: () =>
              Alert.alert('Request Submitted', 'You will receive a download link within 24 hours.'),
          },
        ]
      );
    } else {
      setActiveItem(item);
    }
  };

  const confirmUnblock = (user: BlockedUserItem) => {
    Alert.alert(
      'Unblock User',
      `Unblock ${user.name}? They may appear in discovery again.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Unblock',
          onPress: () => void handleUnblockUser(user.userId),
        },
      ],
    );
  };

  const handleUnblockUser = async (targetUserId: string) => {
    if (unblockingUserId) return;
    setUnblockingUserId(targetUserId);
    setBlockedError(null);
    try {
      await unblockUser(targetUserId);
      setBlockedUsers((prev) => prev.filter((u) => u.userId !== targetUserId));
    } catch (error) {
      setBlockedError(
        error instanceof Error ? error.message : 'Unable to unblock user.',
      );
    } finally {
      setUnblockingUserId(null);
    }
  };

  const handleSubmitProblem = async () => {
    const trimmedSubject = problemSubject.trim();
    const trimmedDesc = problemDescription.trim();
    if (trimmedSubject.length < 3) {
      setProblemError('Please enter a subject (at least 3 characters).');
      return;
    }
    if (trimmedDesc.length < 10) {
      setProblemError('Please describe the problem in at least 10 characters.');
      return;
    }

    setIsSubmittingProblem(true);
    setProblemError(null);
    try {
      await submitProblemReport({
        category: problemCategory,
        subject: trimmedSubject,
        description: trimmedDesc,
      });
      setProblemSubject('');
      setProblemDescription('');
      setProblemCategory('bug');
      setShowReportModal(false);
      Alert.alert(
        'Report Submitted',
        'Thank you! Your message has been sent to our support team.',
      );
    } catch (error) {
      setProblemError(
        error instanceof Error ? error.message : 'Unable to submit report right now.',
      );
    } finally {
      setIsSubmittingProblem(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={handleBack}
            activeOpacity={0.7}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="chevron-back" size={24} color="#0D7A74" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Terms and Security</Text>
          <View style={styles.headerRightSpacer} />
        </View>

        {/* List Content */}
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {SECURITY_ITEMS.map((item) => {
            const dynamicSubtitle =
              item.id === 'blockedUsers'
                ? `${blockedUsers.length} blocked ${blockedUsers.length === 1 ? 'user' : 'users'} — tap to manage`
                : item.subtitle;

            return (
              <TouchableOpacity
                key={item.id}
                style={styles.cardItem}
                activeOpacity={0.75}
                onPress={() => handleAction(item)}
              >
                <View style={styles.cardLeft}>
                  <View style={styles.iconContainer}>
                    <SubscriptionIcon size={24} color="#0D7A74" />
                  </View>
                  <View style={styles.textContainer}>
                    <Text style={styles.itemTitle}>{item.title}</Text>
                    <Text style={styles.itemSubtitle}>{dynamicSubtitle}</Text>
                  </View>
                </View>
                <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Info Detail Modal */}
        <Modal
          visible={!!activeItem}
          transparent
          animationType="fade"
          onRequestClose={() => setActiveItem(null)}
        >
          <View style={styles.modalBackdrop}>
            <View style={styles.modalCard}>
              <View style={[styles.modalIconCircle, { backgroundColor: '#E6FFFA' }]}>
                <SubscriptionIcon size={30} color="#0D7A74" />
              </View>
              <Text style={styles.modalTitle}>{activeItem?.title}</Text>
              <Text style={styles.modalDesc}>{activeItem?.details}</Text>
              <TouchableOpacity
                style={styles.modalPrimaryBtn}
                onPress={() => setActiveItem(null)}
              >
                <Text style={styles.modalPrimaryBtnText}>Close</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

        {/* Blocked Users Management Modal */}
        <Modal
          visible={showBlockedModal}
          transparent
          animationType="fade"
          onRequestClose={() => setShowBlockedModal(false)}
        >
          <View style={styles.modalBackdrop}>
            <View style={styles.sheetModalCard}>
              <View style={styles.sheetHeaderRow}>
                <Text style={styles.sheetModalTitle}>Blocked Users</Text>
                <TouchableOpacity
                  onPress={() => setShowBlockedModal(false)}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  <Ionicons name="close" size={22} color="#64748B" />
                </TouchableOpacity>
              </View>
              <Text style={styles.sheetModalSubtitle}>
                Blocked users cannot see your profile, send messages, or appear in your matches.
              </Text>

              {blockedError ? (
                <Text style={styles.inlineErrorText}>{blockedError}</Text>
              ) : null}

              {isLoadingBlocked ? (
                <ActivityIndicator color="#0D7A74" style={{ marginVertical: 28 }} />
              ) : blockedUsers.length === 0 ? (
                <View style={styles.emptyBlockedBox}>
                  <Ionicons name="shield-checkmark-outline" size={38} color="#0D7A74" />
                  <Text style={styles.emptyBlockedTitle}>No Blocked Users</Text>
                  <Text style={styles.emptyBlockedDesc}>
                    You haven&apos;t blocked anyone. Users you block from Matches or Chats will show up here.
                  </Text>
                </View>
              ) : (
                <ScrollView
                  style={styles.blockedScroll}
                  showsVerticalScrollIndicator={false}
                >
                  {blockedUsers.map((user) => {
                    const avatar = user.primaryPhoto
                      ? { uri: formatApiImageUrl(user.primaryPhoto) }
                      : ASSET_IMAGES.userProfile;
                    const metaParts = [
                      user.age ? `${user.age}` : null,
                      user.city || null,
                    ].filter(Boolean);
                    const isUnblocking = unblockingUserId === user.userId;

                    return (
                      <View key={user.userId} style={styles.blockedRow}>
                        <Image source={avatar} style={styles.blockedAvatar} />
                        <View style={styles.blockedInfo}>
                          <Text style={styles.blockedName} numberOfLines={1}>
                            {user.name}
                          </Text>
                          <Text style={styles.blockedMeta} numberOfLines={1}>
                            {metaParts.length > 0
                              ? metaParts.join(' • ')
                              : `Blocked ${new Date(user.blockedAt).toLocaleDateString()}`}
                          </Text>
                        </View>
                        <TouchableOpacity
                          style={[
                            styles.unblockBtn,
                            isUnblocking && { opacity: 0.6 },
                          ]}
                          onPress={() => confirmUnblock(user)}
                          disabled={Boolean(unblockingUserId)}
                          activeOpacity={0.75}
                        >
                          <Text style={styles.unblockBtnText}>
                            {isUnblocking ? '...' : 'Unblock'}
                          </Text>
                        </TouchableOpacity>
                      </View>
                    );
                  })}
                </ScrollView>
              )}

              <TouchableOpacity
                style={styles.modalPrimaryBtn}
                onPress={() => setShowBlockedModal(false)}
              >
                <Text style={styles.modalPrimaryBtnText}>Done</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

        {/* Report a Problem Modal */}
        <Modal
          visible={showReportModal}
          transparent
          animationType="fade"
          onRequestClose={() => setShowReportModal(false)}
        >
          <View style={styles.modalBackdrop}>
            <View style={styles.sheetModalCard}>
              <View style={styles.sheetHeaderRow}>
                <Text style={styles.sheetModalTitle}>Report a Problem</Text>
                <TouchableOpacity
                  onPress={() => setShowReportModal(false)}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  <Ionicons name="close" size={22} color="#64748B" />
                </TouchableOpacity>
              </View>
              <Text style={styles.sheetModalSubtitle}>
                Describe the issue or concern and our support team will look into it.
              </Text>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.categoryChipsRow}
              >
                {PROBLEM_CATEGORIES.map((cat) => {
                  const selected = problemCategory === cat.id;
                  return (
                    <TouchableOpacity
                      key={cat.id}
                      style={[
                        styles.categoryChip,
                        selected && styles.categoryChipActive,
                      ]}
                      onPress={() => setProblemCategory(cat.id)}
                      activeOpacity={0.75}
                    >
                      <Text
                        style={[
                          styles.categoryChipText,
                          selected && styles.categoryChipTextActive,
                        ]}
                      >
                        {cat.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              <Text style={styles.inputLabel}>Subject</Text>
              <TextInput
                style={styles.textInput}
                placeholder="Short summary of the problem"
                placeholderTextColor="#94A3B8"
                value={problemSubject}
                onChangeText={setProblemSubject}
                maxLength={150}
                editable={!isSubmittingProblem}
              />

              <Text style={styles.inputLabel}>Details</Text>
              <TextInput
                style={[styles.textInput, styles.textAreaInput]}
                placeholder="Tell us what happened, steps to reproduce, or who was involved..."
                placeholderTextColor="#94A3B8"
                value={problemDescription}
                onChangeText={setProblemDescription}
                multiline
                maxLength={2000}
                editable={!isSubmittingProblem}
              />

              {problemError ? (
                <Text style={styles.inlineErrorText}>{problemError}</Text>
              ) : null}

              <View style={styles.modalActionsRow}>
                <TouchableOpacity
                  style={styles.modalSecondaryBtn}
                  onPress={() => setShowReportModal(false)}
                  disabled={isSubmittingProblem}
                >
                  <Text style={styles.modalSecondaryBtnText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.modalPrimaryBtn,
                    { flex: 1.4 },
                    isSubmittingProblem && { opacity: 0.6 },
                  ]}
                  onPress={() => void handleSubmitProblem()}
                  disabled={isSubmittingProblem}
                >
                  <Text style={styles.modalPrimaryBtnText}>
                    {isSubmittingProblem ? 'Sending...' : 'Send Report'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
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
    backgroundColor: '#FAFCFC',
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
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 40,
    gap: 14,
  },
  cardItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    paddingVertical: 16,
    paddingHorizontal: 18,
    borderWidth: 1,
    borderColor: '#EFF2F5',
    shadowColor: '#64748B',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  cardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconContainer: {
    width: 34,
    height: 34,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  textContainer: {
    flex: 1,
  },
  itemTitle: {
    fontSize: 15.5,
    fontWeight: '600',
    fontFamily: 'DM_Sans_700Bold',
    color: '#0F172A',
    marginBottom: 2,
  },
  itemSubtitle: {
    fontSize: 12.5,
    fontFamily: 'DM_Sans_400Regular',
    color: '#64748B',
  },
  /* Modal */
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 10,
  },
  modalIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    fontFamily: 'DM_Sans_700Bold',
    color: '#0F172A',
    marginBottom: 8,
    textAlign: 'center',
  },
  modalDesc: {
    fontSize: 13.5,
    fontFamily: 'DM_Sans_400Regular',
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  modalPrimaryBtn: {
    width: '100%',
    backgroundColor: '#0D7A74',
    paddingVertical: 13,
    borderRadius: 14,
    alignItems: 'center',
  },
  modalPrimaryBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
    fontFamily: 'DM_Sans_700Bold',
  },
  sheetModalCard: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 22,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 10,
  },
  sheetHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  sheetModalTitle: {
    fontSize: 18,
    fontWeight: '700',
    fontFamily: 'DM_Sans_700Bold',
    color: '#0F172A',
  },
  sheetModalSubtitle: {
    fontSize: 13,
    fontFamily: 'DM_Sans_400Regular',
    color: '#64748B',
    lineHeight: 19,
    marginBottom: 14,
  },
  inlineErrorText: {
    fontSize: 12.5,
    color: '#DC2626',
    marginBottom: 10,
    textAlign: 'center',
  },
  emptyBlockedBox: {
    alignItems: 'center',
    paddingVertical: 24,
    paddingHorizontal: 12,
    gap: 8,
    marginBottom: 12,
  },
  emptyBlockedTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  emptyBlockedDesc: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 19,
  },
  blockedScroll: {
    maxHeight: 280,
    marginBottom: 14,
  },
  blockedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    gap: 12,
  },
  blockedAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F1F5F9',
  },
  blockedInfo: {
    flex: 1,
  },
  blockedName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#0F172A',
  },
  blockedMeta: {
    fontSize: 12.5,
    color: '#64748B',
    marginTop: 2,
  },
  unblockBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#E6FFFA',
    borderWidth: 1,
    borderColor: '#0D7A74',
  },
  unblockBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0D7A74',
  },
  categoryChipsRow: {
    gap: 8,
    paddingBottom: 14,
  },
  categoryChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  categoryChipActive: {
    backgroundColor: '#E6FFFA',
    borderColor: '#0D7A74',
  },
  categoryChipText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#475569',
  },
  categoryChipTextActive: {
    color: '#0D7A74',
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0F172A',
    marginBottom: 6,
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#0F172A',
    backgroundColor: '#F8FAFC',
    marginBottom: 12,
  },
  textAreaInput: {
    minHeight: 96,
    textAlignVertical: 'top',
  },
  modalActionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  modalSecondaryBtn: {
    flex: 1,
    backgroundColor: '#F1F5F9',
    paddingVertical: 13,
    borderRadius: 14,
    alignItems: 'center',
  },
  modalSecondaryBtnText: {
    color: '#475569',
    fontSize: 15,
    fontWeight: '600',
  },
});
