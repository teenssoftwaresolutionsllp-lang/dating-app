import React, { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/hooks/use-theme';
import { isUserLoggedIn, getAuthState } from '@/utils/authPersistence';
import { getLastActiveRoute } from '@/utils/routePersistence';
import { getOnboardingStatus } from '@/services/profileApi';
import { resolveOnboardingRoute } from '@/utils/onboardingRoute';
import { useLanguage } from '@/context/LanguageContext';
import { syncAndStoreUserProfile } from '@/services/profileApi';

export default function WelcomeScreen() {
  const { t } = useTranslation();
  const { theme, isDark } = useTheme();
  const { isLoading: languageLoading } = useLanguage();
  const [checkingAuth, setCheckingAuth] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const lastRoute = await getLastActiveRoute();
        const authState = await getAuthState();

        // If user was in the middle of an onboarding screen (e.g. returning from camera on Android or reopening mid-setup), resume there!
        if (
          authState?.isLoggedIn &&
          authState?.accessToken &&
          lastRoute &&
          lastRoute.startsWith('/(onboarding)')
        ) {
          if (active) {
            router.replace(lastRoute as any);
            return;
          }
        }

        const loggedIn = await isUserLoggedIn();
        if (loggedIn && active) {
          // Verify with backend whether onboarding is truly completed
          try {
            const status = await getOnboardingStatus();
            if (status && !status.completed) {
              router.replace(resolveOnboardingRoute(status.onboardingStep) as any);
              return;
            }
          } catch {
            // Fallback if offline
          }

          void syncAndStoreUserProfile().catch(() => {});
          router.replace('/(tab)/matches');
          return;
        } else if (authState?.isLoggedIn && active) {
          // User authenticated via OTP, check onboarding step
          try {
            const status = await getOnboardingStatus();
            if (status && !status.completed) {
              router.replace(resolveOnboardingRoute(status.onboardingStep) as any);
              return;
            }
          } catch {
            // Fallback
          }
        }
      } catch {
        // Ignore errors
      }
      if (active) {
        setCheckingAuth(false);
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  const handleGetStart = () => {
    router.push('/verified-profiles' as any);
  };

  if (checkingAuth || languageLoading) {
    return (
<View style={[styles.root, { backgroundColor: '#ffffff' }]}>      
  <StatusBar style={isDark ? "light" : "dark"} />
      </View>
    );
  }

  return (
<View style={[styles.root, { backgroundColor: '#ffffff' }]}>      
<StatusBar style={isDark ? "light" : "dark"} />
<View style={[styles.responsiveContainer, { backgroundColor: '#ffffff' }]}>        
  {/* Background Couple Artwork */}
        <Image
          source={require('@/assets/images/find_perfect_match.png')}
          style={styles.backgroundImage}
          contentFit="contain"
          contentPosition="bottom center"
          priority="high"
        />

        {/* Overlay container with safe area insets */}
        <SafeAreaView style={styles.overlayContainer} edges={['top', 'bottom']}>
          {/* Header Text Section */}
          <View style={styles.headerSection}>
            <Image
              source={require('@/assets/images/Logo/crushzooooooo.png')}
              style={styles.brandLogo}
              contentFit="contain"
              priority="high"
            />
            <Text style={[styles.titleLine1, { color: '#000000' }]}>{t('onboarding.findMatch.titleLine1')}</Text>
            <Text style={styles.titleLine2}>
              <Text style={styles.pinkText}>{t('onboarding.findMatch.titleLine2Pink')}</Text>
              <Text style={[styles.blackText, { color: '#000000' }]}>{t('onboarding.findMatch.titleLine2Black')}</Text>            </Text>
          </View>

          {/* Spacer to push button to bottom */}
          <View style={styles.spacer} />

          {/* Bottom Action Button */}
          <View style={styles.bottomSection}>
            <Pressable
              onPress={handleGetStart}
              style={({ pressed }) => [
                styles.getStartButton,
                pressed && styles.buttonPressed,
                Platform.OS === 'web' && ({ cursor: 'pointer' } as any),
              ]}
              accessibilityRole="button"
              accessibilityLabel={t('onboarding.findMatch.getStart')}
            >
              <Text style={styles.getStartButtonText}>{t('onboarding.findMatch.getStart')}</Text>
            </Pressable>
          </View>
        </SafeAreaView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#ffffff',
    alignItems: 'center',
  },
  responsiveContainer: {
    flex: 1,
    width: '100%',
    maxWidth: 480,
    position: 'relative',
    backgroundColor: '#ffffff',
    overflow: 'hidden',
  },
  backgroundImage: {
    ...StyleSheet.absoluteFill,
    width: '100%',
    height: '100%'
  },
  overlayContainer: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 24,
  },
  headerSection: {
    paddingTop: 0,
    paddingHorizontal: 4,
    transform: [{ translateY: -2 }],
  },
  brandLogo: {
    width: 350,
    height: 200,
    marginBottom: 10,
    marginLeft: -20,
  },
  titleLine1: {
    fontFamily: 'DM_Sans_700Bold',
    fontSize: 32,
    fontWeight: '700',
    color: '#000000',
    lineHeight: 40,
    letterSpacing: -0.5,
  },
  titleLine2: {
    fontFamily: 'DM_Sans_700Bold',
    fontSize: 32,
    fontWeight: '700',
    lineHeight: 40,
    letterSpacing: -0.5,
  },
  pinkText: {
    color: '#FE3562',
  },
  blackText: {
    color: '#000000',
  },
  spacer: {
    flex: 1,
  },
  bottomSection: {
    width: '100%',
    alignItems: 'center',
    paddingBottom: 54,
  },
  getStartButton: {
    backgroundColor: '#00F5FF',
    height: 48,
    borderRadius: 24,
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#00F5FF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,

  },
  buttonPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.98 }],
  },
  getStartButtonText: {
    fontFamily: 'DM_Sans_700Bold',
    fontSize: 16,
    fontWeight: '700',
    color: '#000000',
    letterSpacing: 0.2,
  },
});
