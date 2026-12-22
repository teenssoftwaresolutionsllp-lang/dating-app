import { useEffect, useState } from 'react';
import { AppState, type AppStateStatus, Platform } from 'react-native';
import * as ScreenCapture from 'expo-screen-capture';
import { showToast } from '@/components/AppToast';
import { isScreenProtectionEnabled } from '@/utils/screenProtection';

const GLOBAL_PROTECTION_KEY = 'crushzo-global-screen-protection';

/**
 * Enforces app-wide screen capture protection on native devices and displays
 * a plain black privacy shield whenever the app becomes inactive or backgrounded.
 */
export function useAppPrivacyShield(): boolean {
  const protectionEnabled =
    Platform.OS !== 'web' && isScreenProtectionEnabled();

  const [shieldVisible, setShieldVisible] = useState<boolean>(() =>
    protectionEnabled ? AppState.currentState !== 'active' : false,
  );

  useEffect(() => {
    if (!protectionEnabled) {
      setShieldVisible(false);
      return;
    }

    let isMounted = true;
    void ScreenCapture.preventScreenCaptureAsync(GLOBAL_PROTECTION_KEY).catch(
      () => {},
    );

    const screenshotSub = ScreenCapture.addScreenshotListener(() => {
      if (Platform.OS === 'ios') {
        showToast(
          "Screenshots may contain private details. Please respect other members' privacy.",
          'info',
          4000,
        );
      }
    });

    if (AppState.currentState === 'active') {
      requestAnimationFrame(() => {
        if (isMounted) setShieldVisible(false);
      });
    } else {
      setShieldVisible(true);
    }

    const appStateSub = AppState.addEventListener(
      'change',
      (nextState: AppStateStatus) => {
        if (nextState !== 'active') {
          setShieldVisible(true);
          return;
        }
        requestAnimationFrame(() => {
          if (isMounted) setShieldVisible(false);
        });
      },
    );

    return () => {
      isMounted = false;
      appStateSub.remove();
      screenshotSub.remove();
      void ScreenCapture.allowScreenCaptureAsync(GLOBAL_PROTECTION_KEY).catch(
        () => {},
      );
    };
  }, [protectionEnabled]);

  return protectionEnabled && shieldVisible;
}
