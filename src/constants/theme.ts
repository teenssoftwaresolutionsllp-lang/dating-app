/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://reactnativeunistyles.vercel.app), etc.
 */

import '@/global.css';

export const Colors = {
  light: {
    text: '#000000',
    background: '#ffffff',
    backgroundElement: '#E9E5E6',
    backgroundSelected: '#CCF9FC',
    textSecondary: '#7B7B7B',
    optionButton: '#C8F7FA',
    primaryButton: '#00E4E8',
    border: '#B9B9B9',
    card: '#ffffff',
    cardSecondary: '#F3F4F6',
    cardBorder: '#E5E7EB',
    subtext: '#6B7280',
    inputBackground: '#F3F4F6',
    inputBorder: '#D1D5DB',
    tabBarBackground: '#FFFFFF',
    tabBarBorder: '#F1F5F9',
    modalBackground: '#FFFFFF',
    divider: '#E5E7EB',
    tint: '#00E4E8',
  },
  dark: {
    text: '#ffffff',
    background: '#000000',
    backgroundElement: '#212225',
    backgroundSelected: '#2E3135',
    textSecondary: '#B0B4BA',
    optionButton: '#78DDE2',
    primaryButton: '#00D5D9',
    border: '#777777',
    card: '#121316',
    cardSecondary: '#1E2024',
    cardBorder: '#2A2D32',
    subtext: '#9CA3AF',
    inputBackground: '#181A1E',
    inputBorder: '#374151',
    tabBarBackground: '#0D0E11',
    tabBarBorder: '#1F2227',
    modalBackground: '#18191D',
    divider: '#26292E',
    tint: '#00D5D9',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = {
  sans: 'DM_Sans_400Regular',
  serif: 'DM_Serif_Display_400Regular',
  rounded: 'DM_Sans_400Regular',
  mono: 'DM_Sans_400Regular',
} as const;

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = 24;
export const MaxContentWidth = 800;
