import React, { useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Switch,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useFocusEffect } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/hooks/use-theme';
import { SubscriptionIcon } from '@/components/SettingsIcons';
import {
  getNotificationSettings,
  getCachedNotificationSettings,
  readLocalNotificationSettings,
  saveNotificationSettings,
  DEFAULT_NOTIFICATION_SETTINGS,
  type NotificationSettingsMap,
} from '@/utils/notificationPersistence';

interface NotificationSettingItem {
  id: string;
  title: string;
  subtitle: string;
}

const NOTIFICATION_ITEMS: NotificationSettingItem[] = [
  {
    id: 'push',
    title: 'Push notifications',
    subtitle: 'Enable and Disable',
  },
  {
    id: 'matches',
    title: 'New Matches',
    subtitle: 'When some one likes you',
  },
  {
    id: 'messages',
    title: 'Messages',
    subtitle: 'New messages from your matches',
  },
  {
    id: 'likes',
    title: 'Likes',
    subtitle: 'When some one likes your profile',
  },
  {
    id: 'profileViews',
    title: 'Profile Views',
    subtitle: 'When some one views your profile',
  },
  {
    id: 'reminders',
    title: 'Reminders',
    subtitle: 'Daily reminders to keep you active',
  },
  {
    id: 'promotions',
    title: 'Promotions',
    subtitle: 'Offers and updates from us',
  },
];

export default function NotificationScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const { theme, isDark } = useTheme();

  // State for each toggle (defaults initialized, updated from persistent storage & backend)
  const initialState = getCachedNotificationSettings() ?? DEFAULT_NOTIFICATION_SETTINGS;
  const [toggleState, setToggleState] = useState<NotificationSettingsMap>(initialState);
  const toggleStateRef = useRef<NotificationSettingsMap>(initialState);
  const interactionVersionRef = useRef(0);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      let remoteResolved = false;
      const startVersion = interactionVersionRef.current;

      void readLocalNotificationSettings().then((localSaved) => {
        if (
          active &&
          !remoteResolved &&
          localSaved &&
          interactionVersionRef.current === startVersion
        ) {
          toggleStateRef.current = localSaved;
          setToggleState(localSaved);
        }
      });

      void getNotificationSettings().then((saved) => {
        remoteResolved = true;
        if (active && interactionVersionRef.current === startVersion) {
          toggleStateRef.current = saved;
          setToggleState(saved);
        }
      });

      return () => {
        active = false;
      };
    }, []),
  );

  const handleToggle = (id: string, value: boolean) => {
    const prev = toggleStateRef.current;
    if (id !== 'push' && !prev.push) {
      return;
    }

    const next: NotificationSettingsMap =
      id === 'push'
        ? (Object.fromEntries(
            Object.keys(prev).map((settingId) => [settingId, value]),
          ) as NotificationSettingsMap)
        : {
            ...prev,
            [id]: value,
          };

    interactionVersionRef.current += 1;
    toggleStateRef.current = next;
    setToggleState(next);
    void saveNotificationSettings(next);
  };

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
          <Text style={[styles.headerTitle, { color: theme.text }]}>{t('notifications.title')}</Text>
          <View style={styles.headerRightSpacer} />
        </View>

        {/* List of Notification Settings */}
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {NOTIFICATION_ITEMS.map((item) => {
            const isEnabled = !!toggleState[item.id];
            const isDisabled = item.id !== 'push' && !toggleState.push;
            const itemTitleKey = item.id === 'matches' ? 'newMatches' : item.id;
            const title = t(`notifications.${itemTitleKey}`, { defaultValue: item.title });
            const subtitle = t(`notifications.${itemTitleKey}Subtitle`, { defaultValue: item.subtitle });
            return (
              <View key={item.id} style={[styles.cardItem, { backgroundColor: isDark ? '#16191E' : '#FFFFFF', borderColor: isDark ? '#262A32' : '#EFF2F5' }]}>
                <View style={styles.cardLeft}>
                  <View style={styles.iconContainer}>
                    <SubscriptionIcon size={24} color={brandIconColor} />
                  </View>
                  <View style={styles.textContainer}>
                    <Text style={[styles.itemTitle, { color: theme.text }]}>{title}</Text>
                    <Text style={[styles.itemSubtitle, { color: isDark ? '#94A3B8' : '#64748B' }]}>{subtitle}</Text>
                  </View>
                </View>

                {/* Switch Toggle */}
                <Switch
                  value={isEnabled}
                  disabled={isDisabled}
                  style={isDisabled ? styles.disabledSwitch : undefined}
                  onValueChange={(val) => handleToggle(item.id, val)}
                  trackColor={{ false: isDark ? '#334155' : '#E2E8F0', true: brandIconColor }}
                  thumbColor="#FFFFFF"
                  ios_backgroundColor={isDark ? '#334155' : '#E2E8F0'}
                />
              </View>
            );
          })}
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
    paddingRight: 10,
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
  disabledSwitch: {
    opacity: 0.5,
  },
});
