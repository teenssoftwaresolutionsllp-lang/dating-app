import React from 'react';
import { StyleSheet, View } from 'react-native';

interface AppPrivacyShieldProps {
  visible: boolean;
}

/**
 * Plain solid black privacy cover rendered over the entire app whenever
 * the app is inactive/backgrounded or active iOS screen capture is detected,
 * matching Tinder-style app-switcher privacy protection.
 */
export function AppPrivacyShield({ visible }: AppPrivacyShieldProps) {
  if (!visible) return null;

  return (
    <View
      pointerEvents="auto"
      style={styles.cover}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    />
  );
}

const styles = StyleSheet.create({
  cover: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 999999,
    elevation: 999999,
    backgroundColor: '#000000',
  },
});
