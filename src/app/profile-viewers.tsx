import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
  StatusBar,
  BackHandler,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/hooks/use-theme';

interface ViewerItem {
  id: string;
  name: string;
  subtitle: string;
  time: string;
  avatar: any;
}

const VIEWERS_DATA: ViewerItem[] = [
  {
    id: '1',
    name: 'Ananya',
    subtitle: 'Looking for serious relationship',
    time: '08:30 AM',
    avatar: require('../../assets/images/image 2.png'),
  },
  {
    id: '2',
    name: 'Swathi',
    subtitle: 'Looking for casual talk',
    time: 'Yesterday',
    avatar: require('../../assets/images/login2.png'),
  },
];
import { viewerService, FALLBACK_VIEWERS, type ProfileViewerItem } from '@/services/viewerService';

export default function ProfileViewersScreen() {
  const router = useRouter();
  const [viewers, setViewers] = useState<ProfileViewerItem[]>(FALLBACK_VIEWERS);
  const { t } = useTranslation();
  const { theme, isDark } = useTheme();

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tab)/matches' as any);
    }
  };

  useEffect(() => {
    viewerService.markAsSeen();
    viewerService.loadViewers().then((data) => {
      if (Array.isArray(data) && data.length > 0) {
        setViewers(data);
      }
    });
  }, []);

  useEffect(() => {
    const onBackPress = () => {
      handleBack();
      return true;
    };
    const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => sub.remove();
  }, []);

  return (
    <View style={[styles.outerContainer, { backgroundColor: theme.background }]}>
      <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]} edges={['top', 'bottom']}>
        <StatusBar barStyle={isDark ? "light-content" : "dark-content"} backgroundColor={theme.background} />

        {/* Header Bar */}
        <View style={[styles.header, { backgroundColor: theme.background }]}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={handleBack}
            activeOpacity={0.7}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <Ionicons name="arrow-back" size={24} color={theme.text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.text }]}>{t('editScreens.profileViewers.title')}</Text>
          <View style={styles.headerSpacer} />
        </View>

        {/* Scrollable Viewers List */}
        <ScrollView
          style={[styles.scrollView, { backgroundColor: theme.background }]}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Text style={[styles.sectionTitle, { color: theme.text }]}>{t('editScreens.profileViewers.recent')}</Text>

          <View style={styles.viewersList}>
            {viewers.map((item) => (
              <View key={item.id} style={styles.viewerCard}>
                <Image source={item.avatar} style={styles.avatar} resizeMode="cover" />
                <View style={styles.infoContainer}>
                  <Text style={[styles.nameText, { color: theme.text }]}>{item.name}</Text>
                  <Text style={[styles.subtitleText, { color: isDark ? '#94A3B8' : '#4B5563' }]}>{item.subtitle}</Text>
                </View>
                <Text style={[styles.timeText, { color: isDark ? '#64748B' : '#9CA3AF' }]}>{item.time}</Text>
              </View>
            ))}
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  outerContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  safeArea: {
    flex: 1,
    width: '100%',
    maxWidth: 480,
    backgroundColor: '#FFFFFF',
  },
  header: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    backgroundColor: '#FFFFFF',
  },
  backButton: {
    width: 36,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontFamily: 'DM_Sans_700Bold',
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
  },
  headerSpacer: {
    width: 36,
  },
  scrollView: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 30,
  },
  sectionTitle: {
    fontFamily: 'DM_Sans_500Medium',
    fontSize: 14.5,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 20,
  },
  viewersList: {
    gap: 20,
  },
  viewerCard: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#E5E7EB',
  },
  infoContainer: {
    flex: 1,
    marginLeft: 14,
    justifyContent: 'center',
  },
  nameText: {
    fontFamily: 'DM_Sans_700Bold',
    fontSize: 15.5,
    fontWeight: '700',
    color: '#111827',
  },
  subtitleText: {
    fontFamily: 'DM_Sans_400Regular',
    fontSize: 12.5,
    color: '#4B5563',
    marginTop: 3,
  },
  timeText: {
    fontFamily: 'DM_Sans_400Regular',
    fontSize: 11.5,
    color: '#9CA3AF',
    marginLeft: 8,
  },
});
