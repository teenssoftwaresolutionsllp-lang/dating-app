import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '@/hooks/use-theme';

interface HeaderStatusBarProps {
  title: string;
  showSearchIcon?: boolean;
}

export const HeaderStatusBar: React.FC<HeaderStatusBarProps> = ({ title }) => {
  const theme = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Screen Title */}
      <View style={styles.titleContainer}>
        <Text style={[styles.titleText, { color: theme.text }]}>{title}</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 20,
    paddingBottom: 8,
  },
  titleContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleText: {
    fontFamily: 'DM_Sans_700Bold',
    fontSize: 22,
    fontWeight: '700',
    color: '#111827',
  },
});
